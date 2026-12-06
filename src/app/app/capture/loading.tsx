import { Skeleton } from "@/components/ui/skeleton";

export default function CaptureLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">Loading chat capture…</span>
      <div className="max-w-2xl space-y-3">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start">
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
          <div className="space-y-4 p-5 sm:p-6">
            <Skeleton className="h-4 w-80 max-w-full" />
            <Skeleton className="h-[220px] w-full rounded-[var(--radius-field)] sm:h-[260px]" />
            <Skeleton className="h-3 w-28" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-9 w-40 rounded-full" />
              <Skeleton className="h-9 w-44 rounded-full" />
              <Skeleton className="h-9 w-48 rounded-full" />
            </div>
          </div>
          <div className="flex justify-between gap-3 border-t border-line px-5 py-4 sm:px-6">
            <Skeleton className="h-10 w-40 rounded-full" />
            <Skeleton className="h-12 w-36 rounded-full" />
          </div>
        </div>
        <div className="hidden space-y-4 rounded-[var(--radius-card)] border border-line p-6 lg:block">
          <Skeleton className="h-3 w-28" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
