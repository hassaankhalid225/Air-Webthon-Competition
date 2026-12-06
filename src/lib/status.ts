import type { OrderStatus } from "../db/schema";

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "new",
  "awaiting",
  "confirmed",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const;

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  awaiting: "Awaiting confirmation",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
};

/** Allowed manual transitions (status machine from SPEC). */
export const NEXT_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ["awaiting", "confirmed", "cancelled"],
  awaiting: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: [],
  returned: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT_STATUSES[from].includes(to);
}

/** Statuses where the order is still open and actionable. */
export const ACTIVE_STATUSES: readonly OrderStatus[] = ["new", "awaiting", "confirmed", "shipped"];

/** The customer can still confirm / cancel / edit the address from the public page. */
export function customerCanAct(status: OrderStatus): boolean {
  return status === "new" || status === "awaiting";
}

export function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === "string" && (ORDER_STATUSES as readonly string[]).includes(v);
}
