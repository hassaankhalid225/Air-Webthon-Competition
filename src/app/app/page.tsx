import type { Metadata } from "next";
import { Suspense } from "react";
import { ClipboardPaste } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Notice } from "@/components/ui/notice";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { RefreshOnFocus } from "@/components/orders/refresh-on-focus";
import { requireUser, type CurrentUser } from "@/lib/auth/session";
import { getDailyOrderCounts } from "@/lib/dashboard-extra";
import { getDashboardStats } from "@/lib/orders";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Dashboard" };

const todayFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "numeric", hourCycle: "h23" });

function greetingFor(date: Date): { eyebrow: string; hello: string } {
  const hour = Number(hourFmt.format(date));
  const part = hour < 12 ? "Subah bakhair" : hour < 17 ? "Salaam" : "Shaam bakhair";
  return { eyebrow: todayFmt.format(date), hello: part };
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const { eyebrow, hello } = greetingFor(new Date());

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 lg:gap-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-2 text-[clamp(26px,3.2vw,36px)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
            {hello}, {firstName(user.name)}.
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Here&rsquo;s how <span className="font-medium text-ink-2">{user.shop.name}</span> is doing
            {user.shop.city ? ` in ${user.shop.city}` : ""}.
          </p>
        </div>
        <LinkButton href="/app/capture" size="lg" className="w-full sm:w-auto">
          <ClipboardPaste aria-hidden />
          Paste a chat
        </LinkButton>
      </header>

      <Notice />
      <RefreshOnFocus />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardBody user={user} />
      </Suspense>
    </div>
  );
}

async function DashboardBody({ user }: { user: CurrentUser }) {
  const [stats, daily] = await Promise.all([
    getDashboardStats(user.shop.id),
    getDailyOrderCounts(user.shop.id, 14),
  ]);
  return (
    <DashboardView
      stats={stats}
      daily={daily}
      showRevenue={can(user, "revenue.view")}
      shopName={user.shop.name}
    />
  );
}
