import {
  ArrowDownRight,
  ArrowUpRight,
  CircleCheck,
  ClipboardPaste,
  Inbox,
  PackageCheck,
  Undo2,
  Wallet,
} from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/empty-state";
import type { DailyOrderCount } from "@/lib/dashboard-extra";
import { formatNumber, formatPKR } from "@/lib/format";
import type { DashboardStats } from "@/lib/orders";
import { ORDER_STATUSES } from "@/lib/status";
import { ActivityFeed } from "./activity-feed";
import { FirstRun } from "./first-run";
import { KpiCard, Meter } from "./kpi-card";
import { NeedsActionList } from "./needs-action-list";
import { OrdersSparkline } from "./orders-sparkline";
import { PipelineBar } from "./pipeline-bar";
import { RsSavedCard } from "./rs-saved-card";

/** Typical refused-COD share for social sellers (SPEC: 20–30%). */
const TYPICAL_RTO = { from: 20, to: 30 } as const;

/** Everything below the dashboard header, rendered from already-loaded data. */
export function DashboardView({
  stats,
  daily,
  showRevenue,
  shopName,
}: {
  stats: DashboardStats;
  daily: DailyOrderCount[];
  showRevenue: boolean;
  shopName: string;
}) {
  const totalOrders = ORDER_STATUSES.reduce((sum, s) => sum + stats.pipeline[s], 0);

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <RsSavedCard rsSaved={stats.rsSaved} blockedRiskyOrders={stats.blockedRiskyOrders} />
        <KpiGrid stats={stats} daily={daily} showRevenue={showRevenue} />
      </div>

      {totalOrders === 0 ? (
        <FirstRun />
      ) : (
        <>
          <Card>
            <CardHeader
              title="Order pipeline"
              description="Every order by status. Tap a status to see those orders."
              action={
                <LinkButton href="/app/orders" variant="ghost" size="sm">
                  All orders
                </LinkButton>
              }
            />
            <PipelineBar pipeline={stats.pipeline} />
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-6">
            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    Needs action
                    {stats.needsAction.length > 0 ? (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-danger-soft px-1.5 text-[11px] font-semibold text-danger tabular">
                        {stats.needsAction.length}
                      </span>
                    ) : null}
                  </span>
                }
                description="Unconfirmed for over 24 hours, or high risk before shipping."
              />
              {stats.needsAction.length > 0 ? (
                <NeedsActionList items={stats.needsAction} shopName={shopName} />
              ) : (
                <EmptyState
                  compact
                  icon={CircleCheck}
                  title="Sab pakka hai — nothing waiting"
                  description="No stale or risky orders right now. New chats will show up here if a customer goes quiet."
                  action={
                    <LinkButton href="/app/capture" variant="secondary" size="sm">
                      <ClipboardPaste aria-hidden /> Paste a chat
                    </LinkButton>
                  }
                />
              )}
            </Card>

            <Card>
              <CardHeader title="Recent activity" description="What you, your team and customers did last." />
              {stats.recentActivity.length > 0 ? (
                <ActivityFeed items={stats.recentActivity} />
              ) : (
                <EmptyState
                  compact
                  icon={Inbox}
                  title="No activity yet"
                  description="Saving an order, sending a pakka link or a customer confirming will appear here."
                  action={
                    <LinkButton href="/app/orders" variant="secondary" size="sm">
                      Open orders
                    </LinkButton>
                  }
                />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function WeekDelta({ thisWeek, lastWeek }: { thisWeek: number; lastWeek: number }) {
  if (lastWeek === 0) {
    return <span>{thisWeek > 0 ? "None in the week before" : "No orders in the last 2 weeks"}</span>;
  }
  const diff = thisWeek - lastWeek;
  const pct = Math.round((Math.abs(diff) / lastWeek) * 100);
  if (diff === 0) return <span>Same as last week ({formatNumber(lastWeek)})</span>;
  const up = diff > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={cn("inline-flex items-center gap-0.5 font-medium", up ? "text-ok" : "text-danger")}>
        <Icon aria-hidden className="size-3.5" />
        {up ? "+" : "−"}
        {pct}%
      </span>
      <span>vs {formatNumber(lastWeek)} last week</span>
    </span>
  );
}

function rtoTone(rate: number): "ok" | "warn" | "danger" {
  if (rate < TYPICAL_RTO.from) return "ok";
  if (rate <= TYPICAL_RTO.to) return "warn";
  return "danger";
}

function KpiGrid({
  stats,
  daily,
  showRevenue,
}: {
  stats: DashboardStats;
  daily: DailyOrderCount[];
  showRevenue: boolean;
}) {
  const hasWeek = stats.ordersThisWeek > 0;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      <KpiCard
        label="Orders this week"
        icon={PackageCheck}
        value={formatNumber(stats.ordersThisWeek)}
        caption={<WeekDelta thisWeek={stats.ordersThisWeek} lastWeek={stats.ordersLastWeek} />}
        visual={<OrdersSparkline days={daily} />}
        className={showRevenue ? undefined : "col-span-2"}
      />
      <KpiCard
        label="Confirmed"
        icon={CircleCheck}
        value={hasWeek ? `${stats.confirmedPct}%` : "—"}
        caption={hasWeek ? "of this week’s orders are pakka" : "No orders this week yet"}
        visual={<Meter value={hasWeek ? stats.confirmedPct : 0} label="Share of this week’s orders confirmed" />}
      />
      <KpiCard
        label="RTO rate · 30d"
        icon={Undo2}
        value={
          stats.rtoRate === null ? (
            <span className="text-[18px] font-medium tracking-[-0.01em] text-muted">No deliveries yet</span>
          ) : (
            `${stats.rtoRate}%`
          )
        }
        caption={
          stats.rtoRate === null
            ? "Shows once orders are delivered or returned"
            : "Returned out of delivered + returned"
        }
        visual={
          stats.rtoRate === null ? undefined : (
            <Meter
              value={stats.rtoRate}
              tone={rtoTone(stats.rtoRate)}
              label="Returned share of settled orders, last 30 days"
              band={{ ...TYPICAL_RTO, label: "Shaded: typical COD 20–30%" }}
            />
          )
        }
      />
      {showRevenue ? (
        <KpiCard
          label="Cash collected · 30d"
          icon={Wallet}
          value={formatPKR(stats.cashCollected)}
          caption="From delivered COD orders"
        />
      ) : null}
    </div>
  );
}
