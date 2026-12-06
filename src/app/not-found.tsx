import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center px-5 sm:px-8">
        <Link href="/" aria-label="Pakka home" className="rounded-md">
          <Wordmark />
        </Link>
      </header>
      <main className="flex flex-1 items-center px-5 pb-20 sm:px-8">
        <div className="mx-auto w-full max-w-[560px]">
          <Eyebrow tone="accent">Error 404 · Parcel not found</Eyebrow>
          <h1 className="mt-4 text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.04em]">
            Yeh page pakka nahi hai.
          </h1>
          <p className="mt-4 max-w-[44ch] text-[16px] leading-relaxed text-muted">
            The link may be old, mistyped, or the order was deleted. Nothing is lost on your side — head back and
            try again.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/app" size="lg">
              Go to dashboard
            </LinkButton>
            <LinkButton href="/" variant="secondary" size="lg">
              <ArrowLeft aria-hidden /> Back to home
            </LinkButton>
          </div>
        </div>
      </main>
    </div>
  );
}
