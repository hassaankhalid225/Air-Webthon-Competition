import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import type { CustomerHistory } from "@/lib/orders";
import { formatPhone } from "@/lib/phone";
import { customerTrust, type CustomerTrust } from "@/lib/risk";
import { DeliveryDetails, type DeliveryDetailsProps } from "./delivery-details";

const TRUST: Record<CustomerTrust, { label: string; tone: BadgeTone }> = {
  trusted: { label: "Trusted buyer", tone: "ok" },
  new: { label: "New customer", tone: "neutral" },
  watch: { label: "Returned once", tone: "warn" },
  risky: { label: "Repeat refuser", tone: "danger" },
};

export function CustomerCard({
  customer,
  history,
  delivery,
}: {
  customer: { id: string; name: string; phone: string };
  history: CustomerHistory;
  delivery: DeliveryDetailsProps;
}) {
  const trust = TRUST[
    customerTrust({
      orderCount: history.previousOrders,
      returnedCount: history.returned,
      deliveredCount: history.delivered,
    })
  ];

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>Customer</Eyebrow>
          <h2 className="mt-1.5 truncate text-[17px] font-semibold tracking-[-0.01em] text-ink">{customer.name}</h2>
          <a
            href={`tel:${customer.phone}`}
            className="mt-0.5 inline-flex items-center gap-1.5 rounded text-[14px] text-ink-2 tabular hover:text-accent"
          >
            <Phone aria-hidden className="size-3.5 text-muted" />
            {formatPhone(customer.phone)}
          </a>
        </div>
        <Badge tone={trust.tone}>{trust.label}</Badge>
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-line rounded-[var(--radius-field)] border border-line bg-sunken/50 text-center">
        <div className="px-2 py-2.5">
          <dt className="text-[11.5px] text-muted">Earlier orders</dt>
          <dd className="mt-0.5 text-[16px] font-semibold tabular text-ink">{history.previousOrders}</dd>
        </div>
        <div className="px-2 py-2.5">
          <dt className="text-[11.5px] text-muted">Delivered</dt>
          <dd className="mt-0.5 text-[16px] font-semibold tabular text-ok">{history.delivered}</dd>
        </div>
        <div className="px-2 py-2.5">
          <dt className="text-[11.5px] text-muted">Returned</dt>
          <dd className={`mt-0.5 text-[16px] font-semibold tabular ${history.returned ? "text-danger" : "text-ink"}`}>
            {history.returned}
          </dd>
        </div>
      </dl>

      <Link
        href={`/app/customers/${customer.id}`}
        className="mt-2 flex items-center justify-between rounded-[var(--radius-field)] px-1 py-2 text-[13.5px] font-medium text-accent hover:underline"
      >
        Full customer history
        <ChevronRight aria-hidden className="size-4" />
      </Link>

      <div className="mt-3 border-t border-line pt-4">
        <Eyebrow className="mb-3">Deliver to</Eyebrow>
        <DeliveryDetails {...delivery} />
      </div>
    </Card>
  );
}
