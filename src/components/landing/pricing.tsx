import { Check } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/components/ui/cn";
import { Container } from "./container";

const plans = [
  {
    name: "Free",
    price: "Rs 0",
    period: "forever",
    blurb: "Try it on this week’s orders.",
    items: ["50 orders a month", "Chat-to-order capture", "Customer confirm links", "Risk score on every order", "Owner account"],
    cta: "Start free",
    featured: false,
  },
  {
    name: "Pro",
    price: "Rs 999",
    period: "per month",
    blurb: "For sellers doing 10–50 orders a week.",
    items: ["Unlimited orders", "Everything in Free", "Up to 3 staff", "Customer trust history", "“Rs saved” report"],
    cta: "Start with Pro",
    featured: true,
  },
  {
    name: "Business",
    price: "Rs 2,499",
    period: "per month",
    blurb: "For teams packing 200+ parcels a week.",
    items: ["Everything in Pro", "Unlimited staff", "Multiple shop numbers", "Priority WhatsApp support"],
    cta: "Talk to us",
    featured: false,
  },
];

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20 border-t border-line bg-surface py-20 lg:py-28">
      <Container>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <Eyebrow>Pricing</Eyebrow>
            <h2
              id="pricing-title"
              className="mt-4 max-w-[18ch] text-[clamp(32px,3.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.035em]"
            >
              Pays for itself with one parcel that never came back.
            </h2>
          </div>
          <p className="max-w-[32rem] text-[16px] leading-relaxed text-muted lg:justify-self-end">
            One avoided fake order a week saves about Rs 350 in courier fees. Three of those a month (Rs 1,050) already cover Pro.
          </p>
        </div>

        <ul className="mt-14 grid gap-4 md:grid-cols-3 lg:gap-6">
          {plans.map((plan) => (
            <li
              key={plan.name}
              className={cn(
                "relative flex flex-col rounded-[var(--radius-card)] border p-6 sm:p-7",
                plan.featured ? "border-accent bg-paper shadow-2 ring-1 ring-accent" : "border-line bg-paper",
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold text-ink">{plan.name}</h3>
                {plan.featured ? (
                  <span className="rounded-full bg-accent px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-accent-ink">
                    Most sellers
                  </span>
                ) : null}
              </div>
              <p className="mt-5 flex items-baseline gap-2">
                <span className="text-[40px] font-semibold leading-none tracking-[-0.035em] tabular text-ink">{plan.price}</span>
                <span className="text-[14px] text-muted">{plan.period}</span>
              </p>
              <p className="mt-3 text-[14.5px] text-muted">{plan.blurb}</p>
              <ul className="mt-6 flex flex-col gap-2.5 border-t border-line pt-6">
                {plan.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[14.5px] text-ink-2">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2.5} />
                    {item}
                  </li>
                ))}
              </ul>
              <LinkButton
                href="/signup"
                variant={plan.featured ? "primary" : "secondary"}
                className="mt-8 w-full"
              >
                {plan.cta}
              </LinkButton>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[13px] text-muted">Prices in PKR. Every plan starts on Free — upgrade when you outgrow 50 orders.</p>
      </Container>
    </section>
  );
}
