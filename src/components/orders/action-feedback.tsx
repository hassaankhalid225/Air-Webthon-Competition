"use client";

import { useState } from "react";
import { NoticeBanner } from "@/components/ui/notice";
import type { OrderActionState } from "@/app/app/orders/action-types";

/** Inline success / error banner for an action result. Dismissible; reappears on the next result. */
export function ActionFeedback({ state, className }: { state: OrderActionState; className?: string }) {
  const [dismissed, setDismissed] = useState<OrderActionState>(null);
  if (!state || state === dismissed) return null;
  return (
    <NoticeBanner
      tone={state.ok ? "success" : "error"}
      message={state.ok ? state.message : state.error}
      onDismiss={() => setDismissed(state)}
      className={className}
    />
  );
}
