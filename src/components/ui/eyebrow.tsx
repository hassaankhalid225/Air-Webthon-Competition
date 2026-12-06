import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Eyebrow({
  className,
  tone = "muted",
  ...props
}: ComponentProps<"p"> & { tone?: "muted" | "accent" | "ink" }) {
  return (
    <p
      className={cn(
        "font-mono text-[11px] font-medium uppercase tracking-[0.14em]",
        tone === "accent" ? "text-accent" : tone === "ink" ? "text-ink" : "text-muted",
        className,
      )}
      {...props}
    />
  );
}
