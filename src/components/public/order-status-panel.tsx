import { Check, MessageCircle, PackageCheck, Truck, Undo2, XCircle, type LucideIcon } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Eyebrow } from "@/components/ui/eyebrow";
import { formatDateTime, waLink } from "@/lib/format";

type Shop = { name: string; whatsapp: string | null };

/** Opens WhatsApp with the shop, prefilled with the order code. Hidden when the shop has no number. */
export function MessageShopLink({
  shop,
  code,
  variant = "secondary",
  className,
}: {
  shop: Shop;
  code: string;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
}) {
  if (!shop.whatsapp) return null;
  const href = waLink(shop.whatsapp, `Assalam o alaikum, mera order ${code} hai. `);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClasses({ variant, className: cn("w-full", className) })}
    >
      <MessageCircle aria-hidden />
      Message {shop.name} on WhatsApp
    </a>
  );
}

const STEPS: { key: "placed" | "confirmed" | "shipped" | "delivered"; label: string }[] = [
  { key: "placed", label: "Placed" },
  { key: "confirmed", label: "Pakka" },
  { key: "shipped", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

function reachedIndex(status: OrderStatus): number {
  if (status === "delivered") return 3;
  if (status === "shipped") return 2;
  if (status === "confirmed") return 1;
  return 0;
}

/** Four-step progress for orders moving towards delivery. */
function ProgressSteps({ status }: { status: OrderStatus }) {
  const reached = reachedIndex(status);
  return (
    <ol className="mt-5 grid grid-cols-4 gap-1.5" aria-label="Order progress">
      {STEPS.map((step, i) => {
        const done = i <= reached;
        return (
          <li key={step.key} className="flex flex-col gap-2" aria-current={i === reached ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full", done ? "bg-accent" : "bg-sunken")} />
            <span className={cn("text-[11.5px] leading-tight", done ? "font-medium text-ink-2" : "text-muted")}>
              {step.label}
              <span className="sr-only">{done ? " (done)" : " (pending)"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** The rubber stamp moment after the customer confirms. */
function PakkaStamp() {
  return (
    <div
      aria-hidden
      className={cn(
        "mx-auto grid size-[132px] place-items-center rounded-full border-[3px] border-accent text-accent",
        "opacity-0 [transform:rotate(-8deg)_scale(1.6)] animate-[stamp_560ms_cubic-bezier(0.2,1.4,0.4,1)_120ms_forwards]",
      )}
    >
      <div className="grid size-[112px] place-items-center rounded-full border border-dashed border-accent/60 text-center">
        <div>
          <Check className="mx-auto size-7" strokeWidth={3} />
          <p className="mt-0.5 font-mono text-[19px] font-bold uppercase tracking-[0.16em]">Pakka</p>
        </div>
      </div>
    </div>
  );
}

function NextSteps({ items }: { items: React.ReactNode[] }) {
  return (
    <div className="mt-6 border-t border-line pt-5">
      <Eyebrow>Ab kya hoga · What happens next</Eyebrow>
      <ol className="mt-3 space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-sunken font-mono text-[12px] font-semibold text-ink-2">
              {i + 1}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StatusHeading({
  icon: Icon,
  tone,
  eyebrow,
  title,
  body,
}: {
  icon: LucideIcon;
  tone: "accent" | "info" | "ok" | "danger" | "muted";
  eyebrow: string;
  title: string;
  body: React.ReactNode;
}) {
  const toneClass = {
    accent: "bg-accent-soft text-accent-soft-ink",
    info: "bg-info-soft text-info",
    ok: "bg-ok-soft text-ok",
    danger: "bg-danger-soft text-danger",
    muted: "bg-sunken text-muted",
  }[tone];
  return (
    <div className="flex items-start gap-3.5">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", toneClass)}>
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="min-w-0">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink">{title}</h1>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{body}</p>
      </div>
    </div>
  );
}

export type StatusPanelOrder = {
  code: string;
  status: OrderStatus;
  confirmedAt: Date | null;
  customerFirstName: string;
  totalLabel: string;
  shop: Shop;
};

/** Read-only outcome for an order the customer can no longer change (or just changed). */
export function OrderStatusPanel({ order, justActed }: { order: StatusPanelOrder; justActed: boolean }) {
  const { shop, code, status, totalLabel } = order;

  if (status === "confirmed" && justActed) {
    return (
      <Card padding="lg" className="text-center" role="status">
        <PakkaStamp />
        <h1 className="fade-up mt-6 text-[clamp(28px,8vw,36px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink [--d:420ms]">
          Pakka! Shukriya, {order.customerFirstName}.
        </h1>
        <p className="fade-up mx-auto mt-2 max-w-[34ch] text-[15px] leading-relaxed text-muted [--d:520ms]">
          Your order {code} is confirmed. {shop.name} has been told and will start packing.
        </p>
        <div className="text-left">
          <NextSteps
            items={[
              <>{shop.name} packs your order and hands it to the courier.</>,
              <>The rider calls you before delivery — phone on rakhiye.</>,
              <>
                Keep <span className="font-medium text-ink">{totalLabel}</span> cash ready. Payment sirf delivery par.
              </>,
            ]}
          />
        </div>
      </Card>
    );
  }

  if (status === "confirmed" || status === "shipped" || status === "delivered") {
    const copy =
      status === "confirmed"
        ? {
            icon: Check,
            tone: "accent" as const,
            eyebrow: "Order pakka hai",
            title: "Confirmed — packing soon",
            body: order.confirmedAt ? (
              <>
                You confirmed this order on {formatDateTime(order.confirmedAt)}. Nothing else to do — keep {totalLabel}{" "}
                cash ready for the rider.
              </>
            ) : (
              <>{shop.name} has confirmed this order. Keep {totalLabel} cash ready for the rider.</>
            ),
          }
        : status === "shipped"
          ? {
              icon: Truck,
              tone: "info" as const,
              eyebrow: "Raste mein hai",
              title: "Your parcel is on its way",
              body: <>The rider will call before delivery. Please keep {totalLabel} cash ready.</>,
            }
          : {
              icon: PackageCheck,
              tone: "ok" as const,
              eyebrow: "Mil gaya",
              title: "Delivered",
              body: <>Shukriya for ordering from {shop.name}. We hope you love it.</>,
            };
    return (
      <Card role="status">
        <StatusHeading {...copy} />
        <ProgressSteps status={status} />
      </Card>
    );
  }

  if (status === "cancelled") {
    return (
      <Card role="status" className="flex flex-col gap-5">
        <StatusHeading
          icon={XCircle}
          tone="muted"
          eyebrow={justActed ? "Cancel ho gaya" : "Order cancelled"}
          title={justActed ? "Order cancelled. Koi baat nahi." : "This order was cancelled"}
          body={
            justActed ? (
              <>{shop.name} has been told and won&rsquo;t send {code}. Cancelled by mistake? Message the shop and they can set it up again.</>
            ) : (
              <>{code} won&rsquo;t be delivered. If you still want it, message {shop.name} to place it again.</>
            )
          }
        />
        <MessageShopLink shop={shop} code={code} />
      </Card>
    );
  }

  // returned, or any status the customer can't act on that isn't covered above
  return (
    <Card role="status" className="flex flex-col gap-5">
      <StatusHeading
        icon={Undo2}
        tone="danger"
        eyebrow="Wapas chala gaya"
        title="This parcel was returned"
        body={<>{code} went back to {shop.name}. If this was a mistake, message the shop to arrange delivery again.</>}
      />
      <MessageShopLink shop={shop} code={code} />
    </Card>
  );
}
