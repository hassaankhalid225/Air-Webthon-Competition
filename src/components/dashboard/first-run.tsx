import { ArrowRight, ClipboardPaste, Send, ShieldCheck } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";

const STEPS = [
  {
    icon: ClipboardPaste,
    title: "Paste the customer’s chat",
    body: "Copy the WhatsApp or DM thread as it is. Pakka pulls out name, phone, address and items.",
  },
  {
    icon: Send,
    title: "Send the pakka link",
    body: "The customer confirms the order, or fixes their address, from one link. No app needed.",
  },
  {
    icon: ShieldCheck,
    title: "Ship only what’s pakka",
    body: "Risky orders are flagged before they leave your shop, so fewer parcels come back.",
  },
] as const;

/** Shown instead of the pipeline and lists while the shop has no orders at all. */
export function FirstRun() {
  return (
    <section
      aria-labelledby="first-run-title"
      className="rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface p-5 sm:p-8"
    >
      <Eyebrow tone="accent">Shuru karein</Eyebrow>
      <h2 id="first-run-title" className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-ink">
        Your first order is one paste away.
      </h2>
      <p className="mt-1.5 max-w-[56ch] text-[14px] text-muted">
        Once orders come in, this page shows what needs action today and where every order stands.
      </p>
      <ol className="mt-6 grid gap-4 sm:grid-cols-3">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex gap-3 sm:flex-col">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-soft-ink">
                <Icon aria-hidden className="size-4" />
              </span>
              <div>
                <p className="text-[14px] font-medium text-ink">
                  <span className="mr-1.5 font-mono text-[12px] text-faint">{i + 1}.</span>
                  {step.title}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <LinkButton href="/app/capture" size="lg" className="mt-7 w-full sm:w-auto">
        <ClipboardPaste aria-hidden /> Paste your first chat <ArrowRight aria-hidden />
      </LinkButton>
    </section>
  );
}
