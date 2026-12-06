import type { OrderStatus } from "@/db/schema";
import type { RiskBand } from "@/lib/risk";

export type OrdersViewParam = "active" | "all" | OrderStatus;

/** Builds /app/orders?status=&risk=&q= keeping only non-default params. */
export function ordersHref(p: { view: OrdersViewParam; risk: RiskBand | null; q: string }): string {
  const sp = new URLSearchParams();
  if (p.view !== "active") sp.set("status", p.view);
  if (p.risk) sp.set("risk", p.risk);
  if (p.q) sp.set("q", p.q);
  const qs = sp.toString();
  return qs ? `/app/orders?${qs}` : "/app/orders";
}
