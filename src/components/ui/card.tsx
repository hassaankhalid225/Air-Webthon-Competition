import type { ComponentProps } from "react";
import { cn } from "./cn";

export type CardProps = ComponentProps<"div"> & {
  /** none = 0, sm = 16px, md = 20/24px (default), lg = 28/32px */
  padding?: "none" | "sm" | "md" | "lg";
  /** sunken cards sit inside other cards (e.g. a raw chat block) */
  tone?: "surface" | "sunken";
};

const pad = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-7 sm:p-8",
} as const;

export function Card({ padding = "md", tone = "surface", className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border border-line",
        tone === "surface" ? "bg-surface shadow-1" : "bg-sunken",
        pad[padding],
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
