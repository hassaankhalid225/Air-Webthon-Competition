/** Pure display helpers for the orders screens (safe in server and client components). */
import type { OrderItem, OrderStatus } from "@/db/schema";

const DAY_MS = 86_400_000;

/** Open order the customer still hasn't confirmed after a day. */
export function isStaleUnconfirmed(o: { status: OrderStatus; createdAt: Date }, now: Date): boolean {
  return (o.status === "new" || o.status === "awaiting") && now.getTime() - o.createdAt.getTime() > DAY_MS;
}

/** "2× Lawn suit, 1× Dupatta +2 more" */
export function itemsSummary(items: OrderItem[], max = 2): string {
  if (!items.length) return "No items";
  const shown = items.slice(0, max).map((it) => `${it.qty}× ${it.name}`).join(", ");
  const rest = items.length - max;
  return rest > 0 ? `${shown} +${rest} more` : shown;
}

export function itemCount(items: OrderItem[]): number {
  return items.reduce((n, it) => n + it.qty, 0);
}

/** Button copy for moving an order to a status. */
export const STATUS_ACTION_LABEL: Record<OrderStatus, string> = {
  new: "Move back to new",
  awaiting: "Mark awaiting",
  confirmed: "Mark pakka",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  returned: "Mark returned (RTO)",
  cancelled: "Cancel order",
};

/** Statuses that need a confirm dialog before moving there. */
export const DESTRUCTIVE_STATUSES: readonly OrderStatus[] = ["returned", "cancelled"];

/** Address can still change before the parcel leaves. */
export function addressEditable(status: OrderStatus): boolean {
  return status === "new" || status === "awaiting" || status === "confirmed";
}
