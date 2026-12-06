"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, Store, UserRound } from "lucide-react";
import { loginAction } from "@/app/(auth)/actions";
import { Field, Input } from "@/components/ui/field";
import { NoticeBanner } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

const DEMO_PASSWORD = "pakka1234";
const DEMOS = [
  { role: "Owner", email: "owner@pakka.demo", icon: Store, note: "Full access" },
  { role: "Staff", email: "staff@pakka.demo", icon: UserRound, note: "Capture + ship" },
] as const;

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink">Welcome back</h1>
        <p className="mt-1.5 text-[14.5px] text-muted">Log in to see which orders are pakka today.</p>
      </div>

      <section aria-labelledby="demo-heading" className="rounded-[var(--radius-card)] border border-dashed border-line-strong p-3">
        <p id="demo-heading" className="px-1 pb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
          Judging? Use a demo account
        </p>
        <div className="grid grid-cols-2 gap-2">
          {DEMOS.map((demo) => {
            const Icon = demo.icon;
            const selected = email === demo.email;
            return (
              <button
                key={demo.email}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setEmail(demo.email);
                  setPassword(DEMO_PASSWORD);
                }}
                className="flex items-start gap-2.5 rounded-[10px] border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-ink/30 aria-pressed:border-accent aria-pressed:bg-accent-soft"
              >
                <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-medium text-ink">{demo.role}</span>
                  <span className="block truncate text-[11.5px] text-muted">{demo.note}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <form action={formAction} className="flex flex-col gap-4" noValidate>
        {state.error ? <NoticeBanner tone="error" message={state.error} /> : null}

        <Field id="email" label="Email" error={fieldErrors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={Boolean(fieldErrors.email)}
            placeholder="you@yourshop.pk"
          />
        </Field>

        <Field id="password" label="Password" error={fieldErrors.password}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={Boolean(fieldErrors.password)}
          />
        </Field>

        <SubmitButton size="lg" className="mt-2 w-full" pendingLabel="Logging in…">
          Log in <ArrowRight aria-hidden />
        </SubmitButton>
      </form>

      <p className="text-center text-[14px] text-muted">
        New to Pakka?{" "}
        <Link href="/signup" className="font-medium text-accent underline-offset-4 hover:underline">
          Create your shop — it&rsquo;s free
        </Link>
      </p>
    </div>
  );
}
