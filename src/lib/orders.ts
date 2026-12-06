/**
 * Server-side read helpers for pages and actions. Every query is scoped by shopId.
 * Do not import from client components.
 */
import { and, asc, desc, eq, gte, ilike, inArray, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { db, type Database } from "@/db";
import {
  customers,
  orderEvents,
  orders,
  shops,
  users,
  type Customer,
  type Order,
  type OrderEvent,
  type OrderItem,
  type OrderSource,
  type OrderStatus,
} from "@/db/schema";
import { normalisePhone } from "./phone";
import { RISK_BAND_RANGE, RTO_COST_PKR, scoreRisk, type RiskBand, type RiskResult } from "./risk";
export { customerTrust, type CustomerTrust } from "./risk";
import { ORDER_STATUSES } from "./status";

export type DbTx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbExecutor = Database | DbTx;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                          */
/* ------------------------------------------------------------------ */

export type NeedsActionItem = {
  id: string;
  code: string;
  status: OrderStatus;
  total: number;
  riskScore: number;
  createdAt: Date;
  customerName: string;
  customerPhone: string;
  reason: "unconfirmed" | "high_risk";
};

export type ActivityItem = {
  id: string;
  type: OrderEvent["type"];
  message: string;
  actor: string;
  createdAt: Date;
  orderId: string;
  orderCode: string;
};

export type DashboardStats = {
  ordersThisWeek: number;
  ordersLastWeek: number;
  /** % of this week's (non-cancelled) orders that are confirmed or beyond. */
  confirmedPct: number;
  /** % returned of (delivered + returned) settled in the last 30 days; null when nothing settled yet. */
  rtoRate: number | null;
  /** Sum of totals for orders delivered in the last 30 days (PKR). */
  cashCollected: number;
  /** High-risk orders cancelled before shipping (all time). */
  blockedRiskyOrders: number;
  /** blockedRiskyOrders × RTO_COST_PKR */
  rsSaved: number;
  pipeline: Record<OrderStatus, number>;
  needsAction: NeedsActionItem[];
  recentActivity: ActivityItem[];
};

export async function getDashboardStats(shopId: string): Promise<DashboardStats> {
  const now = Date.now();
  const weekStart = new Date(now - 7 * DAY).toISOString();
  const lastWeekStart = new Date(now - 14 * DAY).toISOString();
  const monthStart = new Date(now - 30 * DAY).toISOString();
  const staleBefore = new Date(now - DAY);

  // Delivered / returned are terminal, so the latest "status" event is when the order settled.
  // Falls back to updatedAt for orders that never got a status event.
  const settledAt = sql`coalesce((select max(${orderEvents.createdAt}) from ${orderEvents} where ${orderEvents.orderId} = ${orders.id} and ${orderEvents.type} = 'status'), ${orders.updatedAt})`;

  const aggregatePromise = db
    .select({
      week: sql<number>`count(*) filter (where ${orders.createdAt} >= ${weekStart}::timestamptz and ${orders.status} <> 'cancelled')`.mapWith(Number),
      lastWeek: sql<number>`count(*) filter (where ${orders.createdAt} >= ${lastWeekStart}::timestamptz and ${orders.createdAt} < ${weekStart}::timestamptz and ${orders.status} <> 'cancelled')`.mapWith(Number),
      weekConfirmed: sql<number>`count(*) filter (where ${orders.createdAt} >= ${weekStart}::timestamptz and ${orders.status} in ('confirmed','shipped','delivered','returned'))`.mapWith(Number),
      delivered30: sql<number>`count(*) filter (where ${orders.status} = 'delivered' and ${settledAt} >= ${monthStart}::timestamptz)`.mapWith(Number),
      returned30: sql<number>`count(*) filter (where ${orders.status} = 'returned' and ${settledAt} >= ${monthStart}::timestamptz)`.mapWith(Number),
      cash30: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'delivered' and ${settledAt} >= ${monthStart}::timestamptz), 0)`.mapWith(Number),
      blocked: sql<number>`count(*) filter (where ${orders.status} = 'cancelled' and ${orders.riskScore} >= 60)`.mapWith(Number),
    })
    .from(orders)
    .where(eq(orders.shopId, shopId));

  const pipelinePromise = db
    .select({ status: orders.status, count: sql<number>`count(*)`.mapWith(Number) })
    .from(orders)
    .where(eq(orders.shopId, shopId))
    .groupBy(orders.status);

  const needsActionPromise = db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      total: orders.total,
      riskScore: orders.riskScore,
      createdAt: orders.createdAt,
      customerName: customers.name,
      customerPhone: customers.phone,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .where(
      and(
        eq(orders.shopId, shopId),
        or(
          and(inArray(orders.status, ["new", "awaiting"]), lt(orders.createdAt, staleBefore)),
          and(inArray(orders.status, ["new", "awaiting", "confirmed"]), gte(orders.riskScore, 60)),
        ),
      ),
    )
    .orderBy(desc(orders.riskScore), asc(orders.createdAt))
    .limit(8);

  const activityPromise = db
    .select({
      id: orderEvents.id,
      type: orderEvents.type,
      message: orderEvents.message,
      actor: orderEvents.actor,
      createdAt: orderEvents.createdAt,
      orderId: orders.id,
      orderCode: orders.code,
    })
    .from(orderEvents)
    .innerJoin(orders, eq(orders.id, orderEvents.orderId))
    .where(eq(orders.shopId, shopId))
    .orderBy(desc(orderEvents.createdAt))
    .limit(10);

  const [aggRows, pipelineRows, needsRows, activity] = await Promise.all([
    aggregatePromise,
    pipelinePromise,
    needsActionPromise,
    activityPromise,
  ]);

  const agg = aggRows[0] ?? {
    week: 0,
    lastWeek: 0,
    weekConfirmed: 0,
    delivered30: 0,
    returned30: 0,
    cash30: 0,
    blocked: 0,
  };
  const pipeline = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const r of pipelineRows) pipeline[r.status] = r.count;

  const settled = agg.delivered30 + agg.returned30;
  return {
    ordersThisWeek: agg.week,
    ordersLastWeek: agg.lastWeek,
    confirmedPct: agg.week > 0 ? Math.round((agg.weekConfirmed / agg.week) * 100) : 0,
    rtoRate: settled > 0 ? Math.round((agg.returned30 / settled) * 1000) / 10 : null,
    cashCollected: agg.cash30,
    blockedRiskyOrders: agg.blocked,
    rsSaved: agg.blocked * RTO_COST_PKR,
    pipeline,
    needsAction: needsRows.map((r) => ({
      ...r,
      reason: r.riskScore >= 60 ? "high_risk" : "unconfirmed",
    })),
    recentActivity: activity,
  };
}

/* ------------------------------------------------------------------ */
/* Orders                                                             */
/* ------------------------------------------------------------------ */

export type OrderListFilters = {
  status?: OrderStatus | null;
  risk?: RiskBand | null;
  q?: string | null;
  limit?: number;
};

export type OrderListItem = {
  id: string;
  code: string;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  city: string;
  riskScore: number;
  source: OrderSource;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  customerId: string;
  customerName: string;
  customerPhone: string;
};

export async function listOrders(
  shopId: string,
  filters: OrderListFilters = {},
): Promise<OrderListItem[]> {
  const conds: SQL[] = [eq(orders.shopId, shopId)];
  if (filters.status) conds.push(eq(orders.status, filters.status));
  if (filters.risk) {
    const r = RISK_BAND_RANGE[filters.risk];
    conds.push(sql`${orders.riskScore} between ${r.min} and ${r.max}`);
  }
  const q = filters.q?.trim().slice(0, 80);
  if (q) {
    const like = `%${escapeLike(q)}%`;
    const digits = q.replace(/\D/g, "");
    const phoneDigits = digits.startsWith("92") ? `0${digits.slice(2)}` : digits;
    const textMatch = or(
      ilike(customers.name, like),
      ilike(orders.code, like),
      ilike(orders.city, like),
      phoneDigits.length >= 3 ? ilike(customers.phone, `%${phoneDigits}%`) : undefined,
    );
    if (textMatch) conds.push(textMatch);
  }
  const limit = Math.min(Math.max(filters.limit ?? 100, 1), 200);

  return db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      items: orders.items,
      total: orders.total,
      city: orders.city,
      riskScore: orders.riskScore,
      source: orders.source,
      confirmedAt: orders.confirmedAt,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
      customerId: customers.id,
      customerName: customers.name,
      customerPhone: customers.phone,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .where(and(...conds))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export type CustomerHistory = { previousOrders: number; returned: number; delivered: number };

export type OrderDetail = Order & {
  customer: Customer;
  customerHistory: CustomerHistory;
  events: OrderEvent[];
  createdByName: string | null;
};

export async function getOrder(shopId: string, id: string): Promise<OrderDetail | null> {
  if (!isUuid(id)) return null;
  const rows = await db
    .select({ order: orders, customer: customers, createdByName: users.name })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .leftJoin(users, eq(users.id, orders.createdById))
    .where(and(eq(orders.shopId, shopId), eq(orders.id, id)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;

  const [events, historyRows] = await Promise.all([
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, id))
      .orderBy(desc(orderEvents.createdAt)),
    db
      .select({
        previousOrders: sql<number>`count(*) filter (where ${orders.status} <> 'cancelled')`.mapWith(Number),
        returned: sql<number>`count(*) filter (where ${orders.status} = 'returned')`.mapWith(Number),
        delivered: sql<number>`count(*) filter (where ${orders.status} = 'delivered')`.mapWith(Number),
      })
      .from(orders)
      .where(
        and(eq(orders.shopId, shopId), eq(orders.customerId, row.customer.id), ne(orders.id, id)),
      ),
  ]);

  return {
    ...row.order,
    customer: row.customer,
    customerHistory: historyRows[0] ?? { previousOrders: 0, returned: 0, delivered: 0 },
    events,
    createdByName: row.createdByName,
  };
}

export type PublicOrder = {
  id: string;
  code: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  city: string;
  address: string;
  confirmedAt: Date | null;
  createdAt: Date;
  customerName: string;
  customerPhone: string;
  shop: { id: string; name: string; city: string; whatsapp: string | null };
};

/** For the public /c/[token] page. Returns only what the customer should see. */
export async function getOrderByToken(token: string): Promise<PublicOrder | null> {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const rows = await db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      items: orders.items,
      subtotal: orders.subtotal,
      deliveryFee: orders.deliveryFee,
      total: orders.total,
      city: orders.city,
      address: orders.address,
      confirmedAt: orders.confirmedAt,
      createdAt: orders.createdAt,
      customerName: customers.name,
      customerPhone: customers.phone,
      shopId: shops.id,
      shopName: shops.name,
      shopCity: shops.city,
      shopWhatsapp: shops.whatsapp,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .innerJoin(shops, eq(shops.id, orders.shopId))
    .where(eq(orders.confirmToken, token))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  const { shopId, shopName, shopCity, shopWhatsapp, ...rest } = r;
  return { ...rest, shop: { id: shopId, name: shopName, city: shopCity, whatsapp: shopWhatsapp } };
}

/** Next sequential code for the shop: PK-1001, PK-1002, ... (unique index guards races). */
export async function nextOrderCode(shopId: string, exec: DbExecutor = db): Promise<string> {
  const rows = await exec
    .select({
      max: sql<number>`coalesce(max((substring(${orders.code} from '^PK-([0-9]+)$'))::int), 1000)`.mapWith(Number),
    })
    .from(orders)
    .where(eq(orders.shopId, shopId));
  return `PK-${(rows[0]?.max ?? 1000) + 1}`;
}

/** Order history for a phone in this shop (used to score risk before saving). */
export async function getPhoneHistory(
  shopId: string,
  phone: string,
  opts: { excludeOrderId?: string; exec?: DbExecutor } = {},
): Promise<CustomerHistory & { customerId: string | null }> {
  const exec = opts.exec ?? db;
  const normalised = normalisePhone(phone);
  if (!normalised) return { customerId: null, previousOrders: 0, returned: 0, delivered: 0 };
  const cust = await exec
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.shopId, shopId), eq(customers.phone, normalised)))
    .limit(1);
  const customerId = cust[0]?.id ?? null;
  if (!customerId) return { customerId: null, previousOrders: 0, returned: 0, delivered: 0 };

  const conds: SQL[] = [eq(orders.shopId, shopId), eq(orders.customerId, customerId)];
  if (opts.excludeOrderId && isUuid(opts.excludeOrderId)) conds.push(ne(orders.id, opts.excludeOrderId));
  const rows = await exec
    .select({
      previousOrders: sql<number>`count(*) filter (where ${orders.status} <> 'cancelled')`.mapWith(Number),
      returned: sql<number>`count(*) filter (where ${orders.status} = 'returned')`.mapWith(Number),
      delivered: sql<number>`count(*) filter (where ${orders.status} = 'delivered')`.mapWith(Number),
    })
    .from(orders)
    .where(and(...conds));
  return { customerId, ...(rows[0] ?? { previousOrders: 0, returned: 0, delivered: 0 }) };
}

/** Looks up history for the phone and scores the order. */
export async function assessRisk(
  shopId: string,
  input: {
    phone: string;
    address: string;
    city: string;
    total: number;
    confirmedViaLink?: boolean;
    excludeOrderId?: string;
  },
  exec: DbExecutor = db,
): Promise<RiskResult> {
  const history = await getPhoneHistory(shopId, input.phone, {
    excludeOrderId: input.excludeOrderId,
    exec,
  });
  return scoreRisk({
    phone: input.phone,
    address: input.address,
    city: input.city,
    total: input.total,
    history,
    confirmedViaLink: input.confirmedViaLink,
  });
}

/**
 * Re-scores a customer's still-open orders (new / awaiting / confirmed) after their history
 * changed, e.g. another parcel was refused or delivered. Run inside the same transaction.
 */
export async function rescoreOpenOrders(
  shopId: string,
  customerId: string,
  exec: DbExecutor,
  opts: { exceptOrderId?: string } = {},
): Promise<number> {
  const conds: SQL[] = [
    eq(orders.shopId, shopId),
    eq(orders.customerId, customerId),
    inArray(orders.status, ["new", "awaiting", "confirmed"]),
  ];
  if (opts.exceptOrderId) conds.push(ne(orders.id, opts.exceptOrderId));
  const open = await exec
    .select({
      id: orders.id,
      status: orders.status,
      city: orders.city,
      address: orders.address,
      total: orders.total,
      phone: customers.phone,
      confirmedViaLink: sql<boolean>`exists (select 1 from ${orderEvents} where ${orderEvents.orderId} = ${orders.id} and ${orderEvents.type} = 'customer_confirmed')`,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .where(and(...conds))
    .for("update", { of: orders });

  for (const o of open) {
    const risk = await assessRisk(
      shopId,
      {
        phone: o.phone,
        address: o.address,
        city: o.city,
        total: o.total,
        confirmedViaLink: Boolean(o.confirmedViaLink),
        excludeOrderId: o.id,
      },
      exec,
    );
    await exec
      .update(orders)
      .set({ riskScore: risk.score, riskReasons: risk.reasons })
      .where(and(eq(orders.id, o.id), eq(orders.shopId, shopId), eq(orders.status, o.status)));
  }
  return open.length;
}

/* ------------------------------------------------------------------ */
/* Customers                                                          */
/* ------------------------------------------------------------------ */

export type CustomerListItem = Customer & {
  orderCount: number;
  returnedCount: number;
  deliveredCount: number;
  totalSpent: number;
  lastOrderAt: Date | null;
};

const orderCountSql = sql<number>`(select count(*) from "orders" where "orders"."customer_id" = "customers"."id" and "orders"."status" <> 'cancelled')`.mapWith(Number);
const returnedCountSql = sql<number>`(select count(*) from "orders" where "orders"."customer_id" = "customers"."id" and "orders"."status" = 'returned')`.mapWith(Number);
const deliveredCountSql = sql<number>`(select count(*) from "orders" where "orders"."customer_id" = "customers"."id" and "orders"."status" = 'delivered')`.mapWith(Number);
const totalSpentSql = sql<number>`(select coalesce(sum("orders"."total"), 0) from "orders" where "orders"."customer_id" = "customers"."id" and "orders"."status" = 'delivered')`.mapWith(Number);
const lastOrderAtSql = sql<Date | null>`(select max("orders"."created_at") from "orders" where "orders"."customer_id" = "customers"."id" and "orders"."status" <> 'cancelled')`.mapWith(
  (v: unknown) => (v == null ? null : new Date(v as string)),
);

export async function listCustomers(
  shopId: string,
  opts: { q?: string | null; limit?: number } = {},
): Promise<CustomerListItem[]> {
  const conds: SQL[] = [eq(customers.shopId, shopId)];
  const q = opts.q?.trim().slice(0, 80);
  if (q) {
    const digits = q.replace(/\D/g, "");
    const m = or(
      ilike(customers.name, `%${escapeLike(q)}%`),
      ilike(customers.city, `%${escapeLike(q)}%`),
      digits.length >= 3 ? ilike(customers.phone, `%${digits}%`) : undefined,
    );
    if (m) conds.push(m);
  }
  const limit = Math.min(Math.max(opts.limit ?? 200, 1), 500);
  return db
    .select({
      id: customers.id,
      shopId: customers.shopId,
      name: customers.name,
      phone: customers.phone,
      city: customers.city,
      address: customers.address,
      createdAt: customers.createdAt,
      orderCount: orderCountSql,
      returnedCount: returnedCountSql,
      deliveredCount: deliveredCountSql,
      totalSpent: totalSpentSql,
      lastOrderAt: lastOrderAtSql,
    })
    .from(customers)
    .where(and(...conds))
    .orderBy(sql`${lastOrderAtSql} desc nulls last`, asc(customers.name))
    .limit(limit);
}

export type CustomerDetail = CustomerListItem & {
  orders: {
    id: string;
    code: string;
    status: OrderStatus;
    total: number;
    riskScore: number;
    items: OrderItem[];
    createdAt: Date;
  }[];
};

export async function getCustomer(shopId: string, id: string): Promise<CustomerDetail | null> {
  if (!isUuid(id)) return null;
  const rows = await db
    .select({
      id: customers.id,
      shopId: customers.shopId,
      name: customers.name,
      phone: customers.phone,
      city: customers.city,
      address: customers.address,
      createdAt: customers.createdAt,
      orderCount: orderCountSql,
      returnedCount: returnedCountSql,
      deliveredCount: deliveredCountSql,
      totalSpent: totalSpentSql,
      lastOrderAt: lastOrderAtSql,
    })
    .from(customers)
    .where(and(eq(customers.shopId, shopId), eq(customers.id, id)))
    .limit(1);
  const c = rows[0];
  if (!c) return null;
  const list = await db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      total: orders.total,
      riskScore: orders.riskScore,
      items: orders.items,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(and(eq(orders.shopId, shopId), eq(orders.customerId, id)))
    .orderBy(desc(orders.createdAt))
    .limit(100);
  return { ...c, orders: list };
}

/* ------------------------------------------------------------------ */
/* Team                                                               */
/* ------------------------------------------------------------------ */

export async function listTeam(shopId: string) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.shopId, shopId))
    .orderBy(asc(users.role), asc(users.createdAt));
}

export type TeamMember = Awaited<ReturnType<typeof listTeam>>[number];
