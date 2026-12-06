import Link from "next/link";
import {
  ArrowRightLeft,
  CircleCheck,
  CircleX,
  ClipboardPaste,
  MapPin,
  Send,
  type LucideIcon,
} from "lucide-react";
import type { OrderEventType } from "@/db/schema";
import { cn } from "@/components/ui/cn";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { ActivityItem } from "@/lib/orders";

const EVENT_ICON: Record<OrderEventType, { icon: LucideIcon; tone: string }> = {
  created: { icon: ClipboardPaste, tone: "bg-sunken text-ink-2" },
  status: { icon: ArrowRightLeft, tone: "bg-info-soft text-info" },
  customer_confirmed: { icon: CircleCheck, tone: "bg-accent-soft text-accent-soft-ink" },
  customer_cancelled: { icon: CircleX, tone: "bg-danger-soft text-danger" },
  address_updated: { icon: MapPin, tone: "bg-warn-soft text-warn" },
  link_sent: { icon: Send, tone: "bg-ok-soft text-ok" },
};

function actorLabel(actor: string): string {
  return actor === "customer" ? "Customer" : actor;
}

/** Latest order events across the shop, newest first. */
export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  const now = new Date();
  return (
    <ol className="relative -my-1">
      {items.map((item, i) => {
        const meta = EVENT_ICON[item.type] ?? EVENT_ICON.status;
        const Icon = meta.icon;
        const isLast = i === items.length - 1;
        return (
          <li key={item.id} className="relative flex gap-3 py-2.5">
            {!isLast ? (
              <span aria-hidden className="absolute bottom-0 left-[15px] top-11 w-px bg-line" />
            ) : null}
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", meta.tone)}>
              <Icon aria-hidden className="size-4" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[13.5px] leading-snug text-ink-2">
                <span className="font-medium text-ink">{actorLabel(item.actor)}</span>{" "}
                <span className="text-muted">·</span> {item.message}
              </p>
              <p className="mt-1 flex items-center gap-2 text-[12px] text-muted">
                <Link
                  href={`/app/orders/${item.orderId}`}
                  className="font-mono font-medium text-accent underline-offset-4 hover:underline"
                >
                  {item.orderCode}
                </Link>
                <span aria-hidden>·</span>
                <time dateTime={new Date(item.createdAt).toISOString()} title={formatDateTime(item.createdAt)}>
                  {formatRelative(item.createdAt, now)}
                </time>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
