"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { signupAction } from "@/app/(auth)/actions";
import { Field, Input } from "@/components/ui/field";
import { NoticeBanner } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

type Values = { shopName: string; city: string; name: string; email: string; password: string };

export function SignupForm() {
  const [state, formAction] = useActionState(signupAction, {});
  // Controlled so nothing typed is lost when the server sends back an error.
  const [values, setValues] = useState<Values>({ shopName: "", city: "", name: "", email: "", password: "" });
  const fieldErrors = state.fieldErrors ?? {};

  const bind = (key: keyof Values) => ({
    id: key,
    name: key,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [key]: e.target.value })),
    invalid: Boolean(fieldErrors[key]),
  });

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink">Open your shop on Pakka</h1>
        <p className="mt-1.5 text-[14.5px] text-muted">Free for your first 50 orders every month. No card needed.</p>
      </div>

      <form action={formAction} className="flex flex-col gap-4" noValidate>
        {state.error ? <NoticeBanner tone="error" message={state.error} /> : null}

        <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
          <Field id="shopName" label="Shop name" error={fieldErrors.shopName}>
            <Input {...bind("shopName")} autoComplete="organization" required placeholder="Zara's Lawn Studio" />
          </Field>
          <Field id="city" label="City" error={fieldErrors.city}>
            <Input {...bind("city")} autoComplete="address-level2" required placeholder="Lahore" />
          </Field>
        </div>

        <Field id="name" label="Your name" error={fieldErrors.name}>
          <Input {...bind("name")} autoComplete="name" required placeholder="Zara Ahmed" />
        </Field>

        <Field id="email" label="Email" error={fieldErrors.email}>
          <Input
            {...bind("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="you@yourshop.pk"
          />
        </Field>

        <Field id="password" label="Password" error={fieldErrors.password} hint="At least 8 characters.">
          <Input {...bind("password")} type="password" autoComplete="new-password" required hasHint minLength={8} />
        </Field>

        <SubmitButton size="lg" className="mt-2 w-full" pendingLabel="Creating your shop…">
          Create shop <ArrowRight aria-hidden />
        </SubmitButton>
        <p className="text-center text-[12.5px] text-muted">You&rsquo;ll be the owner. Add staff later from Team.</p>
      </form>

      <p className="text-center text-[14px] text-muted">
        Already selling with Pakka?{" "}
        <Link href="/login" className="font-medium text-accent underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
