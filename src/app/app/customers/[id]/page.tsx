import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, ClipboardPaste, MapPin, MessageCircle } from "lucide-react";
import { CustomerAvatar } from "@/components/customers/customer-avatar";
import { CustomerOrders } from "@/components/customers/customer-orders";
import { TrustBadge, trustExplanation, trustMeta } from "@/components/customers/trust";
import { buttonClasses, LinkButton } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Eyebrow } from "@/components/ui/eyebrow";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatPKR, waLink } from "@/lib/format";
import { customerTrust, getCustomer } from "@/lib/orders";
import { can } from "@/lib/permissions";
import { formatPhone } from "@/lib/phone";

type PageProps = { params: Promise<{ id: string }> };

const loadCustomer = cache(async (id: string) => {
  const user = await requireUser();
  return { user, customer: await getCustomer(user.shop.id, id) };
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { customer } = await loadCustomer(id);
  return { title: customer ? customer.name : "Customer not found" };
}

const TRUST_PANEL: Record<ReturnType<typeof customerTrust>, string> = {
  trusted: "border-ok/25 bg-ok-soft text-ok",
  new: "border-line bg-sunken text-ink-2",
  watch: "border-warn/25 bg-warn-soft text-warn",
  risky: "border-danger/25 bg-danger-soft text-danger",
};

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "danger" | "ok" }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-1">
      <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd
        className={cn(
          "mt-2 text-[24px] font-semibold leading-none tracking-[-0.03em] tabular",
          tone === "danger" ? "text-danger" : tone === "ok" ? "text-ok" : "text-ink",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export default async function CustomerPage({ params }: PageProps) {
  const { id } = await params;
  const { user, customer } = await loadCustomer(id);
  if (!customer) notFound();

  const trust = customerTrust(customer);
  const explanation = trustExplanation(trust, customer);
  const TrustIcon = trustMeta(trust).icon;
  const settled = customer.deliveredCount + customer.returnedCount;
  const successRate = settled > 0 ? Math.round((customer.deliveredCount / settled) * 100) : null;
  const showRevenue = can(user, "revenue.view");
  const firstName = customer.name.trim().split(/\s+/)[0] ?? customer.name;
  const chatHref = waLink(customer.phone, `Assalam o alaikum ${firstName}! ${user.shop.name} se baat kar rahe hain.`);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/app/customers"
        className="inline-flex items-center gap-1.5 self-start rounded-full py-1 text-[13px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> All customers
      </Link>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <CustomerAvatar name={customer.name} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-[clamp(24px,3vw,32px)] font-semibold leading-tight tracking-[-0.035em] text-ink">
                {customer.name}
              </h1>
              <TrustBadge trust={trust} />
            </div>
            <p className="mt-1 text-[14px] text-muted">
              <span className="font-mono tabular">{formatPhone(customer.phone)}</span> · {customer.city} · customer since{" "}
              {formatDate(customer.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={chatHref}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ variant: "secondary", className: "flex-1 sm:flex-none" })}
          >
            <MessageCircle aria-hidden /> WhatsApp
          </a>
          <LinkButton href={`/app/capture?mode=manual&customer=${customer.id}`} className="flex-1 sm:flex-none">
            <ClipboardPaste aria-hidden /> New order
          </LinkButton>
        </div>
      </div>

      <section
        aria-label="Trust"
        className={cn("flex items-start gap-3.5 rounded-[var(--radius-card)] border p-4 sm:p-5", TRUST_PANEL[trust])}
      >
        <TrustIcon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">{explanation.headline}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{explanation.advice}</p>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders" value={customer.orderCount} />
        <Stat label="Delivered" value={customer.deliveredCount} tone={customer.deliveredCount > 0 ? "ok" : undefined} />
        <Stat label="Returned" value={customer.returnedCount} tone={customer.returnedCount > 0 ? "danger" : undefined} />
        {showRevenue ? (
          <Stat label="Total spent" value={<span className="font-mono text-[22px]">{formatPKR(customer.totalSpent)}</span>} />
        ) : (
          <Stat label="Delivery rate" value={successRate === null ? "—" : `${successRate}%`} />
        )}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section aria-labelledby="customer-orders-title" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="customer-orders-title" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
              Order history
            </h2>
            <p className="text-[13px] text-muted">
              {customer.orders.length} {customer.orders.length === 1 ? "order" : "orders"} incl. cancelled
            </p>
          </div>
          <CustomerOrders orders={customer.orders} />
        </section>

        <Card>
          <CardHeader title="Delivery details" description="Saved from their latest order or address fix." />
          <div className="flex items-start gap-3">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
            <div className="min-w-0">
              <p className="break-words text-[14.5px] leading-relaxed text-ink-2">{customer.address}</p>
              <p className="text-[14.5px] font-medium text-ink">{customer.city}</p>
            </div>
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <Eyebrow>Last order</Eyebrow>
            <p className="mt-1 text-[14px] text-ink-2">
              {customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "No orders yet"}
            </p>
            {successRate !== null && showRevenue ? (
              <>
                <Eyebrow className="mt-4">Delivery rate</Eyebrow>
                <p className="mt-1 text-[14px] text-ink-2">
                  {successRate}% of settled parcels delivered ({customer.deliveredCount} of {settled})
                </p>
              </>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
