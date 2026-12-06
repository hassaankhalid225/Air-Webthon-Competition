"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <main className="flex min-h-[70dvh] items-center px-5 py-16 sm:px-8">
      <div className="mx-auto w-full max-w-[560px]">
        <Eyebrow tone="accent">Something went wrong</Eyebrow>
        <h1 className="mt-4 text-[clamp(32px,4.4vw,52px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          Thora sa masla ho gaya.
        </h1>
        <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-muted">
          We couldn&rsquo;t load this page. Your orders are safe — this is usually a dropped connection. Try again,
          and if it keeps happening, go back to the dashboard.
        </p>
        {digest ? (
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-faint">Ref {digest}</p>
        ) : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" onClick={() => retry()}>
            <RotateCcw aria-hidden /> Try again
          </Button>
          <LinkButton href="/app" variant="secondary" size="lg">
            Go to dashboard
          </LinkButton>
        </div>
      </div>
    </main>
  );
}
