import {
  ArrowRightLeft,
  BadgeCheck,
  CircleX,
  MapPin,
  PackagePlus,
  Send,
  type LucideIcon,
} from "lucide-react";
import type { OrderEvent, OrderEventType } from "@/db/schema";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { formatDateTime } from "@/lib/format";

const EVENT_STYLE: Record<OrderEventType, { icon: LucideIcon; tone: string; label: string }> = {
  created: { icon: PackagePlus, tone: "bg-sunken text-ink-2", label: "Order created" },
  status: { icon: ArrowRightLeft, tone: "bg-info-soft text-info", label: "Status changed" },
  customer_confirmed: { icon: BadgeCheck, tone: "bg-accent-soft text-accent-soft-ink", label: "Customer confirmed" },
  customer_cancelled: { icon: CircleX, tone: "bg-danger-soft text-danger", label: "Customer cancelled" },
  address_updated: { icon: MapPin, tone: "bg-warn-soft text-warn", label: "Details updated" },
  link_sent: { icon: Send, tone: "bg-accent-soft text-accent-soft-ink", label: "Link sent" },
};

export function OrderTimeline({ events }: { events: OrderEvent[] }) {
  return (
    <Card>
      <CardHeader title="Timeline" description="Every change, who made it and when" />
      {events.length ? (
        <ol className="relative flex flex-col">
          {events.map((ev, i) => {
            const style = EVENT_STYLE[ev.type] ?? EVENT_STYLE.status;
            const Icon = style.icon;
            const showActor = !ev.message.toLowerCase().includes(ev.actor.toLowerCase());
            const last = i === events.length - 1;
            return (
              <li key={ev.id} className="relative flex gap-3 pb-5 last:pb-0">
                {!last ? <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-line" /> : null}
                <span className={cn("relative grid size-8 shrink-0 place-items-center rounded-full", style.tone)}>
                  <Icon aria-hidden className="size-4" />
                  <span className="sr-only">{style.label}</span>
                </span>
                <div className="min-w-0 pt-1">
                  <p className="text-[14px] leading-snug text-ink">{ev.message}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {showActor ? (
                      <>
                        <span className="capitalize">{ev.actor}</span>
                        <span aria-hidden> · </span>
                      </>
                    ) : null}
                    <time dateTime={ev.createdAt.toISOString()}>{formatDateTime(ev.createdAt)}</time>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-[13.5px] text-muted">No activity recorded yet.</p>
      )}
    </Card>
  );
}
