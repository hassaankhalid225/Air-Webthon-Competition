import { MapPin, Phone } from "lucide-react";
import type { OrderItem } from "@/db/schema";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Eyebrow } from "@/components/ui/eyebrow";
import { formatDate, formatPKR } from "@/lib/format";
import { normalisePhone } from "@/lib/phone";

export type ReceiptOrder = {
  code: string;
  createdAt: Date;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

/** "03214567890" -> "0321-•••••90": enough for the customer to recognise, not enough to harvest. */
export function maskPhone(phone: string): string {
  const local = normalisePhone(phone);
  if (!local) return "Number on file";
  return `${local.slice(0, 4)}-•••••${local.slice(9)}`;
}

/** due = still to be paid in cash; paid = delivered; void = cancelled or returned. */
export type ReceiptPayment = "due" | "paid" | "void";

export function OrderReceipt({ order, payment = "due" }: { order: ReceiptOrder; payment?: ReceiptPayment }) {
  const itemCount = order.items.reduce((n, it) => n + it.qty, 0);
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5 sm:px-6">
        <div>
          <Eyebrow>Order</Eyebrow>
          <p className="mt-1 font-mono text-[18px] font-semibold tracking-[-0.01em] text-ink">{order.code}</p>
        </div>
        <div className="text-right">
          <Eyebrow>Placed</Eyebrow>
          <p className="mt-1 text-[14px] text-ink-2">{formatDate(order.createdAt)}</p>
        </div>
      </div>

      <div className="border-t border-dashed border-line-strong px-5 sm:px-6">
        <h2 className="sr-only">
          Items ({itemCount} {itemCount === 1 ? "piece" : "pieces"})
        </h2>
        <ul className="divide-y divide-line">
          {order.items.map((item, i) => (
            <li key={`${item.name}-${i}`} className="flex items-start justify-between gap-4 py-3.5">
              <div className="min-w-0">
                <p className="text-[15px] font-medium leading-snug text-ink">{item.name}</p>
                <p className="mt-0.5 font-mono text-[12.5px] text-muted tabular">
                  {item.qty} × {formatPKR(item.price)}
                </p>
              </div>
              <p className="shrink-0 whitespace-nowrap font-mono text-[14.5px] text-ink tabular">{formatPKR(item.qty * item.price)}</p>
            </li>
          ))}
        </ul>
      </div>

      <dl className="space-y-1.5 border-t border-dashed border-line-strong px-5 py-4 text-[14px] sm:px-6">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-mono text-ink-2 tabular">{formatPKR(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Delivery</dt>
          <dd className="font-mono text-ink-2 tabular">{order.deliveryFee > 0 ? formatPKR(order.deliveryFee) : "Free"}</dd>
        </div>
      </dl>

      {payment === "due" ? (
        <div className="flex items-center justify-between gap-4 bg-accent-soft px-5 py-4 sm:px-6">
          <div>
            <p className="text-[15px] font-semibold text-accent-soft-ink">Cash on delivery</p>
            <p className="text-[12.5px] text-accent-soft-ink/85">Parcel milne par rider ko cash dein</p>
          </div>
          <p className="shrink-0 whitespace-nowrap font-mono text-[clamp(20px,6vw,24px)] font-semibold tracking-[-0.02em] text-accent-soft-ink tabular">
            {formatPKR(order.total)}
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 bg-sunken px-5 py-4 sm:px-6">
          <p className="text-[15px] font-semibold text-ink-2">{payment === "paid" ? "Paid on delivery" : "Order total"}</p>
          <p
            className={cn(
              "shrink-0 whitespace-nowrap font-mono text-[20px] font-semibold tracking-[-0.02em] text-ink-2 tabular",
              payment === "void" && "text-muted line-through decoration-1",
            )}
          >
            {formatPKR(order.total)}
          </p>
        </div>
      )}
    </Card>
  );
}

export function DeliveryAddress({
  name,
  phone,
  address,
  city,
}: {
  name: string;
  phone: string;
  address: string;
  city: string;
}) {
  return (
    <Card padding="sm" className="sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-ink-2">
          <MapPin aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <Eyebrow>Delivery address · Pata</Eyebrow>
          <p className="mt-1.5 text-[15px] font-medium text-ink">{name}</p>
          <p className="mt-0.5 break-words text-[14.5px] leading-relaxed text-ink-2">{address}</p>
          <p className="text-[14.5px] font-medium text-ink-2">{city}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[12.5px] text-muted tabular">
            <Phone aria-hidden className="size-3.5" />
            <span className="sr-only">Phone </span>
            {maskPhone(phone)}
          </p>
        </div>
      </div>
    </Card>
  );
}
