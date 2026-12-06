import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";

export default function CustomersLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">Loading customers…</span>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-3.5 w-64" />
        </div>
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-[var(--radius-field)] sm:max-w-md" />
        <Skeleton className="h-11 w-24 rounded-full" />
      </div>
      <div className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-1 sm:px-5">
        <SkeletonRows rows={7} />
      </div>
    </div>
  );
}
