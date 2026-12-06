import type { OrderItem } from "@/db/schema";
import { Card, CardHeader } from "@/components/ui/card";
import { formatPKR } from "@/lib/format";
import { itemCount } from "./order-helpers";

export function OrderItemsCard({
  items,
  subtotal,
  deliveryFee,
  total,
}: {
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}) {
  const count = itemCount(items);
  return (
    <Card>
      <CardHeader title="Items" description={`${count} piece${count === 1 ? "" : "s"} · Cash on Delivery`} />
      <table className="w-full text-[14px]">
        <caption className="sr-only">Order items and totals</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-y border-line">
          {items.map((it, i) => (
            <tr key={`${it.name}-${i}`}>
              <td className="py-3 pr-4 align-top">
                <p className="font-medium text-ink">{it.name}</p>
                <p className="mt-0.5 text-[12.5px] text-muted tabular">
                  {it.qty} × {formatPKR(it.price)}
                </p>
              </td>
              <td className="py-3 text-right align-top font-medium tabular text-ink">{formatPKR(it.qty * it.price)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="text-[13.5px]">
          <tr>
            <th scope="row" className="pt-3 text-left font-normal text-muted">Subtotal</th>
            <td className="pt-3 text-right tabular text-ink-2">{formatPKR(subtotal)}</td>
          </tr>
          <tr>
            <th scope="row" className="pt-1.5 text-left font-normal text-muted">Delivery</th>
            <td className="pt-1.5 text-right tabular text-ink-2">{deliveryFee ? formatPKR(deliveryFee) : "Free"}</td>
          </tr>
          <tr>
            <th scope="row" className="pt-3 text-left text-[15px] font-semibold text-ink">Total (COD)</th>
            <td className="pt-3 text-right text-[18px] font-semibold tracking-[-0.01em] tabular text-ink">{formatPKR(total)}</td>
          </tr>
        </tfoot>
      </table>
    </Card>
  );
}
