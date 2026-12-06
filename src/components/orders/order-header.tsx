import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { OrderSource, OrderStatus } from "@/db/schema";
import { RiskBadge, StatusBadge } from "@/components/ui/badge";
import { formatDateTime, formatPKR } from "@/lib/format";

export function OrderHeader({
  code,
  status,
  riskScore,
  total,
  createdAt,
  source,
  createdByName,
  customerName,
}: {
  code: string;
  status: OrderStatus;
  riskScore: number;
  total: number;
  createdAt: Date;
  source: OrderSource;
  createdByName: string | null;
  customerName: string;
}) {
  return (
    <header className="flex flex-col gap-4">
      <Link
        href="/app/orders"
        className="inline-flex items-center gap-1.5 self-start rounded-full py-1 pr-2 text-[13px] font-medium text-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> All orders
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-[clamp(24px,3vw,32px)] font-semibold leading-none tracking-[-0.02em] text-ink">
              {code}
            </h1>
            <StatusBadge status={status} />
            <RiskBadge score={riskScore} />
          </div>
          <p className="mt-2.5 text-[13.5px] text-muted">
            <span className="font-medium text-ink-2">{customerName}</span>
            <span aria-hidden> · </span>
            Placed <time dateTime={createdAt.toISOString()}>{formatDateTime(createdAt)}</time>
            <span aria-hidden> · </span>
            {source === "chat" ? "from a pasted chat" : "entered manually"}
            {createdByName ? ` by ${createdByName}` : ""}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Cash on delivery</p>
          <p className="text-[26px] font-semibold leading-tight tracking-[-0.02em] tabular text-ink">{formatPKR(total)}</p>
        </div>
      </div>
    </header>
  );
}
