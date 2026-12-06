import { History, RotateCw, ShieldAlert, UserRoundCheck } from "lucide-react";
import type { CustomerLookup } from "@/app/app/capture/types";
import { cn } from "@/components/ui/cn";
import { Spinner } from "@/components/ui/spinner";

export type LookupView = { status: "checking" } | { status: "done"; result: CustomerLookup };

/** "Returning customer — N orders, M returned" banner under the phone field. */
export function ReturningCustomer({
  lookup,
  onUseSaved,
  savedDiffers,
  onRetry,
}: {
  lookup: LookupView | null;
  onUseSaved: () => void;
  savedDiffers: boolean;
  onRetry: () => void;
}) {
  if (!lookup) return null;

  if (lookup.status === "checking") {
    return (
      <p role="status" className="flex items-center gap-2 text-[12.5px] text-muted">
        <Spinner className="size-3" />
        Checking this number in your customers…
      </p>
    );
  }

  const r = lookup.result;
  if (!r.ok) {
    return (
      <p role="status" className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
        {r.error}
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 font-medium text-ink underline underline-offset-2"
        >
          <RotateCw aria-hidden className="size-3" />
          Retry
        </button>
      </p>
    );
  }

  if (!r.found) {
    return r.phone ? (
      <p role="status" className="text-[12.5px] text-muted">
        New customer for your shop. Pehla order!
      </p>
    ) : null;
  }

  const risky = r.returned > 0;
  const Icon = risky ? ShieldAlert : r.delivered > 0 ? UserRoundCheck : History;
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-2 rounded-[var(--radius-field)] border px-3 py-2.5 text-[13px] sm:flex-row sm:items-center sm:justify-between",
        risky ? "border-danger/25 bg-danger-soft text-danger" : "border-accent/25 bg-accent-soft text-accent-soft-ink",
      )}
    >
      <p className="flex items-start gap-2">
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-semibold">Returning customer</span> — {r.previousOrders} order
          {r.previousOrders === 1 ? "" : "s"}, {r.returned} returned
          <span className="block text-[12px] opacity-80">
            Saved as {r.name}, {r.city}
          </span>
        </span>
      </p>
      {savedDiffers ? (
        <button
          type="button"
          onClick={onUseSaved}
          className="self-start whitespace-nowrap rounded-full border border-current/30 px-3 py-1 text-[12.5px] font-medium hover:bg-surface/60 sm:self-auto"
        >
          Use saved address
        </button>
      ) : null}
    </div>
  );
}
