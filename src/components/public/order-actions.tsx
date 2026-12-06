"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  cancelOrderAction,
  confirmOrderAction,
  updateAddressAction,
  type PublicActionState,
} from "@/app/c/[token]/actions";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { NoticeBanner } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/components/ui/cn";

export type OrderActionsProps = {
  token: string;
  code: string;
  shopName: string;
  totalLabel: string;
  city: string;
  address: string;
};

/** Confirm / fix address / cancel controls for an order the customer can still act on. */
export function OrderActions({ token, code, shopName, totalLabel, city, address }: OrderActionsProps) {
  const [confirmState, confirmAction] = useActionState<PublicActionState, FormData>(confirmOrderAction, null);
  const [addressState, addressAction] = useActionState<PublicActionState, FormData>(updateAddressAction, null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const editToggleRef = useRef<HTMLButtonElement>(null);
  const confirmFormRef = useRef<HTMLFormElement>(null);
  // Sticky phone bar shows only while the main confirm button is off-screen.
  const [mainConfirmVisible, setMainConfirmVisible] = useState(true);

  useEffect(() => {
    const el = confirmFormRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setMainConfirmVisible(entry?.isIntersecting ?? true));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const formId = useId();
  const cityId = `${formId}-city`;
  const addressId = `${formId}-address`;
  const headingId = `${formId}-heading`;

  async function cancel(formData: FormData) {
    setCancelError(null);
    const result = await cancelOrderAction(null, formData);
    if (result && !result.ok) setCancelError(result.error ?? "Couldn't cancel the order. Please try again.");
  }

  function closeEditor() {
    setEditing(false);
    editToggleRef.current?.focus();
  }

  const showEditor = editing;
  const fe = addressState?.fieldErrors;
  const formError = confirmState?.error ?? cancelError;

  return (
    <>
    <section aria-labelledby={headingId} className="rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-2 sm:p-6">
      <h2 id={headingId} className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink">
        Kya ye order pakka hai?
      </h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
        Is everything above correct? {shopName} packs and ships {code} only after you confirm. You pay{" "}
        <span className="font-medium text-ink-2">{totalLabel}</span> in cash when it arrives.
      </p>

      {formError ? <NoticeBanner tone="error" message={formError} className="mt-4" /> : null}

      <form ref={confirmFormRef} action={confirmAction} className="mt-5">
        <input type="hidden" name="token" value={token} />
        <SubmitButton size="lg" className="h-14! w-full text-[16px]!" pendingLabel="Pakka kar rahe hain…">
          Haan, order pakka hai
        </SubmitButton>
        <p className="mt-2 text-center text-[12.5px] text-muted">Yes, confirm my order</p>
      </form>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          ref={editToggleRef}
          type="button"
          onClick={() => (showEditor ? closeEditor() : setEditing(true))}
          aria-expanded={showEditor}
          aria-controls={`${formId}-panel`}
          className={buttonClasses({
            variant: "secondary",
            className: cn("h-11! w-full px-3! text-[13.5px]!", showEditor && "border-ink/40! bg-sunken!"),
          })}
        >
          Address theek karein
        </button>
        <ConfirmDialog
          action={cancel}
          fields={{ token }}
          title="Order cancel karein?"
          description={
            <>
              {shopName} will not pack or send <span className="font-mono font-medium text-ink-2">{code}</span>. Agar
              baad mein chahiye ho, just message the shop again.
            </>
          }
          confirmLabel="Haan, cancel karein"
          pendingLabel="Cancelling…"
          cancelLabel="Nahi, rehne dein"
          triggerLabel="Cancel order"
          triggerVariant="secondary"
          triggerClassName="h-11! w-full px-3! text-[13.5px]! text-danger! hover:border-danger/40! hover:bg-danger-soft!"
        />
      </div>

      <div id={`${formId}-panel`} hidden={!showEditor}>
        {showEditor ? (
          <form action={addressAction} noValidate className="mt-5 flex flex-col gap-4 border-t border-line pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">Sahi address likhein</h3>
                <p className="mt-0.5 text-[13px] text-muted">House / flat no., street or gali, area — the rider uses this.</p>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close address form"
                className="-mr-1.5 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <input type="hidden" name="token" value={token} />
            <Field id={cityId} label="City · Shehar" error={fe?.city}>
              <Input
                id={cityId}
                name="city"
                autoComplete="address-level2"
                defaultValue={addressState?.values?.city ?? city}
                autoFocus
                invalid={Boolean(fe?.city)}
                required
                maxLength={60}
              />
            </Field>
            <Field
              id={addressId}
              label="Full address · Poora pata"
              error={fe?.address}
              hint="e.g. House 14, Street 7, Block C, Gulshan-e-Iqbal"
            >
              <Textarea
                id={addressId}
                name="address"
                rows={3}
                autoComplete="street-address"
                defaultValue={addressState?.values?.address ?? address}
                invalid={Boolean(fe?.address)}
                hasHint
                required
                maxLength={300}
              />
            </Field>
            {addressState?.error && !fe ? <NoticeBanner tone="error" message={addressState.error} /> : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeEditor} className={buttonClasses({ variant: "ghost" })}>
                Rehne dein
              </button>
              <SubmitButton pendingLabel="Saving…">Save address</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    </section>

    {/* Phones: keep the one important tap within reach while the receipt is being read. */}
    <div
      hidden={mainConfirmVisible || editing}
      className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-paper/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden"
    >
      <form action={confirmAction} className="flex items-center gap-3">
        <input type="hidden" name="token" value={token} />
        <div className="min-w-0">
          <p className="text-[11.5px] text-muted">Total, cash on delivery</p>
          <p className="text-[16px] font-semibold tabular text-ink">{totalLabel}</p>
        </div>
        <SubmitButton size="lg" className="ml-auto" pendingLabel="Pakka…">
          Haan, pakka
        </SubmitButton>
      </form>
    </div>
    </>
  );
}
