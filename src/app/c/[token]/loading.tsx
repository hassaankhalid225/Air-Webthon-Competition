import { Skeleton } from "@/components/ui/skeleton";

/** Receipt-shaped placeholder while the order loads (customers are often on slow mobile data). */
export default function CustomerOrderLoading() {
  return (
    <div className="min-h-dvh bg-paper">
      <div
        role="status"
        aria-live="polite"
        className="mx-auto flex w-full max-w-[520px] flex-col gap-4 px-4 pb-8 pt-7 sm:px-6 sm:pt-14"
      >
        <span className="sr-only">Loading your order…</span>
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-12 rounded-[var(--radius-card)]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-7 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </div>
        <div className="mt-3 space-y-2 px-1">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-3.5 w-4/5" />
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-surface">
          <div className="flex justify-between px-5 pb-4 pt-5">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-20" />
          </div>
          <div className="space-y-4 border-t border-dashed border-line-strong px-5 py-4">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className="flex justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
          <Skeleton className="h-16 rounded-none rounded-b-[var(--radius-card)]" />
        </div>
        <Skeleton className="h-28 rounded-[var(--radius-card)]" />
        <Skeleton className="h-14 rounded-full" />
      </div>
    </div>
  );
}
