import Link from "next/link";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Input } from "@/components/ui/field";
import type { RiskBand } from "@/lib/risk";
import { AutoSubmitSelect } from "./auto-submit-select";
import { ordersHref, type OrdersViewParam } from "./orders-href";

const TABS: { view: OrdersViewParam; label: string }[] = [
  { view: "active", label: "All active" },
  { view: "new", label: "New" },
  { view: "awaiting", label: "Awaiting" },
  { view: "confirmed", label: "Pakka" },
  { view: "shipped", label: "Shipped" },
  { view: "delivered", label: "Delivered" },
  { view: "returned", label: "Returned" },
  { view: "cancelled", label: "Cancelled" },
  { view: "all", label: "All" },
];

export function OrdersFilterBar({
  view,
  risk,
  q,
  counts,
}: {
  view: OrdersViewParam;
  risk: RiskBand | null;
  q: string;
  counts: Record<OrdersViewParam, number>;
}) {
  const hasFilters = Boolean(risk || q);

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Filter by status" className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-1.5 pb-1 lg:w-auto lg:flex-wrap">
          {TABS.map((tab) => {
            const active = tab.view === view;
            return (
              <li key={tab.view}>
                <Link
                  href={ordersHref({ view: tab.view, risk, q })}
                  aria-current={active ? "page" : undefined}
                  scroll={false}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-surface text-ink-2 hover:border-line-strong hover:bg-sunken",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "font-mono text-[11px] tabular",
                      active ? "text-paper/70" : "text-muted",
                    )}
                  >
                    {counts[tab.view]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form
        action="/app/orders"
        method="get"
        role="search"
        aria-label="Search orders"
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        {view !== "active" ? <input type="hidden" name="status" value={view} /> : null}
        <div className="relative min-w-0 flex-1">
          <label htmlFor="orders-q" className="sr-only">
            Search by customer name, phone or order code
          </label>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            id="orders-q"
            type="search"
            name="q"
            defaultValue={q}
            maxLength={80}
            placeholder="Name, phone or PK-1042"
            autoComplete="off"
            enterKeyHint="search"
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
            <label htmlFor="orders-risk" className="sr-only">
              Risk band
            </label>
            <AutoSubmitSelect id="orders-risk" name="risk" defaultValue={risk ?? ""}>
              <option value="">Any risk</option>
              <option value="low">Low risk (0–29)</option>
              <option value="medium">Medium risk (30–59)</option>
              <option value="high">High risk (60+)</option>
            </AutoSubmitSelect>
          </div>
          <Button type="submit" variant="secondary" className="h-11">
            Search
          </Button>
          {hasFilters ? (
            <Link
              href={ordersHref({ view, risk: null, q: "" })}
              className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-muted hover:bg-sunken hover:text-ink"
            >
              <X aria-hidden className="size-4" />
              <span>
                Clear<span className="sr-only"> search and risk filter</span>
              </span>
            </Link>
          ) : null}
        </div>
      </form>
    </div>
  );
}
