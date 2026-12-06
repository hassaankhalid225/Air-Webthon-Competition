import { Notice } from "@/components/ui/notice";
import { confirmMessage, confirmUrl, formatDateTime, formatRelative, waLink } from "@/lib/format";
import type { OrderDetail } from "@/lib/orders";
import { isValidPhone } from "@/lib/phone";
import { ConfirmLinkCard } from "./confirm-link-card";
import { CustomerCard } from "./customer-card";
import { DeleteOrder } from "./delete-order";
import { OrderHeader } from "./order-header";
import { addressEditable } from "./order-helpers";
import { OrderItemsCard } from "./order-items-card";
import { OrderTimeline } from "./order-timeline";
import { RawChat } from "./raw-chat";
import { RefreshOnFocus } from "./refresh-on-focus";
import { RiskCard } from "./risk-card";
import { StatusActions } from "./status-actions";

export function OrderDetailView({
  order,
  shopName,
  canEdit,
  canDelete,
  now,
  baseUrl,
}: {
  order: OrderDetail;
  shopName: string;
  canEdit: boolean;
  canDelete: boolean;
  now: Date;
  /** Origin for the customer link (from the current request). */
  baseUrl: string;
}) {
  const lastLink = order.events.find((e) => e.type === "link_sent");
  const confirmedByCustomer = order.events.some((e) => e.type === "customer_confirmed");
  const waHref = waLink(
    order.customer.phone,
    confirmMessage({
      customerName: order.customer.name,
      shopName,
      code: order.code,
      total: order.total,
      token: order.confirmToken,
      baseUrl,
    }),
  );

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <OrderHeader
        code={order.code}
        status={order.status}
        riskScore={order.riskScore}
        total={order.total}
        createdAt={order.createdAt}
        source={order.source}
        createdByName={order.createdByName}
        customerName={order.customer.name}
      />

      <Notice />
      {/* Picks up the customer's tap on the pakka link when the seller switches back to this tab. */}
      <RefreshOnFocus pollMs={order.status === "new" || order.status === "awaiting" ? 15_000 : undefined} />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
        {canEdit ? <StatusActions orderId={order.id} status={order.status} /> : null}
        <ConfirmLinkCard
          orderId={order.id}
          status={order.status}
          customerName={order.customer.name}
          url={confirmUrl(order.confirmToken, baseUrl)}
          waHref={waHref}
          phoneValid={isValidPhone(order.customer.phone)}
          lastSent={lastLink ? `${formatRelative(lastLink.createdAt, now)} by ${lastLink.actor}` : null}
          confirmedAt={order.confirmedAt ? formatDateTime(order.confirmedAt) : null}
          confirmedByCustomer={confirmedByCustomer}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-5">
        {/* Aside first in the DOM so customer + risk come right after the actions on mobile. */}
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:gap-5">
          <CustomerCard
            customer={order.customer}
            history={order.customerHistory}
            delivery={{
              orderId: order.id,
              city: order.city,
              address: order.address,
              notes: order.notes ?? "",
              addressLocked: !addressEditable(order.status),
              canEdit,
            }}
          />
          <RiskCard score={order.riskScore} reasons={order.riskReasons} />
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1 lg:gap-5">
          <OrderItemsCard
            items={order.items}
            subtotal={order.subtotal}
            deliveryFee={order.deliveryFee}
            total={order.total}
          />
          <OrderTimeline events={order.events} />
          {order.rawChat ? <RawChat text={order.rawChat} /> : null}
          <DeleteOrder orderId={order.id} code={order.code} canDelete={canDelete} />
        </div>
      </div>
    </div>
  );
}
