import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { Eyebrow } from "@/components/ui/eyebrow";

export type PublicShop = { name: string; city: string };

function monogram(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");
  return (letters || "S").toUpperCase();
}

/** The shop's header: the shop is the brand on this page, Pakka stays in the footer. */
export function ShopHeader({ shop }: { shop: PublicShop }) {
  return (
    <header className="flex items-center gap-3.5">
      <span
        aria-hidden
        className="grid size-12 shrink-0 place-items-center rounded-[var(--radius-card)] bg-ink text-[17px] font-semibold tracking-[-0.02em] text-paper"
      >
        {monogram(shop.name)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[clamp(24px,7vw,32px)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
          {shop.name}
        </p>
        <Eyebrow className="mt-1">Cash on delivery · {shop.city}</Eyebrow>
      </div>
    </header>
  );
}

export function PoweredBy() {
  return (
    <footer className="mt-12 flex flex-col items-center gap-2 text-center">
      <p className="max-w-[36ch] text-[12.5px] leading-relaxed text-muted">
        Ye link sirf aap ke order ke liye hai. Please don&rsquo;t share it.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[12px] text-muted transition-colors hover:text-ink"
      >
        Powered by <LogoMark className="size-4" /> <span className="font-semibold text-ink-2">Pakka</span>
      </Link>
    </footer>
  );
}

/** Narrow, centred, receipt-width column used by every state of the public page. */
export function PublicFrame({ shop, children }: { shop?: PublicShop; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-4 pb-8 pt-7 sm:px-6 sm:pt-14">
        {shop ? <ShopHeader shop={shop} /> : null}
        <main id="main" className="mt-7 flex flex-1 flex-col gap-4">
          {children}
        </main>
        <PoweredBy />
      </div>
    </div>
  );
}
