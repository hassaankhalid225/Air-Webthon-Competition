import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Info } from "lucide-react";
import { NoticeBanner } from "@/components/ui/notice";
import { OrderActions } from "@/components/public/order-actions";
import { DeliveryAddress, OrderReceipt } from "@/components/public/order-receipt";
import { MessageShopLink, OrderStatusPanel } from "@/components/public/order-status-panel";
import { PublicFrame } from "@/components/public/public-frame";
import { formatPKR } from "@/lib/format";
import { getOrderByToken } from "@/lib/orders";
import { customerCanAct } from "@/lib/status";
import { parseDone } from "./done";

type PageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const loadOrder = cache((token: string) => getOrderByToken(token));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const order = await loadOrder(token);
  if (!order) return { title: { absolute: "Order link not found" } };
  return {
    title: { absolute: `Confirm order ${order.code} · ${order.shop.name}` },
    description: `Check and confirm your Cash on Delivery order from ${order.shop.name}.`,
  };
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export default async function CustomerOrderPage({ params, searchParams }: PageProps) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const order = await loadOrder(token);
  if (!order) notFound();

  const done = parseDone(sp.done);
  const canAct = customerCanAct(order.status);
  const totalLabel = formatPKR(order.total);
  const name = firstName(order.customerName);

  const receipt = (
    <>
      <OrderReceipt
        order={order}
        payment={
          order.status === "delivered" ? "paid" : order.status === "cancelled" || order.status === "returned" ? "void" : "due"
        }
      />
      <DeliveryAddress name={order.customerName} phone={order.customerPhone} address={order.address} city={order.city} />
    </>
  );

  if (!canAct) {
    return (
      <PublicFrame shop={order.shop}>
        {done === "locked" ? (
          <div role="status" className="flex items-start gap-3 rounded-[var(--radius-card)] bg-info-soft px-4 py-3 text-[14px] text-info">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p className="font-medium">
              {order.shop.name} already updated this order, so it can&rsquo;t be changed from this link anymore.
            </p>
          </div>
        ) : null}
        <OrderStatusPanel
          order={{
            code: order.code,
            status: order.status,
            confirmedAt: order.confirmedAt,
            customerFirstName: name,
            totalLabel,
            shop: order.shop,
          }}
          justActed={done === "confirmed" || done === "cancelled"}
        />
        <h2 className="mt-3 px-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Your order</h2>
        {receipt}
        {order.status === "confirmed" || order.status === "shipped" ? (
          <MessageShopLink shop={order.shop} code={order.code} variant="secondary" className="mt-1" />
        ) : null}
      </PublicFrame>
    );
  }

  return (
    <PublicFrame shop={order.shop}>
      <h1 className="sr-only">
        Confirm order {order.code} from {order.shop.name}
      </h1>
      {done === "address" ? (
        <NoticeBanner tone="success" message="Address update ho gaya. Now please confirm your order below." />
      ) : null}
      <div className="px-1">
        <p className="text-[19px] font-semibold tracking-[-0.02em] text-ink">Assalam o alaikum, {name}!</p>
        <p className="mt-1 text-[14.5px] leading-relaxed text-muted">
          Please check your order from {order.shop.name}. Sab theek hai to ek tap mein pakka kar dein.
        </p>
      </div>
      {receipt}
      <OrderActions
        token={token}
        code={order.code}
        shopName={order.shop.name}
        totalLabel={totalLabel}
        city={order.city}
        address={order.address}
      />
      <MessageShopLink shop={order.shop} code={order.code} variant="ghost" />
    </PublicFrame>
  );
}
