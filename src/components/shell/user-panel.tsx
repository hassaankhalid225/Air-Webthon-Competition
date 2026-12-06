import { LogOut, MapPin } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/components/ui/cn";

export type ShellUser = {
  name: string;
  email: string;
  role: "owner" | "staff";
  shop: { name: string; city: string };
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function RoleChip({ role, className }: { role: ShellUser["role"]; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full border px-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em]",
        role === "owner" ? "border-accent/30 bg-accent-soft text-accent-soft-ink" : "border-line-strong text-muted",
        className,
      )}
    >
      {role}
    </span>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border border-line bg-sunken text-[12px] font-semibold text-ink-2",
        className,
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}

/** Bottom of the desktop sidebar: shop, signed-in user, theme and logout. */
export function UserPanel({
  user,
  logoutAction,
}: {
  user: ShellUser;
  logoutAction: () => Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[12px] border border-line bg-paper px-3.5 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Shop</p>
        <p className="mt-1 truncate text-[14px] font-semibold text-ink">{user.shop.name}</p>
        {user.shop.city ? (
          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted">
            <MapPin aria-hidden className="size-3" />
            {user.shop.city}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-3 px-1">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium text-ink">{user.name}</p>
          <RoleChip role={user.role} className="mt-0.5" />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line pt-3">
        <ThemeToggle withLabel />
        <form action={logoutAction}>
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-[13px] text-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            <LogOut aria-hidden className="size-4" />
            Log out
          </button>
        </form>
      </div>
    </div>
  );
}
