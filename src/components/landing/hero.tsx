import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Container } from "./container";
import { HeroVisual } from "./hero-visual";

function Swoosh() {
  return (
    <svg className="swoosh" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden>
      <path
        d="M3 13.5C38 6.5 88 3.8 131 5.6c23 1 44 3.6 63 8.4"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden className="paper-grain pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <Container className="relative grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10 lg:pb-28 lg:pt-20 xl:gap-16">
        <div>
          <div className="fade-up" style={{ "--d": "0ms" } as React.CSSProperties}>
            <Eyebrow tone="accent" className="inline-flex items-center gap-2">
              <span aria-hidden className="size-1.5 rounded-full bg-accent" />
              For Cash-on-Delivery sellers in Pakistan
            </Eyebrow>
          </div>

          <h1
            id="hero-title"
            aria-label="Every COD order, pakka before it ships."
            className="mt-6 text-[clamp(40px,5.6vw,92px)] font-semibold leading-[0.98] tracking-[-0.045em] text-ink"
          >
            <span aria-hidden className="reveal-line">
              <span style={{ "--i": 0 } as React.CSSProperties}>Every COD order,</span>
            </span>
            <span aria-hidden className="reveal-line has-swoosh">
              <span style={{ "--i": 1 } as React.CSSProperties}>
                <span className="relative inline-block text-accent">
                  pakka
                  <Swoosh />
                </span>{" "}
                before
              </span>
            </span>
            <span aria-hidden className="reveal-line">
              <span style={{ "--i": 2 } as React.CSSProperties}>it ships.</span>
            </span>
          </h1>

          <p
            className="fade-up mt-8 max-w-[34rem] text-[clamp(16px,1.25vw,19px)] leading-relaxed text-ink-2"
            style={{ "--d": "450ms" } as React.CSSProperties}
          >
            Paste a WhatsApp or Instagram chat. Pakka turns it into a clean order, sends your customer a one-tap
            confirm link, and flags numbers that refused parcels before. Less copy-paste, fewer parcels coming back.
          </p>

          <div
            className="fade-up mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
            style={{ "--d": "600ms" } as React.CSSProperties}
          >
            <LinkButton href="/signup" size="lg" className="w-full sm:w-auto">
              Start free <ArrowRight aria-hidden />
            </LinkButton>
            <LinkButton href="#how" variant="secondary" size="lg" className="w-full sm:w-auto">
              See how it works
            </LinkButton>
          </div>
          <div
            className="fade-up mt-6 flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5"
            style={{ "--d": "750ms" } as React.CSSProperties}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              50 orders a month free · No card · Roman Urdu + English
            </p>
            <Link
              href="/login"
              className="group inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong py-1.5 pl-2.5 pr-3 text-[13px] text-ink-2 transition-colors hover:border-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span aria-hidden className="relative flex size-2">
                <span className="live-ping absolute inset-0 rounded-full bg-ok" />
                <span className="relative size-2 rounded-full bg-ok" />
              </span>
              Try the demo shop
              <ArrowUpRight
                aria-hidden
                className="size-3.5 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
              />
            </Link>
          </div>
        </div>

        <div className="fade-up relative lg:pl-4" style={{ "--d": "300ms" } as React.CSSProperties}>
          <HeroVisual />
        </div>
      </Container>
    </section>
  );
}
