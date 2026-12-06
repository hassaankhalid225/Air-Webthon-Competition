import { Skeleton } from "@/components/ui/skeleton";

export default function OrdersLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5 lg:gap-6">
      <span className="sr-only">Loading orders…</span>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-3.5 w-64" />
        </div>
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="flex gap-1.5 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 flex-1 rounded-[var(--radius-field)]" />
        <Skeleton className="h-11 w-full rounded-[var(--radius-field)] sm:w-60" />
      </div>

      <ul aria-hidden className="flex flex-col gap-2.5 lg:hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <div className="flex justify-between gap-3">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-3.5 w-3/4" />
            <div className="mt-3 flex justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          </li>
        ))}
      </ul>

      <div aria-hidden className="hidden rounded-[var(--radius-card)] border border-line bg-surface lg:block">
        <div className="border-b border-line px-4 py-3">
          <Skeleton className="h-3 w-1/2" />
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-6 border-b border-line px-4 py-3.5 last:border-0">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
