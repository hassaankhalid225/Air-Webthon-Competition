import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Container } from "./container";

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <Container className="flex h-16 items-center gap-6">
        <Link href="/" aria-label="Pakka home" className="rounded-md">
          <Wordmark />
        </Link>
        <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
          {[
            ["#how", "How it works"],
            ["#features", "Features"],
            ["#pricing", "Pricing"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-3 py-1.5 text-[14px] text-muted transition-colors hover:bg-sunken hover:text-ink"
            >
              {label}
            </a>
          ))}
          <Link
            href="/login"
            className="ml-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] text-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            <span aria-hidden className="size-1.5 rounded-full bg-ok" />
            Demo
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <LinkButton href="/login" variant="ghost" size="sm" className="h-9 px-3.5 text-[14px]">
            Log in
          </LinkButton>
          <LinkButton href="/signup" size="sm" className="h-9 px-4 text-[14px]">
            Start free
          </LinkButton>
        </div>
      </Container>
    </header>
  );
}
