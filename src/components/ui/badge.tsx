import type { ComponentProps } from "react";
import { Check, CircleAlert, ShieldAlert, ShieldCheck, Undo2 } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { riskBand, type RiskBand } from "@/lib/risk";
import { cn } from "./cn";

export type BadgeTone = "neutral" | "accent" | "warn" | "danger" | "ok" | "info" | "muted";

const tones: Record<BadgeTone, string> = {
  neutral: "border-line-strong bg-surface text-ink-2",
  accent: "border-transparent bg-accent-soft text-accent-soft-ink",
  warn: "border-transparent bg-warn-soft text-warn",
  danger: "border-transparent bg-danger-soft text-danger",
  ok: "border-transparent bg-ok-soft text-ok",
  info: "border-transparent bg-info-soft text-info",
  muted: "border-line bg-sunken text-muted",
};

export type BadgeProps = ComponentProps<"span"> & { tone?: BadgeTone; dot?: boolean };

export function Badge({ tone = "neutral", dot, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[12px] font-medium leading-none [&_svg]:size-3.5",
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

/* ----------------------------------------------------------------------------
   Order status
   ---------------------------------------------------------------------------- */

export type { OrderStatus };

export const STATUS_BADGE_LABEL: Record<OrderStatus, string> = {
  new: "New",
  awaiting: "Awaiting confirm",
  confirmed: "Pakka",
  shipped: "Shipped",
  delivered: "Delivered",
  returned: "Returned (RTO)",
  cancelled: "Cancelled",
};

const STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  new: "neutral",
  awaiting: "warn",
  confirmed: "accent",
  shipped: "info",
  delivered: "ok",
  returned: "danger",
  cancelled: "muted",
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  if (status === "confirmed") {
    return (
      <Badge tone="accent" className={className}>
        {STATUS_BADGE_LABEL.confirmed}
        <Check aria-hidden strokeWidth={3} />
        <span className="sr-only">(customer confirmed)</span>
      </Badge>
    );
  }
  if (status === "returned") {
    return (
      <Badge tone="danger" className={className}>
        <Undo2 aria-hidden />
        {STATUS_BADGE_LABEL.returned}
      </Badge>
    );
  }
  return (
    <Badge
      tone={STATUS_TONE[status]}
      dot={status !== "cancelled"}
      className={cn(status === "cancelled" && "line-through decoration-1", className)}
    >
      {STATUS_BADGE_LABEL[status]}
    </Badge>
  );
}

/* ----------------------------------------------------------------------------
   Risk
   ---------------------------------------------------------------------------- */

export { riskBand, type RiskBand };

export const RISK_LABEL: Record<RiskBand, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
};

export function RiskBadge({
  score,
  showScore = true,
  className,
}: {
  score: number;
  showScore?: boolean;
  className?: string;
}) {
  const band = riskBand(score);
  const tone: BadgeTone = band === "high" ? "danger" : band === "medium" ? "warn" : "ok";
  const Icon = band === "high" ? ShieldAlert : band === "medium" ? CircleAlert : ShieldCheck;
  return (
    <Badge tone={tone} className={className} title={`Risk score ${score} of 100`}>
      <Icon aria-hidden />
      {RISK_LABEL[band]}
      {showScore ? <span className="font-mono text-[11px] opacity-80 tabular">{score}</span> : null}
    </Badge>
  );
}
