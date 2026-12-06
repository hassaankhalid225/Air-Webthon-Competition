import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";

const tile = "rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:p-5";

/** Matches the dashboard body layout: hero + KPI grid, pipeline, two lists. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">Loading your dashboard…</span>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div aria-hidden className="rounded-[var(--radius-card)] bg-night p-5 sm:p-6">
          <Skeleton className="h-3 w-32 bg-night-2!" />
          <Skeleton className="mt-5 h-12 w-48 bg-night-2!" />
          <Skeleton className="mt-4 h-3 w-64 max-w-full bg-night-2!" />
          <Skeleton className="mt-2 h-3 w-40 bg-night-2!" />
          <Skeleton className="mt-8 h-3 w-36 bg-night-2!" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={tile}>
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-4 h-7 w-20" />
              <Skeleton className="mt-3 h-3 w-28 max-w-full" />
              <Skeleton className="mt-5 h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
      <div className={tile}>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-5 h-3 w-full rounded-full" />
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-14 rounded-[12px]" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className={tile}>
          <Skeleton className="h-4 w-28" />
          <SkeletonRows rows={4} className="mt-3" />
        </div>
        <div className={tile}>
          <Skeleton className="h-4 w-32" />
          <SkeletonRows rows={4} className="mt-3" />
        </div>
      </div>
    </div>
  );
}
