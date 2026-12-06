import type { DailyOrderCount } from "@/lib/dashboard-extra";

const BAR_W = 7;
const GAP = 3;
const HEIGHT = 34;

const dayLabelFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

function dayLabel(key: string): string {
  // Keys are already Pakistan calendar days; read them back as plain dates.
  return dayLabelFmt.format(new Date(`${key}T12:00:00Z`));
}

/**
 * Pure SVG bar sparkline: the older half (last week) is muted, the recent half
 * (this week) is in the accent colour, so the week-on-week change reads at a glance.
 */
export function OrdersSparkline({ days }: { days: DailyOrderCount[] }) {
  if (days.length === 0) return null;
  const max = Math.max(1, ...days.map((d) => d.count));
  const split = Math.floor(days.length / 2);
  const width = days.length * (BAR_W + GAP) - GAP;
  const thisWeek = days.slice(split).reduce((s, d) => s + d.count, 0);
  const lastWeek = days.slice(0, split).reduce((s, d) => s + d.count, 0);

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Orders per day for the last ${days.length} days: ${lastWeek} in the first week, ${thisWeek} in the last 7 days.`}
        className="block h-9 w-full"
      >
        {days.map((d, i) => {
          const h = d.count === 0 ? 1.5 : Math.max(3, (d.count / max) * HEIGHT);
          return (
            <rect
              key={d.day}
              x={i * (BAR_W + GAP)}
              y={HEIGHT - h}
              width={BAR_W}
              height={h}
              rx={1.5}
              className={i >= split ? "fill-accent" : "fill-line-strong"}
            >
              <title>{`${dayLabel(d.day)}: ${d.count} order${d.count === 1 ? "" : "s"}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-1.5 flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
        <span>Last week</span>
        <span className="text-accent">This week</span>
      </figcaption>
    </figure>
  );
}
