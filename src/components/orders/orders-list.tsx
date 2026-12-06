import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge, RiskBadge, StatusBadge } from "@/components/ui/badge";
import { formatDateTime, formatPKR, formatRelative, hoursSince } from "@/lib/format";
import type { OrderListItem } from "@/lib/orders";
import { formatPhone } from "@/lib/phone";
import { isStaleUnconfirmed, itemsSummary } from "./order-helpers";

function StaleMarker({ createdAt, now }: { createdAt: Date; now: Date }) {
  const hours = Math.floor(hoursSince(createdAt, now));
  return (
    <Badge tone="warn" title="Customer hasn't confirmed for over 24 hours. Send the link again or call.">
      <Clock aria-hidden />
      Unconfirmed {hours >= 48 ? `${Math.floor(hours / 24)}d` : `${hours}h`}
    </Badge>
  );
}

function When({ date, now }: { date: Date; now: Date }) {
  return (
    <time dateTime={date.toISOString()} title={formatDateTime(date)}>
      {formatRelative(date, now)}
    </time>
  );
}

export function OrdersList({ orders, now }: { orders: OrderListItem[]; now: Date }) {
  return (
    <>
      {/* Mobile + tablet: cards */}
      <ul className="flex flex-col gap-2.5 lg:hidden">
        {orders.map((o) => (
          <li key={o.id}>
            <Link
              href={`/app/orders/${o.id}`}
              className="block rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-1 transition-colors hover:border-line-strong active:bg-sunken"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[12px] font-medium tracking-wide text-muted">
                    {o.code} · <When date={o.createdAt} now={now} />
                  </p>
                  <p className="mt-1 truncate text-[15px] font-semibold text-ink">{o.customerName}</p>
                  <p className="truncate text-[13px] text-muted">
                    {o.city} · <span className="tabular">{formatPhone(o.customerPhone)}</span>
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <p className="mt-2.5 truncate text-[13.5px] text-ink-2">{itemsSummary(o.items)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="mr-auto text-[15px] font-semibold tabular text-ink">{formatPKR(o.total)}</span>
                {isStaleUnconfirmed(o, now) ? <StaleMarker createdAt={o.createdAt} now={now} /> : null}
                <RiskBadge score={o.riskScore} />
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* Desktop: dense table */}
      <div className="hidden overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-1 lg:block">
        <table className="w-full table-fixed text-left text-[13.5px]">
          <caption className="sr-only">Orders, newest first</caption>
          <colgroup>
            <col className="w-[132px]" />
            <col className="w-[22%]" />
            <col />
            <col className="w-[112px]" />
            <col className="w-[184px]" />
            <col className="w-[172px]" />
          </colgroup>
          <thead className="border-b border-line bg-sunken/60">
            <tr className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
              <th scope="col" className="px-4 py-2.5 font-medium">Order</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Customer</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Items</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Total</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id} className="relative transition-colors hover:bg-sunken/60 focus-within:bg-sunken/60">
                <td className="px-4 py-3 align-top">
                  <Link
                    href={`/app/orders/${o.id}`}
                    className="font-mono text-[13px] font-medium text-ink after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[var(--focus)]"
                  >
                    {o.code}
                  </Link>
                  <p className="mt-0.5 text-[12px] text-muted">
                    <When date={o.createdAt} now={now} />
                  </p>
                </td>
                <td className="px-4 py-3 align-top">
                  <p className="truncate font-medium text-ink">{o.customerName}</p>
                  <p className="truncate text-[12px] text-muted">
                    <span className="tabular">{formatPhone(o.customerPhone)}</span> · {o.city}
                  </p>
                </td>
                <td className="px-4 py-3 align-top">
                  <p className="truncate text-ink-2" title={itemsSummary(o.items, 20)}>
                    {itemsSummary(o.items)}
                  </p>
                  {isStaleUnconfirmed(o, now) ? (
                    <div className="mt-1.5">
                      <StaleMarker createdAt={o.createdAt} now={now} />
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-right align-top font-semibold tabular text-ink">{formatPKR(o.total)}</td>
                <td className="px-4 py-3 align-top">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 align-top">
                  <RiskBadge score={o.riskScore} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
