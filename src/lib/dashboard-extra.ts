/**
 * Extra dashboard reads that getDashboardStats does not cover. Server-only; scoped by shopId.
 */
import { and, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";

const DAY_MS = 24 * 3_600_000;
const SHOP_TZ = "Asia/Karachi";

export type DailyOrderCount = {
  /** "YYYY-MM-DD" in Pakistan time. */
  day: string;
  count: number;
};

const dayPartsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: SHOP_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day key in Pakistan time, e.g. "2026-12-06". */
export function shopDayKey(d: Date): string {
  const parts = dayPartsFmt.formatToParts(d);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * Orders created per day (Pakistan time) for the last `days` days, oldest first,
 * including zero days. Cancelled orders are excluded.
 */
export async function getDailyOrderCounts(shopId: string, days = 14): Promise<DailyOrderCount[]> {
  const now = Date.now();
  const keys = Array.from({ length: days }, (_, i) => shopDayKey(new Date(now - (days - 1 - i) * DAY_MS)));
  const since = new Date(now - days * DAY_MS);

  const dayExpr = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Karachi', 'YYYY-MM-DD')`;
  const rows = await db
    .select({ day: dayExpr, count: sql<number>`count(*)`.mapWith(Number) })
    .from(orders)
    .where(and(eq(orders.shopId, shopId), ne(orders.status, "cancelled"), gte(orders.createdAt, since)))
    .groupBy(dayExpr);

  const byDay = new Map(rows.map((r) => [r.day, r.count]));
  return keys.map((day) => ({ day, count: byDay.get(day) ?? 0 }));
}
