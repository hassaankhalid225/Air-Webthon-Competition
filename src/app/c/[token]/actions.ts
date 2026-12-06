"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { customers, orderEvents, orders } from "@/db/schema";
import { assessRisk, getOrderByToken, type DbTx, type PublicOrder } from "@/lib/orders";
import { customerCanAct } from "@/lib/status";
import { addressUpdateSchema, fieldErrorsOf } from "@/lib/validation";
import type { PublicDone } from "./done";

export type PublicActionState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  /** Echo of submitted values so the form keeps them after a failed save. */
  values?: { city: string; address: string };
} | null;

/** Statuses the customer may still change from the public page (see customerCanAct). */
const OPEN_STATUSES = ["new", "awaiting"] as const;

const LINK_INVALID =
  "Ye link ab kaam nahi kar raha. This link is no longer valid — please ask the shop to send it again.";
const TRY_AGAIN = "Kuch masla ho gaya. We couldn't save that — please try again in a moment.";

function readToken(formData: FormData): string {
  const value = formData.get("token");
  return typeof value === "string" ? value.trim() : "";
}

function pageUrl(token: string, done?: PublicDone): string {
  const base = `/c/${encodeURIComponent(token)}`;
  return done ? `${base}?done=${done}` : base;
}

/** Only lock the row when it still belongs to this token, this shop and is still open. */
function openOrderWhere(order: PublicOrder, token: string) {
  return and(
    eq(orders.id, order.id),
    eq(orders.shopId, order.shop.id),
    eq(orders.confirmToken, token),
    inArray(orders.status, [...OPEN_STATUSES]),
  );
}

/** Locks and re-reads the order row inside a transaction; null when it is no longer open. */
async function lockOpenOrder(tx: DbTx, order: PublicOrder, token: string) {
  const rows = await tx
    .select({ city: orders.city, address: orders.address, total: orders.total })
    .from(orders)
    .where(openOrderWhere(order, token))
    .limit(1)
    .for("update");
  return rows[0] ?? null;
}

/** After a lost race (row no longer open), send the customer to whatever state the order is in now. */
async function redirectToCurrent(token: string, wanted: "confirmed" | "cancelled"): Promise<never> {
  const now = await getOrderByToken(token);
  redirect(pageUrl(token, now?.status === wanted ? wanted : "locked"));
}

/** "Haan, order pakka hai". Idempotent: a repeat tap on a confirmed order just shows the success state. */
export async function confirmOrderAction(
  _prev: PublicActionState,
  formData: FormData,
): Promise<PublicActionState> {
  const token = readToken(formData);
  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: LINK_INVALID };
  if (order.status === "confirmed") redirect(pageUrl(token, "confirmed"));
  if (!customerCanAct(order.status)) redirect(pageUrl(token, "locked"));

  let changed = false;
  try {
    changed = await db.transaction(async (tx) => {
      // Re-read under a row lock so the score uses the address staff may have just fixed.
      const current = await lockOpenOrder(tx, order, token);
      if (!current) return false;
      const risk = await assessRisk(
        order.shop.id,
        {
          phone: order.customerPhone,
          address: current.address,
          city: current.city,
          total: current.total,
          confirmedViaLink: true,
          excludeOrderId: order.id,
        },
        tx,
      );
      const rows = await tx
        .update(orders)
        .set({
          status: "confirmed",
          confirmedAt: new Date(),
          riskScore: risk.score,
          riskReasons: risk.reasons,
        })
        .where(openOrderWhere(order, token))
        .returning({ id: orders.id });
      if (rows.length === 0) return false;
      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: "customer_confirmed",
        message: `Customer confirmed ${order.code} from the pakka link`,
        actor: "customer",
      });
      return true;
    });
  } catch (error) {
    console.error("[c/confirm] failed", error);
    return { ok: false, error: TRY_AGAIN };
  }

  revalidatePath("/", "layout");
  if (!changed) await redirectToCurrent(token, "confirmed");
  redirect(pageUrl(token, "confirmed"));
}

/** "Address theek karein": updates the order and the customer's saved address, then re-scores risk. */
export async function updateAddressAction(
  _prev: PublicActionState,
  formData: FormData,
): Promise<PublicActionState> {
  const token = readToken(formData);
  const values = {
    city: String(formData.get("city") ?? ""),
    address: String(formData.get("address") ?? ""),
  };
  const parsed = addressUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
      values,
    };
  }

  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: LINK_INVALID, values };
  if (!customerCanAct(order.status)) redirect(pageUrl(token, "locked"));

  const { city, address } = parsed.data;
  if (city === order.city && address === order.address) redirect(pageUrl(token, "address"));

  let changed = false;
  try {
    changed = await db.transaction(async (tx) => {
      const current = await lockOpenOrder(tx, order, token);
      if (!current) return false;
      const risk = await assessRisk(
        order.shop.id,
        {
          phone: order.customerPhone,
          address,
          city,
          total: current.total,
          excludeOrderId: order.id,
        },
        tx,
      );
      const rows = await tx
        .update(orders)
        .set({ city, address, riskScore: risk.score, riskReasons: risk.reasons })
        .where(openOrderWhere(order, token))
        .returning({ customerId: orders.customerId });
      const customerId = rows[0]?.customerId;
      if (!customerId) return false;
      await tx
        .update(customers)
        .set({ city, address })
        .where(and(eq(customers.id, customerId), eq(customers.shopId, order.shop.id)));
      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: "address_updated",
        message: `Customer corrected the delivery address to "${address}, ${city}"`,
        actor: "customer",
      });
      return true;
    });
  } catch (error) {
    console.error("[c/address] failed", error);
    return { ok: false, error: TRY_AGAIN, values };
  }

  revalidatePath("/", "layout");
  if (!changed) redirect(pageUrl(token, "locked"));
  redirect(pageUrl(token, "address"));
}

/** "Cancel order" (behind a confirm dialog). Repeat taps on a cancelled order are a no-op. */
export async function cancelOrderAction(
  _prev: PublicActionState,
  formData: FormData,
): Promise<PublicActionState> {
  const token = readToken(formData);
  const order = await getOrderByToken(token);
  if (!order) return { ok: false, error: LINK_INVALID };
  if (order.status === "cancelled") redirect(pageUrl(token, "cancelled"));
  if (!customerCanAct(order.status)) redirect(pageUrl(token, "locked"));

  let changed = false;
  try {
    changed = await db.transaction(async (tx) => {
      const rows = await tx
        .update(orders)
        .set({ status: "cancelled" })
        .where(openOrderWhere(order, token))
        .returning({ id: orders.id });
      if (rows.length === 0) return false;
      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: "customer_cancelled",
        message: `Customer cancelled ${order.code} from the pakka link`,
        actor: "customer",
      });
      return true;
    });
  } catch (error) {
    console.error("[c/cancel] failed", error);
    return { ok: false, error: TRY_AGAIN };
  }

  revalidatePath("/", "layout");
  if (!changed) await redirectToCurrent(token, "cancelled");
  redirect(pageUrl(token, "cancelled"));
}
