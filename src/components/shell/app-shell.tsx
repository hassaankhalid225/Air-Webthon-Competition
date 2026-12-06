import Link from "next/link";
import { LogOut } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { SidebarNav, TabBar } from "@/components/shell/app-nav";
import { RoleChip, UserPanel, type ShellUser } from "@/components/shell/user-panel";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/** Full-width app frame: sidebar on desktop, top bar + bottom tabs below lg. */
export function AppShell({
  user,
  logoutAction,
  children,
}: {
  user: ShellUser;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const isOwner = user.role === "owner";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-5 pb-5 pt-6 lg:flex">
        <Link href="/app" className="mb-8 self-start rounded-md px-1" aria-label="Pakka dashboard">
          <Wordmark />
        </Link>
        <SidebarNav isOwner={isOwner} />
        <div className="mt-auto pt-6">
          <UserPanel user={user} logoutAction={logoutAction} />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Mobile / tablet top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur-md sm:px-6 lg:hidden">
          <Link href="/app" aria-label="Pakka dashboard" className="rounded-md">
            <Wordmark markClassName="size-6" />
          </Link>
          <span aria-hidden className="h-5 w-px bg-line" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight text-ink">{user.shop.name}</p>
            <p className="flex items-center gap-1.5 truncate text-[11.5px] leading-tight text-muted">
              {user.name} <RoleChip role={user.role} className="h-4 px-1.5 text-[9px]" />
            </p>
          </div>
          <ThemeToggle />
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Log out"
              title="Log out"
              className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-sunken hover:text-ink"
            >
              <LogOut aria-hidden className="size-4" />
            </button>
          </form>
        </header>

        <main id="main" className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8 2xl:px-14">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>

      <TabBar isOwner={isOwner} />
    </div>
  );
}
