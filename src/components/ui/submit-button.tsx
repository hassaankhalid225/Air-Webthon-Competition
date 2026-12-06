"use client";

import { useFormStatus } from "react-dom";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./button";
import { Spinner } from "./spinner";

export type SubmitButtonProps = {
  children: React.ReactNode;
  /** Label shown while the form is submitting. Defaults to children. */
  pendingLabel?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
  /** Use a server action for this button only (overrides the form action). */
  formAction?: (formData: FormData) => void | Promise<void>;
  "aria-label"?: string;
};

/**
 * Submit button that locks itself while its parent form is pending, so a double
 * tap can never create two orders.
 */
export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  size = "md",
  className,
  name,
  value,
  disabled,
  formAction,
  "aria-label": ariaLabel,
}: SubmitButtonProps) {
  const { pending, data } = useFormStatus();
  // When several submit buttons share a form, only the one that was pressed shows the spinner.
  const isThisButton = !name || !data || data.get(name) === (value ?? "");
  const showPending = pending && isThisButton;

  return (
    <button
      type="submit"
      name={name}
      value={value}
      formAction={formAction}
      disabled={disabled || pending}
      aria-disabled={disabled || pending}
      aria-busy={showPending}
      aria-label={ariaLabel}
      className={buttonClasses({ variant, size, className })}
    >
      {showPending ? <Spinner /> : null}
      {showPending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
