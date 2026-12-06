import { Skeleton } from "@/components/ui/skeleton";

function CardSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={`rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6 ${className ?? ""}`}>
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-3 h-5 w-48" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} className={i === lines - 1 ? "h-3.5 w-2/3" : "h-3.5 w-full"} />
        ))}
      </div>
    </div>
  );
}

export default function OrderLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5 lg:gap-6">
      <span className="sr-only">Loading order…</span>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-24" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <Skeleton className="h-8 w-32" />
        </div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
        <CardSkeleton lines={2} />
        <CardSkeleton lines={2} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-5">
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:gap-5">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={3} />
        </div>
        <div className="flex flex-col gap-4 lg:col-start-1 lg:row-start-1 lg:gap-5">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={5} />
        </div>
      </div>
    </div>
  );
}
