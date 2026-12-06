"use client";

import { useActionState, useState } from "react";
import { Check, Copy, Eye, EyeOff, MessageCircle, UserPlus, WandSparkles } from "lucide-react";
import { addStaffAction, type TeamActionState } from "@/app/app/team/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { NoticeBanner } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { waLink } from "@/lib/format";

type Values = { name: string; email: string; password: string };
const EMPTY: Values = { name: "", email: "", password: "" };

/** Readable temporary password, e.g. "pakka-7k3m-q9tx" (no 0/o/1/l lookalikes). */
function makeTempPassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `pakka-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export function AddStaffForm() {
  const [state, formAction] = useActionState<TeamActionState, FormData>(addStaffAction, {});
  // Controlled so nothing typed is lost when the server sends back an error.
  const [values, setValues] = useState<Values>(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  // The success result the owner closed with "Add another"; the next add shows a fresh card.
  const [closed, setClosed] = useState<TeamActionState | null>(null);
  const fieldErrors = state.fieldErrors ?? {};

  if (state.ok && state.added && state !== closed) {
    return (
      <StaffCredentials
        name={state.added.name}
        email={state.added.email}
        password={values.password}
        onAddAnother={() => {
          setClosed(state);
          setValues(EMPTY);
          setShowPassword(false);
        }}
      />
    );
  }

  const bind = (key: keyof Values) => ({
    id: `staff-${key}`,
    name: key,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [key]: e.target.value })),
    invalid: Boolean(fieldErrors[key]),
  });

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.error ? <NoticeBanner tone="error" message={state.error} /> : null}

      <Field id="staff-name" label="Name" error={fieldErrors.name}>
        <Input {...bind("name")} autoComplete="off" required placeholder="Ayesha Khan" />
      </Field>

      <Field
        id="staff-email"
        label="Email"
        error={fieldErrors.email}
        hint="They log in with this email."
      >
        <Input
          {...bind("email")}
          type="email"
          inputMode="email"
          autoComplete="off"
          required
          hasHint
          placeholder="ayesha@yourshop.pk"
        />
      </Field>

      <Field
        id="staff-password"
        label="Temporary password"
        error={fieldErrors.password}
        hint="At least 8 characters. Share it with them privately."
        aside={
          <button
            type="button"
            onClick={() => {
              setValues((v) => ({ ...v, password: makeTempPassword() }));
              setShowPassword(true);
            }}
            className="inline-flex items-center gap-1 rounded-full text-[12.5px] font-medium text-accent underline-offset-4 hover:underline"
          >
            <WandSparkles aria-hidden className="size-3.5" />
            Generate
          </button>
        }
      >
        <div className="relative">
          <Input
            {...bind("password")}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            hasHint
            className="pr-12 font-mono"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
          >
            {showPassword ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          </button>
        </div>
      </Field>

      <SubmitButton className="mt-1 w-full" pendingLabel="Adding…">
        <UserPlus aria-hidden /> Add staff member
      </SubmitButton>
    </form>
  );
}

function loginMessage(name: string, email: string, password: string): string {
  const first = name.trim().split(/\s+/)[0] || name;
  return [
    `Assalam o alaikum ${first}! Aap ka Pakka login tayyar hai.`,
    `Login: ${window.location.origin}/login`,
    `Email: ${email}`,
    `Temporary password: ${password}`,
  ].join("\n");
}

/** One-time credentials card shown right after a staff login is created. */
function StaffCredentials({
  name,
  email,
  password,
  onAddAnother,
}: {
  name: string;
  email: string;
  password: string;
  onAddAnother: () => void;
}) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(loginMessage(name, email, password));
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="status" className="rounded-[var(--radius-card)] border border-accent/25 bg-accent-soft px-4 py-3 text-accent-soft-ink">
        <p className="text-[14px] font-semibold">{name} added as staff.</p>
        <p className="mt-0.5 text-[13px]">
          Share these login details now. The password is shown only once and isn&rsquo;t stored anywhere you can see it again.
        </p>
      </div>

      <dl className="grid gap-3 rounded-[var(--radius-card)] border border-line bg-sunken px-4 py-3">
        <div>
          <dt className="text-[12px] font-medium text-muted">Email</dt>
          <dd className="mt-0.5 break-all font-mono text-[13.5px] text-ink">{email}</dd>
        </div>
        <div>
          <dt className="text-[12px] font-medium text-muted">Temporary password</dt>
          <dd className="mt-0.5 break-all font-mono text-[13.5px] text-ink">{password}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
          onClick={() => window.open(waLink(null, loginMessage(name, email, password)), "_blank", "noopener,noreferrer")}
        >
          <MessageCircle aria-hidden /> Share on WhatsApp
        </Button>
        <Button variant="secondary" onClick={copyDetails}>
          {copy === "copied" ? <Check aria-hidden className="text-accent" /> : <Copy aria-hidden />}
          {copy === "copied" ? "Copied" : "Copy details"}
        </Button>
        <Button variant="ghost" onClick={onAddAnother}>
          <UserPlus aria-hidden /> Add another
        </Button>
      </div>
      <p aria-live="polite" className={copy === "failed" ? "text-[12.5px] text-danger" : "sr-only"}>
        {copy === "failed" ? "Couldn't copy automatically. Select the email and password above and copy them." : copy === "copied" ? "Login details copied." : ""}
      </p>
    </div>
  );
}
