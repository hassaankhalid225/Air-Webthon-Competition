import type { Metadata } from "next";
import { ClipboardPaste, FileDown, PackageOpen, SearchX } from "lucide-react";
import { OrdersFilterBar } from "@/components/orders/orders-filter-bar";
import { ordersHref } from "@/components/orders/orders-href";
import { OrdersList } from "@/components/orders/orders-list";
import { buttonClasses, LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Notice } from "@/components/ui/notice";
import { requireUser } from "@/lib/auth/session";
import { formatNumber } from "@/lib/format";
import { can } from "@/lib/permissions";
import { STATUS_LABEL } from "@/lib/status";
import { countOrdersByStatus, listOrdersForView, parseOrdersFilters } from "./queries";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const filters = parseOrdersFilters(await searchParams);
  const [counts, list] = await Promise.all([
    countOrdersByStatus(user.shop.id),
    listOrdersForView(user.shop.id, filters),
  ]);
  const canExport = can(user, "order.export");
  const now = new Date();
  const waiting = counts.new + counts.awaiting;
  const viewLabel =
    filters.view === "active" ? "active orders" : filters.view === "all" ? "orders" : `${STATUS_LABEL[filters.view].toLowerCase()} orders`;

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Eyebrow>Orders · {user.shop.name}</Eyebrow>
          <h1 className="mt-2 text-[clamp(26px,3.2vw,34px)] font-semibold leading-tight tracking-[-0.03em] text-ink">
            Orders
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            <span className="font-medium text-ink-2 tabular">{formatNumber(counts.active)}</span> active
            <span aria-hidden> · </span>
            <span className="font-medium text-ink-2 tabular">{formatNumber(waiting)}</span> waiting for pakka
            <span aria-hidden> · </span>
            <span className="font-medium text-ink-2 tabular">{formatNumber(counts.shipped)}</span> on the road
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          {canExport && counts.confirmed > 0 ? (
            <a
              href="/api/export/orders?status=confirmed"
              download
              className={buttonClasses({ variant: "secondary" })}
              title="Courier-ready sheet of pakka orders (TCS, Leopards, PostEx bulk upload)"
            >
              <FileDown aria-hidden /> Courier CSV ({formatNumber(counts.confirmed)})
            </a>
          ) : (
            <span
              aria-disabled="true"
              className={buttonClasses({ variant: "secondary", className: "cursor-not-allowed opacity-50" })}
              title={canExport ? "No pakka orders to export yet" : "Only the shop owner can download the courier sheet"}
            >
              <FileDown aria-hidden /> Courier CSV
            </span>
          )}
          <LinkButton href="/app/capture">
            <ClipboardPaste aria-hidden /> Paste a chat
          </LinkButton>
        </div>
      </header>

      <Notice />

      {counts.all === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title="Abhi tak koi order nahi"
          description="Paste a WhatsApp or Instagram order chat and Pakka turns it into a clean order with a confirmation link in seconds."
          action={
            <LinkButton href="/app/capture">
              <ClipboardPaste aria-hidden /> Paste your first chat
            </LinkButton>
          }
        />
      ) : (
        <>
          <OrdersFilterBar view={filters.view} risk={filters.risk} q={filters.q} counts={counts} />

          <p className="sr-only" role="status">
            Showing {list.length} {viewLabel}
            {filters.q ? ` matching ${filters.q}` : ""}
            {filters.risk ? `, ${filters.risk} risk` : ""}.
          </p>

          {list.length === 0 ? (
            <EmptyState
              icon={SearchX}
              compact
              title="No matching orders"
              description={
                filters.q || filters.risk
                  ? `Nothing in ${viewLabel} matches${filters.q ? ` “${filters.q}”` : ""}${filters.risk ? ` with ${filters.risk} risk` : ""}. Try a phone number, a name or an order code like PK-1042.`
                  : `No ${viewLabel} right now.`
              }
              action={
                filters.q || filters.risk ? (
                  <LinkButton href={ordersHref({ view: filters.view, risk: null, q: "" })} variant="secondary">
                    Clear filters
                  </LinkButton>
                ) : filters.view !== "all" ? (
                  <LinkButton href={ordersHref({ view: "all", risk: null, q: "" })} variant="secondary">
                    See all orders
                  </LinkButton>
                ) : null
              }
            />
          ) : (
            <>
              <OrdersList orders={list} now={now} />
              {list.length >= 100 ? (
                <p className="text-center text-[12.5px] text-muted">
                  Showing the latest 100. Search by name, phone or code to find older orders.
                </p>
              ) : null}
            </>
          )}
        </>
      )}
    </div>
  );
}
