import { Info } from "lucide-react";
import { RiskBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { formatPKR } from "@/lib/format";
import type { RiskResult } from "@/lib/risk";

export type HistoryKnowledge = "known" | "checking" | "unknown";

/** Live total + risk score for the draft (final score is re-computed on save). */
export function RiskPreview({
  risk,
  history,
  subtotal,
  deliveryFee,
  total,
  missingPrices,
  ready,
  className,
}: {
  risk: RiskResult;
  history: HistoryKnowledge;
  subtotal: number;
  deliveryFee: number;
  total: number;
  missingPrices: number;
  /** False until a phone or address is entered, so an empty form isn't flagged high risk. */
  ready: boolean;
  className?: string;
}) {
  return (
    <section
      aria-labelledby="cap-summary-title"
      className={cn("rounded-[var(--radius-card)] border border-line bg-sunken/60 p-4 sm:p-5", className)}
    >
      <h3 id="cap-summary-title" className="sr-only">
        Order total and risk preview
      </h3>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-[14px]">
        <dt className="text-muted">Items</dt>
        <dd className="text-right font-mono tabular text-ink-2">{formatPKR(subtotal)}</dd>
        <dt className="text-muted">Delivery</dt>
        <dd className="text-right font-mono tabular text-ink-2">{formatPKR(deliveryFee)}</dd>
        <dt className="mt-1.5 border-t border-line pt-2.5 font-semibold text-ink">Total (COD)</dt>
        <dd
          className="mt-1.5 border-t border-line pt-2.5 text-right font-mono text-[18px] font-semibold tabular text-ink"
          aria-live="polite"
        >
          {formatPKR(total)}
        </dd>
      </dl>
      {missingPrices > 0 ? (
        <p className="mt-2 text-[12.5px] font-medium text-warn">
          {missingPrices} item{missingPrices === 1 ? " has" : "s have"} no price yet, total will change.
        </p>
      ) : null}

      <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-ink-2">Risk preview</p>
          {ready ? <RiskBadge score={risk.score} /> : null}
        </div>
        {!ready ? (
          <p className="mt-2.5 text-[13px] text-muted">
            Add the phone number and address to see the risk score.
          </p>
        ) : risk.reasons.length ? (
          <ul className="mt-2.5 flex flex-col gap-1 text-[13px] text-muted" aria-live="polite">
            {risk.reasons.map((r) => (
              <li key={r} className="flex gap-2">
                <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-current" />
                {r}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2.5 text-[13px] text-muted">Valid number, full address, known good customer.</p>
        )}
        <p className="mt-3 flex items-start gap-1.5 text-[12px] text-muted">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {history === "known"
            ? "Includes this number's order history in your shop. Re-checked when you save."
            : history === "checking"
              ? "Checking this number's history…"
              : "Order history is checked on save."}
        </p>
      </div>
    </section>
  );
}
