/**
 * Server-only: the origin of the current request, so customer links match the deployment the
 * seller is actually using (local port, preview URL or production domain).
 */
import { headers } from "next/headers";
import { appBaseUrl } from "./format";

const HOST_RE = /^[a-z0-9.-]+(:\d{1,5})?$/i;

function isLocalHost(host: string): boolean {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) || /\.localhost(:\d+)?$/i.test(host);
}

/** NEXT_PUBLIC_APP_URL override, else the request host, else the env fallback. */
export async function requestBaseUrl(): Promise<string> {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit.replace(/\/+$/, "");

  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0]?.trim() ?? "";
  if (host && HOST_RE.test(host)) {
    const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto = forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : isLocalHost(host) ? "http" : "https";
    return `${proto}://${host}`;
  }

  const fallback = appBaseUrl();
  if (process.env.NODE_ENV === "production" && fallback.startsWith("http://localhost")) {
    console.error("[links] No request host or NEXT_PUBLIC_APP_URL: customer links will point at localhost.");
  }
  return fallback;
}
