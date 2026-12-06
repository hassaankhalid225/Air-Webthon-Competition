import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";

const card = "rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6";

export default function TeamLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 lg:gap-7">
      <span className="sr-only">Loading your team…</span>
      <div className="space-y-2.5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-6">
        <div className={card}>
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-2 h-3 w-24" />
          <SkeletonRows rows={3} className="mt-3" />
        </div>
        <div className={`${card} lg:row-span-2`}>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-full" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="mt-5 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-11 w-full rounded-[var(--radius-field)]" />
            </div>
          ))}
          <Skeleton className="mt-6 h-10 w-full rounded-full" />
        </div>
        <div className={card}>
          <Skeleton className="h-4 w-32" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="mt-4 flex items-center justify-between gap-4">
              <Skeleton className="h-3 w-3/5" />
              <div className="flex gap-6">
                <Skeleton className="size-6 rounded-full" />
                <Skeleton className="size-6 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
