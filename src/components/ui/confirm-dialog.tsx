"use client";

import { useId, useRef } from "react";
import { X } from "lucide-react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./button";
import { SubmitButton } from "./submit-button";
import { cn } from "./cn";

export type ConfirmDialogProps = {
  /** Server action (or any form action) that runs when the user confirms. */
  action: (formData: FormData) => unknown;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Hidden inputs posted with the form, e.g. { orderId }. */
  fields?: Record<string, string>;
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  /** Extra form controls rendered inside the dialog (e.g. a reason textarea). */
  children?: React.ReactNode;

  triggerLabel: React.ReactNode;
  triggerVariant?: ButtonVariant;
  triggerSize?: ButtonSize;
  triggerClassName?: string;
  /** Required when the trigger is icon-only. */
  triggerAriaLabel?: string;
};

/**
 * Destructive-action confirmation built on the native <dialog> element: the page
 * behind becomes inert, Esc closes it and focus returns to the trigger.
 */
export function ConfirmDialog({
  action,
  title,
  description,
  fields,
  confirmLabel = "Confirm",
  pendingLabel,
  cancelLabel = "Keep it",
  tone = "danger",
  children,
  triggerLabel,
  triggerVariant = "secondary",
  triggerSize = "md",
  triggerClassName,
  triggerAriaLabel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  function open() {
    dialogRef.current?.showModal();
    // Start on the safe choice.
    cancelRef.current?.focus();
  }

  function close() {
    dialogRef.current?.close();
  }

  async function run(formData: FormData) {
    await action(formData);
    close();
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={triggerAriaLabel}
        className={buttonClasses({ variant: triggerVariant, size: triggerSize, className: triggerClassName })}
      >
        {triggerLabel}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClick={(event) => {
          // Clicking the backdrop (the dialog element itself) dismisses.
          if (event.target === event.currentTarget) close();
        }}
        className={cn(
          "m-auto w-[min(440px,calc(100vw-2rem))] rounded-[var(--radius-card)] border border-line bg-surface p-0 text-ink shadow-3",
          "open:animate-[fade-up_220ms_var(--ease-out-soft)]",
        )}
      >
        <form action={run} className="flex flex-col gap-5 p-6">
          {fields
            ? Object.entries(fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))
            : null}

          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-[17px] font-semibold tracking-[-0.01em]">
              {title}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 -mt-1 grid size-8 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>

          {description ? (
            <div id={descId} className="-mt-2 text-[14px] leading-relaxed text-muted">
              {description}
            </div>
          ) : null}

          {children}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelRef}
              type="button"
              onClick={close}
              className={buttonClasses({ variant: "secondary" })}
            >
              {cancelLabel}
            </button>
            <SubmitButton variant={tone === "danger" ? "danger" : "primary"} pendingLabel={pendingLabel}>
              {confirmLabel}
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
