import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { AuthStory } from "@/components/auth/auth-story";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <AuthStory />
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link href="/" className="rounded-md lg:hidden" aria-label="Pakka home">
            <Wordmark />
          </Link>
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-full px-2 py-1 text-[13px] text-muted transition-colors hover:text-ink lg:inline-flex"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            Back to home
          </Link>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center px-5 pb-16 pt-4 sm:px-8">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
