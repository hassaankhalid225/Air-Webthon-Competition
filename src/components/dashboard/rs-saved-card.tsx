import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { formatNumber, formatPKR } from "@/lib/format";
import { RTO_COST_PKR } from "@/lib/risk";

const MAX_PARCELS = 28;

/** Hero KPI: money not lost to refused COD parcels because risky orders were stopped. */
export function RsSavedCard({ rsSaved, blockedRiskyOrders }: { rsSaved: number; blockedRiskyOrders: number }) {
  const shown = Math.min(blockedRiskyOrders, MAX_PARCELS);
  const overflow = blockedRiskyOrders - shown;
  const hasSaved = blockedRiskyOrders > 0;

  return (
    <section
      aria-labelledby="rs-saved-title"
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] bg-night p-5 text-night-ink shadow-2 sm:p-6"
    >
      <p
        id="rs-saved-title"
        className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.13em] text-night-accent"
      >
        <ShieldCheck aria-hidden className="size-3.5" />
        Rs saved by Pakka
      </p>

      <p className="mt-4 text-[clamp(38px,5vw,56px)] font-semibold leading-[0.95] tracking-[-0.045em] tabular">
        {formatPKR(rsSaved)}
      </p>

      <p className="mt-3 max-w-[40ch] text-[13.5px] leading-relaxed text-night-muted">
        {hasSaved ? (
          <>
            <span className="font-medium text-night-ink tabular">{formatNumber(blockedRiskyOrders)}</span> risky{" "}
            {blockedRiskyOrders === 1 ? "order" : "orders"} stopped before shipping ×{" "}
            <span className="font-medium text-night-ink">{formatPKR(RTO_COST_PKR)}</span> courier loss each.
          </>
        ) : (
          <>
            Nothing stopped yet. When you cancel a high-risk order before it ships, the{" "}
            {formatPKR(RTO_COST_PKR)} courier loss you avoided is counted here.
          </>
        )}
      </p>

      <div className="mt-6 flex flex-col gap-4 border-t border-night-2 pt-4 sm:mt-auto">
        {hasSaved ? (
          <div>
            <div aria-hidden className="flex flex-wrap items-center gap-1.5">
              {Array.from({ length: shown }, (_, i) => (
                <span key={i} className="relative size-4 rounded-[4px] border border-night-accent/60 bg-night-2">
                  <span className="absolute inset-x-0.5 top-1/2 h-px -translate-y-1/2 rotate-[-35deg] bg-night-accent" />
                </span>
              ))}
              {overflow > 0 ? (
                <span className="ml-1 font-mono text-[11px] text-night-muted">+{formatNumber(overflow)}</span>
              ) : null}
            </div>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-night-muted">
              Each box: one risky parcel that never shipped
            </p>
          </div>
        ) : null}
        <Link
          href="/app/orders?risk=high"
          className="inline-flex items-center gap-1 self-start rounded-full text-[13px] font-medium text-night-accent underline-offset-4 hover:underline"
        >
          Review high-risk orders
          <ArrowUpRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </section>
  );
}
