import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { OrderDetailView } from "@/components/orders/order-detail-view";
import { requireUser } from "@/lib/auth/session";
import { getOrder, isUuid } from "@/lib/orders";
import { can } from "@/lib/permissions";
import { requestBaseUrl } from "@/lib/request-url";

type Props = { params: Promise<{ id: string }> };

/** One DB read per request, shared by generateMetadata and the page. */
const loadOrder = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const user = await requireUser();
  return getOrder(user.shop.id, id);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const order = await loadOrder((await params).id);
  return { title: order ? `${order.code} · ${order.customer.name}` : "Order not found" };
}

export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const user = await requireUser();
  const [order, baseUrl] = await Promise.all([loadOrder(id), requestBaseUrl()]);
  if (!order) notFound();

  return (
    <OrderDetailView
      order={order}
      shopName={user.shop.name}
      canEdit={can(user, "order.update")}
      canDelete={can(user, "order.delete")}
      now={new Date()}
      baseUrl={baseUrl}
    />
  );
}
