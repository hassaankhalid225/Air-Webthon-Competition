"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteOrderAction } from "@/app/app/orders/actions";
import type { OrderActionResult } from "@/app/app/orders/action-types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionFeedback } from "./action-feedback";

const OWNER_ONLY = "Only the shop owner can delete orders";

export function DeleteOrder({ orderId, code, canDelete }: { orderId: string; code: string; canDelete: boolean }) {
  const [result, setResult] = useState<OrderActionResult | null>(null);

  async function run(formData: FormData) {
    // Redirects to the orders list on success; only failures come back here.
    setResult(await deleteOrderAction(null, formData));
  }

  return (
    <section
      aria-labelledby="danger-zone"
      className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-dashed border-line-strong p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="min-w-0">
        <h2 id="danger-zone" className="text-[15px] font-semibold text-ink">
          Delete order
        </h2>
        <p id="danger-zone-desc" className="mt-0.5 text-[13px] text-muted">
          {canDelete
            ? "Removes the order and its timeline for good. Prefer “Cancel order” to keep the record."
            : `${OWNER_ONLY}. Use “Cancel order” instead.`}
        </p>
        <ActionFeedback state={result} className="mt-3" />
      </div>
      {canDelete ? (
        <ConfirmDialog
          action={run}
          fields={{ orderId }}
          title={`Delete ${code}?`}
          description="The order, its items and its timeline will be permanently deleted. The customer's link will stop working. This can't be undone."
          confirmLabel="Delete for good"
          pendingLabel="Deleting…"
          cancelLabel="Keep order"
          triggerVariant="secondary"
          triggerClassName="text-danger hover:border-danger/40 hover:bg-danger-soft"
          triggerLabel={
            <>
              <Trash2 aria-hidden /> Delete order
            </>
          }
        />
      ) : (
        // Disabled buttons don't receive hover, so the tooltip lives on the wrapper.
        <span title={OWNER_ONLY} className="inline-flex cursor-not-allowed self-start sm:self-auto">
          <Button variant="secondary" disabled aria-describedby="danger-zone-desc">
            <Trash2 aria-hidden /> Delete order
          </Button>
        </span>
      )}
    </section>
  );
}
