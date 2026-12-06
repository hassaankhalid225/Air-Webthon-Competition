/**
 * Read helpers for the orders screens. Server-only; every query is scoped by shopId.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, type OrderStatus } from "@/db/schema";
import { listOrders, type OrderListItem } from "@/lib/orders";
import type { RiskBand } from "@/lib/risk";
import { ACTIVE_STATUSES, ORDER_STATUSES, isOrderStatus } from "@/lib/status";

/** "active" = new..shipped, "all" = everything, or one exact status. */
export type OrdersView = "active" | "all" | OrderStatus;

export type OrdersFilters = { view: OrdersView; risk: RiskBand | null; q: string };

const RISK_BANDS: readonly RiskBand[] = ["low", "medium", "high"];
const LIST_LIMIT = 100;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** Parses untrusted ?status=&risk=&q= into safe filters (unknown values fall back to defaults). */
export function parseOrdersFilters(
  sp: Record<string, string | string[] | undefined>,
): OrdersFilters {
  const status = first(sp.status);
  const view: OrdersView =
    status === "all" ? "all" : isOrderStatus(status) ? status : "active";
  const riskRaw = first(sp.risk);
  const risk = (RISK_BANDS as readonly string[]).includes(riskRaw) ? (riskRaw as RiskBand) : null;
  const q = first(sp.q).trim().slice(0, 80);
  return { view, risk, q };
}

export async function listOrdersForView(
  shopId: string,
  { view, risk, q }: OrdersFilters,
): Promise<OrderListItem[]> {
  if (view !== "active") {
    return listOrders(shopId, { status: view === "all" ? null : view, risk, q, limit: LIST_LIMIT });
  }
  // listOrders filters one status at a time; merge the open ones and keep newest first.
  const groups = await Promise.all(
    ACTIVE_STATUSES.map((status) => listOrders(shopId, { status, risk, q, limit: LIST_LIMIT })),
  );
  return groups
    .flat()
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, LIST_LIMIT);
}

export type StatusCounts = Record<OrderStatus, number> & { active: number; all: number };

export async function countOrdersByStatus(shopId: string): Promise<StatusCounts> {
  const rows = await db
    .select({ status: orders.status, count: sql<number>`count(*)`.mapWith(Number) })
    .from(orders)
    .where(eq(orders.shopId, shopId))
    .groupBy(orders.status);

  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const r of rows) counts[r.status] = r.count;
  const active = ACTIVE_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const all = ORDER_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  return { ...counts, active, all };
}

