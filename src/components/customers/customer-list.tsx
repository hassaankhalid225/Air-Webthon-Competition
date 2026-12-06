import Link from "next/link";
import { ChevronRight, Undo2 } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { formatPKR, formatRelative } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { customerTrust, type CustomerListItem } from "@/lib/orders";
import { CustomerAvatar } from "./customer-avatar";
import { TrustBadge } from "./trust";

type Props = { customers: CustomerListItem[]; showRevenue: boolean };

function ReturnedCount({ n }: { n: number }) {
  if (n === 0) return <span className="text-muted">0</span>;
  return (
    <span className="inline-flex items-center gap-1 font-medium text-danger">
      <Undo2 aria-hidden className="size-3.5" />
      {n}
    </span>
  );
}

const th = "px-4 py-3 text-left font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted";

/** Customers as a table from md up, as tappable cards on phones. */
export function CustomerList({ customers, showRevenue }: Props) {
  return (
    <>
      {/* Phones */}
      <ul className="flex flex-col gap-2.5 md:hidden">
        {customers.map((c) => {
          const trust = customerTrust(c);
          return (
            <li key={c.id}>
              <Link
                href={`/app/customers/${c.id}`}
                className="flex items-start gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-1 transition-colors hover:border-line-strong active:bg-sunken"
              >
                <CustomerAvatar name={c.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-[15px] font-semibold text-ink">{c.name}</p>
                    <TrustBadge trust={trust} />
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-muted">
                    <span className="font-mono tabular">{formatPhone(c.phone)}</span> · {c.city}
                  </p>
                  <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                    <div className="flex gap-1.5">
                      <dt className="text-muted">Orders</dt>
                      <dd className="font-medium text-ink tabular">{c.orderCount}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted">Returned</dt>
                      <dd className="tabular">
                        <ReturnedCount n={c.returnedCount} />
                      </dd>
                    </div>
                    {showRevenue ? (
                      <div className="flex gap-1.5">
                        <dt className="text-muted">Spent</dt>
                        <dd className="font-mono font-medium text-ink tabular">{formatPKR(c.totalSpent)}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
                <ChevronRight aria-hidden className="mt-2.5 size-4 shrink-0 text-faint" />
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Tablet / desktop */}
      <div className="hidden overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-1 md:block">
        <table className="w-full border-collapse text-[14px]">
          <caption className="sr-only">Customers</caption>
          <thead className="border-b border-line bg-sunken/60">
            <tr>
              <th scope="col" className={th}>
                Customer
              </th>
              <th scope="col" className={th}>
                City
              </th>
              <th scope="col" className={cn(th, "text-right")}>
                Orders
              </th>
              <th scope="col" className={cn(th, "text-right")}>
                Returned
              </th>
              {showRevenue ? (
                <th scope="col" className={cn(th, "text-right")}>
                  Total spent
                </th>
              ) : null}
              <th scope="col" className={th}>
                Trust
              </th>
              <th scope="col" className={cn(th, "hidden text-right lg:table-cell")}>
                Last order
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {customers.map((c) => (
              <tr key={c.id} className="relative transition-colors hover:bg-sunken/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <CustomerAvatar name={c.name} />
                    <div className="min-w-0">
                      <Link
                        href={`/app/customers/${c.id}`}
                        className="font-semibold text-ink after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-[var(--radius-card)] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[var(--focus)]"
                      >
                        {c.name}
                      </Link>
                      <p className="font-mono text-[12.5px] text-muted tabular">{formatPhone(c.phone)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-ink-2">{c.city}</td>
                <td className="px-4 py-3 text-right font-medium text-ink tabular">{c.orderCount}</td>
                <td className="px-4 py-3 text-right tabular">
                  <ReturnedCount n={c.returnedCount} />
                </td>
                {showRevenue ? (
                  <td className="px-4 py-3 text-right font-mono text-ink tabular">{formatPKR(c.totalSpent)}</td>
                ) : null}
                <td className="px-4 py-3">
                  <TrustBadge trust={customerTrust(c)} />
                </td>
                <td className="hidden px-4 py-3 text-right text-[13px] text-muted lg:table-cell">
                  {c.lastOrderAt ? formatRelative(c.lastOrderAt) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
