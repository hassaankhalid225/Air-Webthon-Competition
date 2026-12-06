"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/button";

export default function OrdersError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface px-6 py-14 text-center shadow-1"
    >
      <span className="grid size-11 place-items-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert aria-hidden className="size-5" />
      </span>
      <h1 className="text-[17px] font-semibold text-ink">Orders load nahi ho sake</h1>
      <p className="max-w-sm text-[13.5px] leading-relaxed text-muted">
        We couldn&rsquo;t reach your orders just now. Nothing was lost — this is usually a dropped connection.
      </p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden /> Try again
        </Button>
        <LinkButton href="/app" variant="secondary">
          Back to dashboard
        </LinkButton>
      </div>
    </div>
  );
}
