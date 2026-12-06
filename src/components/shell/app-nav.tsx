"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardPaste, LayoutGrid, Package, Users, UsersRound, type LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/cn";

type NavItem = { href: string; label: string; short: string; icon: LucideIcon; ownerOnly?: boolean };

const ITEMS: NavItem[] = [
  { href: "/app", label: "Dashboard", short: "Home", icon: LayoutGrid },
  { href: "/app/orders", label: "Orders", short: "Orders", icon: Package },
  { href: "/app/customers", label: "Customers", short: "Customers", icon: Users },
  { href: "/app/team", label: "Team", short: "Team", icon: UsersRound, ownerOnly: true },
];

const CAPTURE = { href: "/app/capture", label: "Paste a chat", short: "Paste" };

function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop sidebar navigation. */
export function SidebarNav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  const captureActive = isActive(pathname, CAPTURE.href);
  return (
    <nav aria-label="Main" className="flex flex-col gap-6">
      <Link
        href={CAPTURE.href}
        aria-current={captureActive ? "page" : undefined}
        className={cn(
          "group flex h-11 items-center gap-2.5 rounded-full px-4 text-sm font-medium transition-colors",
          "bg-accent text-accent-ink shadow-1 hover:bg-accent-hover",
          captureActive && "ring-2 ring-accent/30 ring-offset-2 ring-offset-surface",
        )}
      >
        <ClipboardPaste aria-hidden className="size-4" />
        {CAPTURE.label}
      </Link>

      <ul className="flex flex-col gap-0.5">
        {ITEMS.filter((item) => isOwner || !item.ownerOnly).map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14px] transition-colors",
                  active
                    ? "bg-sunken font-medium text-ink"
                    : "text-muted hover:bg-sunken/70 hover:text-ink",
                )}
              >
                {active ? (
                  <span aria-hidden className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-accent" />
                ) : null}
                <Icon aria-hidden className={cn("size-[18px]", active ? "text-accent" : "")} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Tab({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <li className="flex-1">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
          active ? "text-accent" : "text-muted hover:text-ink",
        )}
      >
        <Icon aria-hidden className="size-5" strokeWidth={active ? 2.25 : 1.75} />
        {item.short}
      </Link>
    </li>
  );
}

/** Mobile bottom tab bar with a raised capture button in the middle. */
export function TabBar({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  const items = ITEMS.filter((item) => isOwner || !item.ownerOnly);
  const left = items.slice(0, 2);
  const right = items.slice(2);
  const captureActive = isActive(pathname, CAPTURE.href);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-end px-2">
        {left.map((item) => (
          <Tab key={item.href} item={item} pathname={pathname} />
        ))}
        <li className="flex flex-1 justify-center">
          <Link
            href={CAPTURE.href}
            aria-current={captureActive ? "page" : undefined}
            aria-label={CAPTURE.label}
            className="-mt-5 mb-1.5 flex flex-col items-center gap-1 text-[11px] font-medium text-ink"
          >
            <span
              className={cn(
                "grid size-13 place-items-center rounded-full bg-accent text-accent-ink shadow-2 ring-4 ring-paper transition-transform active:scale-95",
                captureActive && "ring-accent-soft",
              )}
            >
              <ClipboardPaste aria-hidden className="size-[22px]" />
            </span>
            {CAPTURE.short}
          </Link>
        </li>
        {right.map((item) => (
          <Tab key={item.href} item={item} pathname={pathname} />
        ))}
      </ul>
    </nav>
  );
}
