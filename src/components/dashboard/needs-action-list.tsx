import Link from "next/link";
import { ChevronRight, Clock3, MessageCircle, Phone } from "lucide-react";
import { Badge, RiskBadge, StatusBadge } from "@/components/ui/badge";
import { formatPKR, hoursSince, waLink } from "@/lib/format";
import type { NeedsActionItem } from "@/lib/orders";

function waitingLabel(createdAt: Date): string {
  const h = Math.floor(hoursSince(createdAt));
  return h < 48 ? `Waiting ${h}h` : `Waiting ${Math.floor(h / 24)}d`;
}

function nudgeText(item: NeedsActionItem, shopName: string): string {
  const order = `${shopName} se aap ka order ${item.code} (${formatPKR(item.total)}, Cash on Delivery)`;
  return item.status === "confirmed"
    ? `Assalam o alaikum ${item.customerName}! ${order} bhejne se pehle, kya aap apna poora address aur number ek dafa confirm kar dein?`
    : `Assalam o alaikum ${item.customerName}! ${order} abhi confirm nahi hua. Kya hum isay bhej dein?`;
}

const quickLink =
  "size-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:bg-sunken hover:text-ink";

/** Orders that need a human today: unconfirmed for over a day, or high risk. */
export function NeedsActionList({ items, shopName }: { items: NeedsActionItem[]; shopName: string }) {
  return (
    <ul className="-my-1 divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-3 py-3">
          <Link
            href={`/app/orders/${item.id}`}
            className="group flex min-w-0 flex-1 items-center gap-3 rounded-[10px] outline-offset-4"
          >
            <span
              aria-hidden
              className={
                item.reason === "high_risk"
                  ? "h-10 w-1 shrink-0 rounded-full bg-danger"
                  : "h-10 w-1 shrink-0 rounded-full bg-warn"
              }
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-[12px] font-medium text-muted">{item.code}</span>
                <span className="truncate text-[14px] font-medium text-ink group-hover:underline group-hover:underline-offset-4">
                  {item.customerName}
                </span>
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {item.reason === "high_risk" ? (
                  <RiskBadge score={item.riskScore} />
                ) : (
                  <Badge tone="warn">
                    <Clock3 aria-hidden />
                    {waitingLabel(item.createdAt)}
                  </Badge>
                )}
                <span className="hidden sm:inline-flex">
                  <StatusBadge status={item.status} />
                </span>
                <span className="text-[12.5px] text-muted tabular">{formatPKR(item.total)}</span>
              </span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-faint group-hover:text-ink" />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={waLink(item.customerPhone, nudgeText(item, shopName))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`WhatsApp ${item.customerName} about ${item.code} (opens in a new tab)`}
              title="Nudge on WhatsApp"
              className={`grid ${quickLink}`}
            >
              <MessageCircle aria-hidden className="size-4" />
            </a>
            <a
              href={`tel:${item.customerPhone}`}
              aria-label={`Call ${item.customerName} on ${item.customerPhone}`}
              title={`Call ${item.customerPhone}`}
              className={`grid ${quickLink}`}
            >
              <Phone aria-hidden className="size-4" />
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
