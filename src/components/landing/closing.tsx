import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "./container";

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-night text-night-ink">
      <Container className="grid gap-10 py-20 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end lg:py-28">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-night-muted">Kal se</p>
          <h2
            id="cta-title"
            className="mt-4 text-[clamp(40px,5.4vw,88px)] font-semibold leading-[0.98] tracking-[-0.045em]"
          >
            Register band.
            <br />
            <span className="text-night-accent">Orders pakka.</span>
          </h2>
        </div>
        <div className="lg:justify-self-end">
          <p className="max-w-[28rem] text-[17px] leading-relaxed text-night-muted">
            Paste tomorrow&rsquo;s first order into Pakka instead of the notebook. Setting up your shop takes less than a
            minute.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/signup"
              className={buttonClasses({
                size: "lg",
                className: "bg-night-ink text-night hover:bg-white",
              })}
            >
              Create your shop <ArrowRight aria-hidden />
            </Link>
            <Link
              href="/login"
              className={buttonClasses({
                variant: "ghost",
                size: "lg",
                className: "text-night-ink hover:bg-night-2 hover:text-night-ink",
              })}
            >
              Try the demo shop
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-night-2 bg-night text-night-muted">
      <Container className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="size-6" />
          <p className="text-[14px]">
            <span className="font-semibold text-night-ink">Pakka</span> — COD orders that actually arrive.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <a href="#how" className="hover:text-night-ink">How it works</a>
          <a href="#features" className="hover:text-night-ink">Features</a>
          <a href="#pricing" className="hover:text-night-ink">Pricing</a>
          <Link href="/login" className="hover:text-night-ink">Log in</Link>
          <Link href="/signup" className="hover:text-night-ink">Start free</Link>
        </nav>
      </Container>
      <Container className="flex flex-col gap-3 border-t border-night-2 py-6 text-[13px] md:flex-row md:items-baseline md:justify-between">
        <p>
          Made by{" "}
          <span className="text-night-ink">Hassaan Khalid, Usman Shoukat, Yumna Aziz &amp; Hamna</span>
          <span className="text-night-muted"> · University of Sargodha</span>
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.12em]">Built for Air Webathon &rsquo;26</p>
      </Container>
    </footer>
  );
}
