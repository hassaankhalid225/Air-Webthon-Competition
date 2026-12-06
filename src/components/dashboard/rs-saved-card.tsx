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
      className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] bg-night p-5 text-night-ink shadow-2 ring-1 ring-inset ring-night-accent/20 sm:p-7"
    >
      {/* Soft accent glow so the headline number reads as the hero in light and dark themes. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-24 -z-10 size-72 rounded-full bg-night-accent/15 blur-3xl"
      />

      <p
        id="rs-saved-title"
        className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.13em] text-night-accent"
      >
        <ShieldCheck aria-hidden className="size-3.5" />
        Rs saved by Pakka
      </p>

      <div className="flex flex-1 flex-col justify-center py-5 sm:py-6">
        <p className="sr-only">{formatPKR(rsSaved)}</p>
        <p aria-hidden className="flex items-baseline gap-2 font-semibold leading-[0.9] tracking-[-0.05em] tabular">
          <span className="text-[clamp(22px,2.4vw,30px)] tracking-[-0.02em] text-night-accent">Rs</span>
          <span className="text-[clamp(52px,7vw,88px)]">{formatNumber(Math.max(0, Math.round(rsSaved)))}</span>
        </p>
        <p className="mt-2 text-[14px] font-medium text-night-ink">Courier losses you didn&rsquo;t take</p>

        <p className="mt-2 max-w-[44ch] text-[13.5px] leading-relaxed text-night-muted">
          {hasSaved ? (
            <>
              <span className="font-medium text-night-ink tabular">{formatNumber(blockedRiskyOrders)}</span> risky{" "}
              {blockedRiskyOrders === 1 ? "order" : "orders"} stopped before shipping ×{" "}
              <span className="font-medium text-night-ink">{formatPKR(RTO_COST_PKR)}</span> return cost each.
            </>
          ) : (
            <>
              Nothing stopped yet. When you cancel a high-risk order before it ships, the{" "}
              {formatPKR(RTO_COST_PKR)} courier loss you avoided is counted here.
            </>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-4 border-t border-night-2 pt-4">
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
          className="inline-flex items-center gap-1 self-start rounded-full text-[13px] font-medium text-night-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-night-accent"
        >
          Review high-risk orders
          <ArrowUpRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </section>
  );
}
