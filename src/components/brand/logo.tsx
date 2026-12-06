import { cn } from "@/components/ui/cn";

/** Pakka mark: a chat bubble with a tick, i.e. a conversation that became a confirmed order. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <path
        d="M6 4h20a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H14.5l-6.2 4.6c-.7.5-1.6 0-1.6-.8V25H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z"
        fill="var(--accent)"
      />
      <path
        d="m10 14.8 4 4 8-8.3"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-ink", className)}>
      <LogoMark className={markClassName} />
      <span className="text-[19px] font-semibold tracking-[-0.03em]">Pakka</span>
    </span>
  );
}
