import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "./cn";

const control =
  "w-full rounded-[var(--radius-field)] border border-line-strong bg-surface text-ink placeholder:text-faint " +
  "transition-[border-color,box-shadow] duration-150 " +
  "hover:border-ink/35 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20 " +
  "disabled:cursor-not-allowed disabled:bg-sunken disabled:text-muted " +
  "aria-invalid:border-danger aria-invalid:focus:ring-danger/20";

/** Id helpers so a control can point at its Field's hint and error text. */
export function errorId(id: string): string {
  return `${id}-error`;
}
export function hintId(id: string): string {
  return `${id}-hint`;
}

function describedBy(id: string | undefined, invalid?: boolean, hint?: boolean, extra?: string) {
  if (!id) return extra;
  const ids = [extra, hint ? hintId(id) : null, invalid ? errorId(id) : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

type ControlExtras = {
  /** Marks the control invalid and links it to `${id}-error`. */
  invalid?: boolean;
  /** Links the control to `${id}-hint`. */
  hasHint?: boolean;
};

export type InputProps = ComponentProps<"input"> & ControlExtras;

export function Input({
  className,
  invalid,
  hasHint,
  id,
  "aria-describedby": extraDescribedBy,
  ...props
}: InputProps) {
  return (
    <input
      id={id}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy(id, invalid, hasHint, extraDescribedBy)}
      className={cn(control, "h-11 px-3.5 text-[15px]", className)}
      {...props}
    />
  );
}

export type TextareaProps = ComponentProps<"textarea"> & ControlExtras;

export function Textarea({
  className,
  invalid,
  hasHint,
  id,
  rows = 4,
  "aria-describedby": extraDescribedBy,
  ...props
}: TextareaProps) {
  return (
    <textarea
      id={id}
      rows={rows}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy(id, invalid, hasHint, extraDescribedBy)}
      className={cn(control, "min-h-24 resize-y px-3.5 py-2.5 text-[15px] leading-relaxed", className)}
      {...props}
    />
  );
}

export type SelectProps = ComponentProps<"select"> & ControlExtras;

export function Select({
  className,
  invalid,
  hasHint,
  id,
  children,
  "aria-describedby": extraDescribedBy,
  ...props
}: SelectProps) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy(id, invalid, hasHint, extraDescribedBy)}
        className={cn(control, "h-11 appearance-none pl-3.5 pr-10 text-[15px]", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
}

export type FieldProps = {
  /** id of the control inside; the label points at it with htmlFor. */
  id: string;
  label: React.ReactNode;
  /** A single message or a Zod-style array (first item shown). */
  error?: string | string[];
  hint?: React.ReactNode;
  optional?: boolean;
  className?: string;
  /** Extra element aligned to the right of the label (e.g. a "Forgot?" link). */
  aside?: React.ReactNode;
  children: React.ReactNode;
};

export function Field({ id, label, error, hint, optional, className, aside, children }: FieldProps) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
          {label}
          {optional ? <span className="ml-1.5 font-normal text-muted">(optional)</span> : null}
        </label>
        {aside}
      </div>
      {children}
      {hint ? (
        <p id={hintId(id)} className="text-[12.5px] text-muted">
          {hint}
        </p>
      ) : null}
      {message ? (
        <p id={errorId(id)} className="text-[12.5px] font-medium text-danger" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}
