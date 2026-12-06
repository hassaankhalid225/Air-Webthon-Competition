"use client";

import { useActionState, useState } from "react";
import { MapPin, Pencil, StickyNote } from "lucide-react";
import { updateOrderDetailsAction } from "@/app/app/orders/actions";
import type { OrderActionResult, OrderActionState } from "@/app/app/orders/action-types";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionFeedback } from "./action-feedback";

export type DeliveryDetailsProps = {
  orderId: string;
  city: string;
  address: string;
  notes: string;
  /** Address and city can only change before the parcel ships. */
  addressLocked: boolean;
  canEdit: boolean;
};

export function DeliveryDetails({ orderId, city, address, notes, addressLocked, canEdit }: DeliveryDetailsProps) {
  const [editing, setEditing] = useState(false);
  const [state, formAction] = useActionState(
    async (prev: OrderActionState, formData: FormData): Promise<OrderActionResult> => {
      const result = await updateOrderDetailsAction(prev, formData);
      if (result.ok) setEditing(false);
      return result;
    },
    null,
  );

  // Cancel discards the last result, so a rejected save doesn't linger under the saved address
  // or refill the form with the rejected values next time.
  const [discarded, setDiscarded] = useState<OrderActionState>(null);
  const current = state === discarded ? null : state;
  const failed = current && !current.ok ? current : null;
  const values = failed?.values;
  const errors = failed?.fieldErrors ?? {};
  const fid = (name: string) => `order-${orderId}-${name}`;

  if (!editing) {
    return (
      <div className="flex flex-col gap-3">
        <ActionFeedback state={current?.ok ? current : null} />
        <div className="flex items-start gap-3">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] leading-relaxed text-ink">{address}</p>
            <p className="text-[13px] font-medium text-ink-2">{city}</p>
          </div>
        </div>
        {notes ? (
          <div className="flex items-start gap-3">
            <StickyNote aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
            <p className="min-w-0 flex-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">{notes}</p>
          </div>
        ) : null}
        {canEdit ? (
          <Button variant="secondary" size="sm" className="self-start" onClick={() => setEditing(true)}>
            <Pencil aria-hidden /> Edit {addressLocked ? "notes" : "address & notes"}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="orderId" value={orderId} />
      <ActionFeedback state={failed} />
      <Field
        id={fid("address")}
        label="Delivery address"
        error={errors.address}
        hint={addressLocked ? "Already shipped, the address can't change now." : "House / street / block helps the rider and lowers risk."}
      >
        <Textarea
          id={fid("address")}
          name="address"
          rows={3}
          required
          minLength={10}
          maxLength={300}
          readOnly={addressLocked}
          defaultValue={values?.address ?? address}
          invalid={Boolean(errors.address)}
          hasHint
          autoFocus={!addressLocked}
        />
      </Field>
      <Field id={fid("city")} label="City" error={errors.city}>
        <Input
          id={fid("city")}
          name="city"
          required
          maxLength={60}
          readOnly={addressLocked}
          defaultValue={values?.city ?? city}
          invalid={Boolean(errors.city)}
          autoComplete="address-level2"
        />
      </Field>
      <Field id={fid("notes")} label="Notes" optional error={errors.notes} hint="Only your team sees notes.">
        <Textarea
          id={fid("notes")}
          name="notes"
          rows={2}
          maxLength={1000}
          defaultValue={values?.notes ?? notes}
          invalid={Boolean(errors.notes)}
          hasHint
          placeholder="e.g. Call before delivery, gate number 2"
          autoFocus={addressLocked}
        />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="ghost"
          onClick={() => {
            setDiscarded(state);
            setEditing(false);
          }}
        >
          Cancel
        </Button>
        <SubmitButton pendingLabel="Saving…">Save details</SubmitButton>
      </div>
    </form>
  );
}
