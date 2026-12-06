import type { LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/cn";

export type KpiCardProps = {
  label: string;
  icon?: LucideIcon;
  /** The headline number, already formatted. */
  value: React.ReactNode;
  /** Smaller line under the value (delta, explanation). */
  caption?: React.ReactNode;
  /** A small pure-CSS/SVG visual under the caption. */
  visual?: React.ReactNode;
  className?: string;
};

/** One KPI tile: label, big tabular number, one line of context, an optional mini visual. */
export function KpiCard({ label, icon: Icon, value, caption, visual, className }: KpiCardProps) {
  return (
    <section
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-1 sm:p-5",
        className,
      )}
    >
      <p className="flex items-start gap-1.5 font-mono text-[10.5px] font-medium uppercase leading-[1.35] tracking-[0.13em] text-muted">
        {Icon ? <Icon aria-hidden className="size-3.5 shrink-0" /> : null}
        <span>{label}</span>
      </p>
      <div className="mt-3 text-[clamp(22px,2.4vw,30px)] font-semibold leading-none tracking-[-0.03em] text-ink tabular">
        {value}
      </div>
      {caption ? <div className="mt-2 text-[12.5px] leading-snug text-muted">{caption}</div> : null}
      {visual ? <div className="mt-auto pt-4">{visual}</div> : null}
    </section>
  );
}

/** Horizontal 0–100 meter, optionally with a shaded reference band (e.g. "typical 20–30%"). */
export function Meter({
  value,
  tone = "accent",
  band,
  label,
}: {
  value: number;
  tone?: "accent" | "ok" | "warn" | "danger";
  band?: { from: number; to: number; label: string };
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const fill = {
    accent: "bg-accent",
    ok: "bg-ok",
    warn: "bg-warn",
    danger: "bg-danger",
  }[tone];
  return (
    <div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="relative h-2 overflow-hidden rounded-full bg-sunken"
      >
        {band ? (
          <span
            aria-hidden
            className="absolute inset-y-0 bg-line-strong/70"
            style={{ left: `${band.from}%`, width: `${band.to - band.from}%` }}
          />
        ) : null}
        <span
          aria-hidden
          className={cn("absolute inset-y-0 left-0 rounded-full", fill)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {band ? (
        <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-faint">{band.label}</p>
      ) : null}
    </div>
  );
}
