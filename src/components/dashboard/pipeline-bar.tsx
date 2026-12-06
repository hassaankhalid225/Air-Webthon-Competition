import Link from "next/link";
import type { OrderStatus } from "@/db/schema";
import { STATUS_BADGE_LABEL } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { formatNumber } from "@/lib/format";
import { ACTIVE_STATUSES, ORDER_STATUSES } from "@/lib/status";

/** Segment colour per status; mirrors the StatusBadge tones. */
const SEGMENT: Record<OrderStatus, string> = {
  new: "bg-faint",
  awaiting: "bg-warn",
  confirmed: "bg-accent",
  shipped: "bg-info",
  delivered: "bg-ok",
  returned: "bg-danger",
  cancelled: "bg-line-strong",
};

function ordersHref(status: OrderStatus): string {
  return `/app/orders?status=${status}`;
}

/** Status pipeline: one stacked bar (cancelled left out) plus a linked count per status. */
export function PipelineBar({ pipeline }: { pipeline: Record<OrderStatus, number> }) {
  const inFlow = ORDER_STATUSES.filter((s) => s !== "cancelled");
  const flowTotal = inFlow.reduce((sum, s) => sum + pipeline[s], 0);
  const open = ACTIVE_STATUSES.reduce((sum, s) => sum + pipeline[s], 0);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] text-muted">
        <span className="font-semibold text-ink tabular">{formatNumber(open)}</span> open{" "}
        {open === 1 ? "order" : "orders"} moving through the pipeline
      </p>

      {flowTotal > 0 ? (
        <div aria-hidden className="flex h-3 w-full gap-[3px] overflow-hidden rounded-full">
          {inFlow
            .filter((s) => pipeline[s] > 0)
            .map((s) => (
              <Link
                key={s}
                href={ordersHref(s)}
                tabIndex={-1}
                title={`${STATUS_BADGE_LABEL[s]}: ${pipeline[s]}`}
                className={cn("min-w-2 transition-opacity hover:opacity-75", SEGMENT[s])}
                style={{ flexGrow: pipeline[s], flexBasis: 0 }}
              />
            ))}
        </div>
      ) : (
        <div aria-hidden className="h-3 w-full rounded-full border border-dashed border-line-strong" />
      )}

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        {ORDER_STATUSES.map((s) => (
          <li key={s}>
            <Link
              href={ordersHref(s)}
              aria-label={`${STATUS_BADGE_LABEL[s]}: ${pipeline[s]} ${pipeline[s] === 1 ? "order" : "orders"}`}
              className="group flex h-full flex-col gap-1.5 rounded-[12px] border border-line px-3 py-2.5 transition-colors hover:border-line-strong hover:bg-sunken"
            >
              <span className="flex items-center gap-1.5 text-[12px] text-muted group-hover:text-ink-2">
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", SEGMENT[s])} />
                <span className="truncate">{STATUS_BADGE_LABEL[s]}</span>
              </span>
              <span
                className={cn(
                  "text-[20px] font-semibold leading-none tracking-[-0.02em] tabular",
                  pipeline[s] === 0 ? "text-faint" : "text-ink",
                )}
              >
                {formatNumber(pipeline[s])}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
