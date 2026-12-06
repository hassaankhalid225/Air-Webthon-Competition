import { AudienceStrip } from "@/components/landing/audience-strip";
import { ClosingCta, SiteFooter } from "@/components/landing/closing";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Pricing } from "@/components/landing/pricing";
import { Problem } from "@/components/landing/problem";
import { SiteNav } from "@/components/landing/site-nav";

export default function LandingPage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <AudienceStrip />
        <Problem />
        <HowItWorks />
        <Features />
        <Pricing />
        <ClosingCta />
      </main>
      <SiteFooter />
    </>
  );
}
