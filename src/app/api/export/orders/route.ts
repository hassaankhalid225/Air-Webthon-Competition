import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders, type OrderStatus } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/permissions";
import { formatPhone } from "@/lib/phone";
import { isOrderStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

const HEADER = [
  "Order Ref",
  "Consignee Name",
  "Consignee Phone",
  "Destination City",
  "Consignee Address",
  "Items",
  "Pieces",
  "COD Amount (PKR)",
  "Special Instructions",
];

/** Quote a CSV cell and neutralise spreadsheet formulas (=, +, -, @). */
function cell(value: string | number): string {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * Courier-ready CSV of a shop's orders. Defaults to confirmed ("pakka")
 * orders only, so unconfirmed COD parcels never reach the courier sheet.
 * ?status=confirmed,shipped selects other statuses.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please log in", { status: 401 });
  if (!can(user, "order.export")) {
    return new Response("Only the shop owner can download the courier sheet", { status: 403 });
  }

  const url = new URL(request.url);
  const requested = (url.searchParams.get("status") ?? "confirmed")
    .split(",")
    .map((s) => s.trim())
    .filter(isOrderStatus);
  const statuses: OrderStatus[] = requested.length ? requested : ["confirmed"];

  const rows = await db
    .select({
      code: orders.code,
      name: customers.name,
      phone: customers.phone,
      city: orders.city,
      address: orders.address,
      items: orders.items,
      total: orders.total,
      notes: orders.notes,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .where(and(eq(orders.shopId, user.shop.id), inArray(orders.status, statuses)))
    .orderBy(asc(orders.createdAt));

  const lines = [HEADER.map(cell).join(",")];
  for (const r of rows) {
    const items = r.items ?? [];
    lines.push(
      [
        r.code,
        r.name,
        formatPhone(r.phone),
        r.city,
        r.address,
        items.map((i) => `${i.qty} x ${i.name}`).join("; "),
        items.reduce((n, i) => n + i.qty, 0),
        r.total,
        r.notes ?? "",
      ]
        .map(cell)
        .join(","),
    );
  }

  const day = new Date().toISOString().slice(0, 10);
  const filename = `${user.shop.slug}-${statuses.join("-")}-orders-${day}.csv`;
  // BOM so Excel opens Urdu/Unicode names correctly.
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
