import { toInternational } from "./phone";

const TZ = "Asia/Karachi";
const numberFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 3450 -> "Rs 3,450" */
export function formatPKR(amount: number | null | undefined): string {
  const n = typeof amount === "number" && Number.isFinite(amount) ? Math.round(amount) : 0;
  return n < 0 ? `-Rs ${numberFmt.format(-n)}` : `Rs ${numberFmt.format(n)}`;
}

/** "Ayesha Tariq Khan" -> "AK", "Bilal" -> "BI", "" -> "?" */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

export function formatNumber(n: number): string {
  return numberFmt.format(n);
}

function toDate(d: Date | string | number): Date {
  return d instanceof Date ? d : new Date(d);
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "6 Dec 2026" (Pakistan time, deterministic on server and client). */
export function formatDate(d: Date | string | number): string {
  return dateFmt.format(toDate(d));
}

/** "6 Dec, 3:40 pm" */
export function formatDateTime(d: Date | string | number): string {
  return dateTimeFmt.format(toDate(d)).replace(/\b(AM|PM)\b/g, (m) => m.toLowerCase());
}

/** "just now", "5m ago", "3h ago", "2d ago", else a date. */
export function formatRelative(d: Date | string | number, now: Date = new Date()): string {
  const diffMs = now.getTime() - toDate(d).getTime();
  const sec = Math.round(diffMs / 1000);
  if (sec < 0) return formatDateTime(d);
  if (sec < 45) return "just now";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return formatDate(d);
}

/** Hours elapsed since a timestamp. */
export function hoursSince(d: Date | string | number, now: Date = new Date()): number {
  return (now.getTime() - toDate(d).getTime()) / 3_600_000;
}

/** WhatsApp click-to-chat link with prefilled text. Falls back to no phone if invalid. */
export function waLink(phone: string | null | undefined, text: string): string {
  const intl = toInternational(phone);
  const q = `text=${encodeURIComponent(text)}`;
  return intl ? `https://wa.me/${intl}?${q}` : `https://wa.me/?${q}`;
}

function stripSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Env-only base URL (no request available). NEXT_PUBLIC_APP_URL wins; preview deployments use
 * their own VERCEL_URL so links never point at production. Pages should prefer requestBaseUrl().
 */
export function appBaseUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return stripSlash(explicit);
  const host =
    process.env.VERCEL_ENV === "preview"
      ? (process.env.VERCEL_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL)
      : (process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL);
  if (host) return `https://${stripSlash(host.replace(/^https?:\/\//, ""))}`;
  return "http://localhost:3000";
}

/** Public customer confirmation page URL. Pass the request origin when you have it. */
export function confirmUrl(token: string, baseUrl: string = appBaseUrl()): string {
  return `${stripSlash(baseUrl)}/c/${encodeURIComponent(token)}`;
}

/** Message sellers send on WhatsApp with the confirmation link. */
export function confirmMessage(opts: {
  customerName: string;
  shopName: string;
  code: string;
  total: number;
  token: string;
  /** Origin the link should use (defaults to appBaseUrl()). */
  baseUrl?: string;
}): string {
  return [
    `Assalam o alaikum ${opts.customerName}!`,
    `${opts.shopName} se aap ka order ${opts.code} (${formatPKR(opts.total)}, Cash on Delivery) tayyar hai.`,
    `Please is link par order pakka karein ya address theek karein:`,
    confirmUrl(opts.token, opts.baseUrl),
    `Shukriya!`,
  ].join("\n");
}
