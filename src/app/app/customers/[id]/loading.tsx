import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";

export default function CustomerLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">Loading customer…</span>
      <Skeleton className="h-4 w-28" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 rounded-full" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </div>
      </div>
      <Skeleton className="h-20 rounded-[var(--radius-card)]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-3 h-6 w-12" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-1 sm:px-5">
          <SkeletonRows rows={4} />
        </div>
        <Skeleton className="h-48 rounded-[var(--radius-card)]" />
      </div>
    </div>
  );
}
