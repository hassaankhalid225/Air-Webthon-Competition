"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { customers, orderEvents, orderStatusEnum, orders } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { assessRisk, isUuid, rescoreOpenOrders } from "@/lib/orders";
import { noticeHref } from "@/lib/notices";
import { can } from "@/lib/permissions";
import { STATUS_LABEL, canTransition, customerCanAct } from "@/lib/status";
import { addressUpdateSchema, fieldErrorsOf, formToObject } from "@/lib/validation";
import { addressEditable } from "@/components/orders/order-helpers";
import type { OrderActionResult, OrderActionState } from "./action-types";

const orderIdSchema = z
  .string({ error: "Order is missing" })
  .refine((v) => isUuid(v), "This order link is not valid");

const SAVE_FAILED = "Couldn't save right now. Check your connection and try again.";

/* ------------------------------------------------------------------ */
/* Status                                                             */
/* ------------------------------------------------------------------ */

const changeStatusSchema = z.object({
  orderId: orderIdSchema,
  to: z.enum(orderStatusEnum.enumValues, { error: "Pick a status" }),
});

export async function changeStatusAction(
  _prev: OrderActionState,
  formData: FormData,
): Promise<OrderActionResult> {
  const user = await requireUser();
  const parsed = changeStatusSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, error: "Couldn't change the status.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  if (!can(user, "order.update")) {
    return { ok: false, error: "You don't have permission to update orders." };
  }
  const { orderId, to } = parsed.data;

  let result: OrderActionResult;
  try {
    result = await db.transaction(async (tx) => {
      const rows = await tx
        .select({
          id: orders.id,
          code: orders.code,
          status: orders.status,
          confirmedAt: orders.confirmedAt,
          customerId: orders.customerId,
        })
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id)))
        .limit(1);
      const order = rows[0];
      if (!order) return { ok: false, error: "This order no longer exists." } as const;
      if (order.status === to) {
        return { ok: true, message: `${order.code} is already ${STATUS_LABEL[to].toLowerCase()}.` } as const;
      }
      if (!canTransition(order.status, to)) {
        return {
          ok: false,
          error: `${order.code} can't move from ${STATUS_LABEL[order.status]} to ${STATUS_LABEL[to]}.`,
        } as const;
      }

      const updated = await tx
        .update(orders)
        .set({
          status: to,
          confirmedAt: to === "confirmed" ? (order.confirmedAt ?? new Date()) : order.confirmedAt,
          updatedAt: new Date(),
        })
        // Guard on the old status so two people tapping at once can't skip a step.
        .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id), eq(orders.status, order.status)))
        .returning({ id: orders.id });
      if (!updated.length) {
        return { ok: false, error: `${order.code} was just changed by someone else. Refresh and try again.` } as const;
      }

      await tx.insert(orderEvents).values({
        orderId,
        type: "status",
        message: `Marked ${STATUS_LABEL[to].toLowerCase()} by ${user.name}`,
        actor: user.name,
      });

      // A refused or delivered parcel changes this customer's history, so their other
      // open orders get a fresh risk score (e.g. a same-day second order from a refuser).
      if (to === "returned" || to === "delivered") {
        await rescoreOpenOrders(user.shop.id, order.customerId, tx, { exceptOrderId: orderId });
      }
      return { ok: true, message: `${order.code} marked ${STATUS_LABEL[to].toLowerCase()}.` } as const;
    });
  } catch (error) {
    console.error("changeStatusAction failed", error);
    return { ok: false, error: SAVE_FAILED };
  }

  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/* ------------------------------------------------------------------ */
/* WhatsApp confirmation link                                         */
/* ------------------------------------------------------------------ */

const orderOnlySchema = z.object({ orderId: orderIdSchema });

export async function markLinkSentAction(
  _prev: OrderActionState,
  formData: FormData,
): Promise<OrderActionResult> {
  const user = await requireUser();
  const parsed = orderOnlySchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, error: "Couldn't log the link.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  if (!can(user, "order.update")) {
    return { ok: false, error: "You don't have permission to update orders." };
  }
  const { orderId } = parsed.data;

  let result: OrderActionResult;
  try {
    result = await db.transaction(async (tx) => {
      const rows = await tx
        .select({ id: orders.id, code: orders.code, status: orders.status })
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id)))
        .limit(1);
      const order = rows[0];
      if (!order) return { ok: false, error: "This order no longer exists." } as const;
      if (!customerCanAct(order.status)) {
        return {
          ok: false,
          error: `${order.code} is already ${STATUS_LABEL[order.status].toLowerCase()}, the customer can't act on the link any more.`,
        } as const;
      }

      if (order.status === "new") {
        await tx
          .update(orders)
          .set({ status: "awaiting", updatedAt: new Date() })
          .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id), eq(orders.status, "new")));
      }
      await tx.insert(orderEvents).values({
        orderId,
        type: "link_sent",
        message: `Confirmation link sent on WhatsApp by ${user.name}`,
        actor: user.name,
      });
      return { ok: true, message: `Link logged for ${order.code}. Waiting for the customer to pakka karo.` } as const;
    });
  } catch (error) {
    console.error("markLinkSentAction failed", error);
    return { ok: false, error: SAVE_FAILED };
  }

  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/* ------------------------------------------------------------------ */
/* Delivery details                                                   */
/* ------------------------------------------------------------------ */

const detailsSchema = addressUpdateSchema.extend({
  orderId: orderIdSchema,
  notes: z.string().trim().max(1000, "Notes must be at most 1000 characters").default(""),
});

export async function updateOrderDetailsAction(
  _prev: OrderActionState,
  formData: FormData,
): Promise<OrderActionResult> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const values = { city: raw.city ?? "", address: raw.address ?? "", notes: raw.notes ?? "" };
  const parsed = detailsSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error), values };
  }
  if (!can(user, "order.update")) {
    return { ok: false, error: "You don't have permission to edit orders.", values };
  }
  const { orderId, city, address, notes } = parsed.data;

  let result: OrderActionResult;
  try {
    result = await db.transaction(async (tx) => {
      // Lock the row so a status change or customer confirm can't slip in between read and write.
      const rows = await tx
        .select({
          id: orders.id,
          code: orders.code,
          status: orders.status,
          city: orders.city,
          address: orders.address,
          notes: orders.notes,
          total: orders.total,
          phone: customers.phone,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id)))
        .limit(1)
        .for("update", { of: orders });
      const order = rows[0];
      if (!order) return { ok: false, error: "This order no longer exists.", values } as const;

      const addressChanged = city !== order.city || address !== order.address;
      const notesChanged = notes !== (order.notes ?? "");
      if (!addressChanged && !notesChanged) {
        return { ok: true, message: "Nothing changed." } as const;
      }
      if (addressChanged && !addressEditable(order.status)) {
        return {
          ok: false,
          error: `${order.code} is already ${STATUS_LABEL[order.status].toLowerCase()}, the address can't change now.`,
          values,
        } as const;
      }

      // Only an address change re-scores risk. A notes edit must not rewrite the score of a
      // settled or cancelled order (the "Rs saved" KPI counts cancelled orders by score).
      let riskScore: number | null = null;
      if (addressChanged) {
        const confirmedByCustomer = await tx
          .select({ id: orderEvents.id })
          .from(orderEvents)
          .where(and(eq(orderEvents.orderId, orderId), eq(orderEvents.type, "customer_confirmed")))
          .limit(1);
        const risk = await assessRisk(
          user.shop.id,
          {
            phone: order.phone,
            address,
            city,
            total: order.total,
            confirmedViaLink: confirmedByCustomer.length > 0,
            excludeOrderId: orderId,
          },
          tx,
        );
        riskScore = risk.score;
        const updated = await tx
          .update(orders)
          .set({ city, address, notes: notes || null, riskScore: risk.score, riskReasons: risk.reasons, updatedAt: new Date() })
          .where(
            and(
              eq(orders.id, orderId),
              eq(orders.shopId, user.shop.id),
              inArray(orders.status, ["new", "awaiting", "confirmed"]),
            ),
          )
          .returning({ id: orders.id });
        if (!updated.length) {
          return { ok: false, error: `${order.code} was just changed by someone else. Refresh and try again.`, values } as const;
        }
      } else {
        const updated = await tx
          .update(orders)
          .set({ notes: notes || null, updatedAt: new Date() })
          .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id), eq(orders.status, order.status)))
          .returning({ id: orders.id });
        if (!updated.length) {
          return { ok: false, error: `${order.code} was just changed by someone else. Refresh and try again.`, values } as const;
        }
      }

      const what = addressChanged && notesChanged ? "Address and notes" : addressChanged ? "Address" : "Notes";
      await tx.insert(orderEvents).values({
        orderId,
        type: "address_updated",
        message: `${what} updated by ${user.name}`,
        actor: user.name,
      });
      return {
        ok: true,
        message: riskScore === null ? `${what} saved.` : `${what} saved. Risk re-checked: ${riskScore}/100.`,
      } as const;
    });
  } catch (error) {
    console.error("updateOrderDetailsAction failed", error);
    return { ok: false, error: SAVE_FAILED, values };
  }

  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/* ------------------------------------------------------------------ */
/* Delete                                                             */
/* ------------------------------------------------------------------ */

export async function deleteOrderAction(
  _prev: OrderActionState,
  formData: FormData,
): Promise<OrderActionResult> {
  const user = await requireUser();
  const parsed = orderOnlySchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, error: "Couldn't delete this order.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  if (!can(user, "order.delete")) {
    return { ok: false, error: "Only the shop owner can delete orders." };
  }
  const { orderId } = parsed.data;

  let code: string;
  try {
    // Events cascade with the order; the customer record stays for history.
    const deleted = await db
      .delete(orders)
      .where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id)))
      .returning({ code: orders.code });
    if (!deleted[0]) return { ok: false, error: "This order was already deleted." };
    code = deleted[0].code;
  } catch (error) {
    console.error("deleteOrderAction failed", error);
    return { ok: false, error: "Couldn't delete right now. Try again in a moment." };
  }

  revalidatePath("/", "layout");
  redirect(noticeHref("/app/orders", "order_deleted", code));
}
