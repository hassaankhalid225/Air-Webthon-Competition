"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Ban, Undo2 } from "lucide-react";
import { changeStatusAction } from "@/app/app/orders/actions";
import type { OrderActionResult } from "@/app/app/orders/action-types";
import type { OrderStatus } from "@/db/schema";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Eyebrow } from "@/components/ui/eyebrow";
import { SubmitButton } from "@/components/ui/submit-button";
import { NEXT_STATUSES } from "@/lib/status";
import { ActionFeedback } from "./action-feedback";
import { DESTRUCTIVE_STATUSES, STATUS_ACTION_LABEL } from "./order-helpers";

const NEXT_STEP_COPY: Record<OrderStatus, { title: string; body: string }> = {
  new: {
    title: "Send the pakka link",
    body: "Ask the customer to confirm before you pack. Confirmed on a call already? Mark it pakka yourself.",
  },
  awaiting: {
    title: "Waiting for the customer",
    body: "The link is out. If they confirmed on call or voice note, mark it pakka here.",
  },
  confirmed: {
    title: "Pack and hand to courier",
    body: "Customer said haan. Mark it shipped once the courier picks it up.",
  },
  shipped: {
    title: "On the road",
    body: "Mark delivered when cash is collected, or returned if the parcel was refused.",
  },
  delivered: {
    title: "Delivered, cash collected",
    body: "Nothing left to do. This counts towards the customer's trust score.",
  },
  returned: {
    title: "Parcel came back (RTO)",
    body: "Recorded. This customer's next orders will score higher risk automatically.",
  },
  cancelled: {
    title: "Order cancelled",
    body: "No further steps. Stock is free for the next order.",
  },
};

/** Forward step first, so the most common next tap is the primary button. */
const PRIMARY_PREFERENCE: readonly OrderStatus[] = ["confirmed", "shipped", "delivered", "awaiting"];

const DIALOG_COPY: Partial<Record<OrderStatus, { title: string; description: string; confirm: string; pending: string }>> = {
  cancelled: {
    title: "Cancel this order?",
    description: "The customer can no longer confirm from their link and the order leaves the active list. You can't undo this.",
    confirm: "Yes, cancel order",
    pending: "Cancelling…",
  },
  returned: {
    title: "Mark as returned (RTO)?",
    description:
      "Use this when the customer refused the parcel. It adds +40 risk to this phone number's future orders. You can't undo this.",
    confirm: "Yes, mark returned",
    pending: "Saving…",
  },
};

export function StatusActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [state, formAction] = useActionState(changeStatusAction, null);
  const [dialogResult, setDialogResult] = useState<OrderActionResult | null>(null);

  const next = NEXT_STATUSES[status];
  const forward = next.filter((s) => !DESTRUCTIVE_STATUSES.includes(s));
  const destructive = next.filter((s) => DESTRUCTIVE_STATUSES.includes(s));
  const primary = PRIMARY_PREFERENCE.find((s) => forward.includes(s));
  const orderedForward = primary ? [primary, ...forward.filter((s) => s !== primary)] : forward;
  const copy = NEXT_STEP_COPY[status];

  async function runFromDialog(formData: FormData) {
    setDialogResult(await changeStatusAction(null, formData));
  }

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <Eyebrow tone="accent">Next step</Eyebrow>
        <h2 className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em] text-ink">{copy.title}</h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{copy.body}</p>
      </div>

      <ActionFeedback state={dialogResult ?? state} />

      {next.length ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {orderedForward.length ? (
            <form
              action={formAction}
              onSubmit={() => setDialogResult(null)}
              className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
            >
              <input type="hidden" name="orderId" value={orderId} />
              {orderedForward.map((to) => (
                <SubmitButton
                  key={to}
                  name="to"
                  value={to}
                  variant={to === primary ? "primary" : "secondary"}
                  pendingLabel="Saving…"
                >
                  {STATUS_ACTION_LABEL[to]}
                  {to === primary ? <ArrowRight aria-hidden /> : null}
                </SubmitButton>
              ))}
            </form>
          ) : null}

          {destructive.map((to) => {
            const d = DIALOG_COPY[to];
            if (!d) return null;
            return (
              <ConfirmDialog
                key={to}
                action={runFromDialog}
                fields={{ orderId, to }}
                title={d.title}
                description={d.description}
                confirmLabel={d.confirm}
                pendingLabel={d.pending}
                cancelLabel="Keep it"
                triggerVariant={to === "returned" ? "secondary" : "ghost"}
                triggerClassName={to === "cancelled" ? "text-danger hover:bg-danger-soft hover:text-danger" : undefined}
                triggerLabel={
                  <>
                    {to === "cancelled" ? <Ban aria-hidden /> : <Undo2 aria-hidden />}
                    {STATUS_ACTION_LABEL[to]}
                  </>
                }
              />
            );
          })}
        </div>
      ) : null}
    </Card>
  );
}
