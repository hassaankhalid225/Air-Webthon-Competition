import Link from "next/link";
import { ChevronRight, ClipboardPaste, PackageOpen } from "lucide-react";
import type { OrderItem, OrderStatus } from "@/db/schema";
import { RiskBadge, StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate, formatPKR } from "@/lib/format";

export type CustomerOrderRow = {
  id: string;
  code: string;
  status: OrderStatus;
  total: number;
  riskScore: number;
  items: OrderItem[];
  createdAt: Date;
};

function itemsSummary(items: OrderItem[]): string {
  if (items.length === 0) return "No items";
  const [first, ...rest] = items;
  const head = `${first.qty}× ${first.name}`;
  return rest.length ? `${head} + ${rest.length} more` : head;
}

export function CustomerOrders({ orders }: { orders: CustomerOrderRow[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState
        compact
        icon={PackageOpen}
        title="No orders on record"
        description="This buyer has no orders yet. Paste their next chat to start their history."
        action={
          <LinkButton href="/app/capture" size="sm">
            <ClipboardPaste aria-hidden /> Paste a chat
          </LinkButton>
        }
      />
    );
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-1">
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/app/orders/${o.id}`}
            className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-sunken/60 focus-visible:-outline-offset-2 sm:px-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <span className="font-mono text-[14px] font-semibold text-ink">{o.code}</span>
                <StatusBadge status={o.status} />
                <RiskBadge score={o.riskScore} showScore={false} className="max-sm:hidden!" />
              </div>
              <p className="mt-1 truncate text-[13px] text-muted">
                {itemsSummary(o.items)} · {formatDate(o.createdAt)}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[14px] font-medium text-ink tabular">{formatPKR(o.total)}</span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-faint" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
