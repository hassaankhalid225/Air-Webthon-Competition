import { ShieldCheck } from "lucide-react";
import { RiskBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { riskBand } from "@/lib/risk";

const POINTS_RE = /\s*\(([+−-]\d+)\)\s*$/;

function splitReason(reason: string): { text: string; points: string | null } {
  const m = reason.match(POINTS_RE);
  return m ? { text: reason.slice(0, m.index), points: m[1] } : { text: reason, points: null };
}

export function RiskCard({ score, reasons }: { score: number; reasons: string[] }) {
  const band = riskBand(score);
  const clamped = Math.max(0, Math.min(100, score));

  return (
    <Card>
      <CardHeader
        title="Fake-order risk"
        description="How likely this COD parcel comes back"
        action={<RiskBadge score={score} showScore={false} />}
      />

      <div className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "text-[34px] font-semibold leading-none tracking-[-0.03em] tabular",
            band === "high" ? "text-danger" : band === "medium" ? "text-warn" : "text-ok",
          )}
        >
          {clamped}
        </span>
        <span className="text-[13px] text-muted">/ 100</span>
      </div>

      <div
        role="meter"
        aria-label="Risk score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped} of 100, ${band} risk`}
        className="relative mt-3 pb-5"
      >
        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
          <span className="h-full w-[30%] bg-ok-soft" />
          <span className="h-full w-[30%] bg-warn-soft" />
          <span className="h-full w-[40%] bg-danger-soft" />
        </div>
        <span
          aria-hidden
          className={cn(
            "absolute top-[-3px] h-3.5 w-1 -translate-x-1/2 rounded-full ring-2 ring-surface",
            band === "high" ? "bg-danger" : band === "medium" ? "bg-warn" : "bg-ok",
          )}
          style={{ left: `${clamped}%` }}
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 flex font-mono text-[10px] text-faint">
          <span className="w-[30%]">0</span>
          <span className="w-[30%]">30</span>
          <span className="flex w-[40%] justify-between">
            <span>60</span>
            <span>100</span>
          </span>
        </div>
      </div>

      {reasons.length ? (
        <ul className="mt-4 flex flex-col divide-y divide-line border-t border-line" aria-label="Why this score">
          {reasons.map((r) => {
            const { text, points } = splitReason(r);
            const lowers = points?.startsWith("−") || points?.startsWith("-");
            return (
              <li key={r} className="flex items-start justify-between gap-3 py-2.5 text-[13.5px]">
                <span className="text-ink-2">{text}</span>
                {points ? (
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular",
                      lowers ? "bg-ok-soft text-ok" : "bg-sunken text-ink-2",
                    )}
                  >
                    {points}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-[13.5px] text-ok">
          <ShieldCheck aria-hidden className="size-4" /> No risk signals. Looks like a clean order.
        </p>
      )}
      <p className="mt-3 text-[12px] leading-relaxed text-muted">
        Re-checked when the address changes. A customer confirming via the link lowers it by 30.
      </p>
    </Card>
  );
}
