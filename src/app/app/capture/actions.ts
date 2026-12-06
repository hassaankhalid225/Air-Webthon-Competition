"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { customers, orderEvents, orders } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { isUniqueViolation } from "@/lib/db-errors";
import { formatPKR } from "@/lib/format";
import { assessRisk, getPhoneHistory, nextOrderCode } from "@/lib/orders";
import { parseChat } from "@/lib/parse-chat";
import { can } from "@/lib/permissions";
import { normalisePhone } from "@/lib/phone";
import { newConfirmToken } from "@/lib/tokens";
import { noticeHref } from "@/lib/notices";
import { fieldErrorsOf, orderFormFromFormData, orderFormSchema } from "@/lib/validation";
import type { CreateOrderState, CustomerLookup, ParseChatResult } from "./types";

const NO_ACCESS = "Your role cannot create orders in this shop. Ask the owner for access.";
const CODE_ATTEMPTS = 3;

const chatTextSchema = z
  .string({ error: "Paste the customer's chat first" })
  .trim()
  .min(12, "Paste a bit more of the chat, at least the order and the number")
  .max(10_000, "That chat is too long. Paste only the order part (under 10,000 characters)");

/** Reads a pasted WhatsApp / Instagram chat into a draft order. Writes nothing. */
export async function parseChatAction(text: string): Promise<ParseChatResult> {
  const user = await requireUser();
  const parsed = chatTextSchema.safeParse(text);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Paste the chat first" };
  if (!can(user, "order.create")) return { ok: false, error: NO_ACCESS };

  try {
    return { ok: true, parsed: await parseChat(parsed.data) };
  } catch (err) {
    console.error("[capture] parseChat failed", err instanceof Error ? err.message : err);
    return { ok: false, error: "We couldn't read that chat. Try again, or type the order manually." };
  }
}

/** Returning-customer check for the phone typed in the draft, scoped to this shop. */
export async function lookupCustomerAction(phone: string): Promise<CustomerLookup> {
  const user = await requireUser();
  if (!can(user, "order.create")) return { ok: false, error: NO_ACCESS };
  const normalised = normalisePhone(typeof phone === "string" ? phone.slice(0, 40) : "");
  if (!normalised) return { ok: true, found: false, phone: null };

  try {
    const history = await getPhoneHistory(user.shop.id, normalised);
    if (!history.customerId) return { ok: true, found: false, phone: normalised };
    const rows = await db
      .select({ name: customers.name, city: customers.city, address: customers.address })
      .from(customers)
      .where(and(eq(customers.shopId, user.shop.id), eq(customers.id, history.customerId)))
      .limit(1);
    const c = rows[0];
    if (!c) return { ok: true, found: false, phone: normalised };
    return {
      ok: true,
      found: true,
      phone: normalised,
      name: c.name,
      city: c.city,
      address: c.address,
      previousOrders: history.previousOrders,
      returned: history.returned,
      delivered: history.delivered,
    };
  } catch (err) {
    console.error("[capture] customer lookup failed", err instanceof Error ? err.message : err);
    return { ok: false, error: "Couldn't check this number's history right now." };
  }
}

/**
 * Saves the draft: upserts the customer by (shop, phone), scores risk with the real
 * history, assigns the next PK- code (retrying on a code clash) and logs a `created` event.
 */
export async function createOrderAction(
  _prev: CreateOrderState,
  formData: FormData,
): Promise<CreateOrderState> {
  const user = await requireUser();
  const parsed = orderFormSchema.safeParse(orderFormFromFormData(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "A few details need fixing before this order can be saved.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  if (!can(user, "order.create")) return { ok: false, error: NO_ACCESS };

  const data = parsed.data;
  const shopId = user.shop.id;
  const source = data.rawChat ? "chat" : "manual";
  const subtotal = data.items.reduce((sum, item) => sum + item.qty * item.price, 0);
  const total = subtotal + data.deliveryFee;

  let saved: { id: string; code: string } | null = null;
  for (let attempt = 1; attempt <= CODE_ATTEMPTS && !saved; attempt++) {
    try {
      saved = await db.transaction(async (tx) => {
        const risk = await assessRisk(
          shopId,
          { phone: data.phone, address: data.address, city: data.city, total },
          tx,
        );

        const [customer] = await tx
          .insert(customers)
          .values({
            shopId,
            name: data.customerName,
            phone: data.phone,
            city: data.city,
            address: data.address,
          })
          .onConflictDoUpdate({
            target: [customers.shopId, customers.phone],
            set: { name: data.customerName, city: data.city, address: data.address },
          })
          .returning({ id: customers.id });
        if (!customer) throw new Error("Customer upsert returned no row");

        const code = await nextOrderCode(shopId, tx);
        const [order] = await tx
          .insert(orders)
          .values({
            shopId,
            customerId: customer.id,
            code,
            status: "awaiting",
            items: data.items,
            subtotal,
            deliveryFee: data.deliveryFee,
            total,
            city: data.city,
            address: data.address,
            notes: data.notes ?? null,
            rawChat: data.rawChat ?? null,
            source,
            riskScore: risk.score,
            riskReasons: risk.reasons,
            confirmToken: newConfirmToken(),
            createdById: user.id,
          })
          .returning({ id: orders.id });
        if (!order) throw new Error("Order insert returned no row");

        await tx.insert(orderEvents).values({
          orderId: order.id,
          type: "created",
          message:
            source === "chat"
              ? `Captured from chat by ${user.name} · ${code}, ${formatPKR(total)}`
              : `Entered manually by ${user.name} · ${code}, ${formatPKR(total)}`,
          actor: user.name,
        });
        return { id: order.id, code };
      });
    } catch (err) {
      if (isUniqueViolation(err) && attempt < CODE_ATTEMPTS) continue;
      console.error("[capture] createOrder failed", err instanceof Error ? err.message : err);
      return {
        ok: false,
        error: isUniqueViolation(err)
          ? "Another order was saved at the same moment. Press Save again, your draft is still here."
          : "We couldn't save this order. Your draft is still here, please try again.",
      };
    }
  }

  if (!saved) {
    return { ok: false, error: "We couldn't save this order. Your draft is still here, please try again." };
  }

  revalidatePath("/", "layout");
  redirect(noticeHref(`/app/orders/${saved.id}`, "order_saved", saved.code));
}
