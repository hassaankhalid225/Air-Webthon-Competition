"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { resolveNotice } from "@/lib/notices";
import { cn } from "./cn";

export type NoticeTone = "success" | "error";

/** Static banner; use directly when you already have the message. */
export function NoticeBanner({
  tone,
  message,
  onDismiss,
  className,
}: {
  tone: NoticeTone;
  message: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const Icon = tone === "error" ? CircleAlert : CircleCheck;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-card)] border px-4 py-3 text-[14px]",
        tone === "error"
          ? "border-danger/25 bg-danger-soft text-danger"
          : "border-accent/25 bg-accent-soft text-accent-soft-ink",
        className,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 font-medium">{message}</div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-my-1 -mr-1.5 grid size-7 shrink-0 place-items-center rounded-full opacity-70 hover:bg-black/5 hover:opacity-100"
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

const NOTICE_PARAMS = ["notice", "ref", "error"] as const;
const SUCCESS_VISIBLE_MS = 12_000;

type Shown = { tone: NoticeTone; message: string };

function NoticeFromUrl({ className }: { className?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const key = params.toString();
  const [seenKey, setSeenKey] = useState<string | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  // Capture the notice once per URL so it survives the param being stripped below.
  if (key !== seenKey) {
    setSeenKey(key);
    const resolved = resolveNotice(params.get("notice"), params.get("ref"));
    if (resolved) setShown(resolved);
  }

  // Strip the params so the banner doesn't come back on refresh or after later actions.
  useEffect(() => {
    if (!NOTICE_PARAMS.some((p) => params.has(p))) return;
    const next = new URLSearchParams(params.toString());
    for (const p of NOTICE_PARAMS) next.delete(p);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  useEffect(() => {
    if (shown?.tone !== "success") return;
    const timer = window.setTimeout(() => setShown(null), SUCCESS_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  return (
    <NoticeBanner tone={shown.tone} message={shown.message} onDismiss={() => setShown(null)} className={className} />
  );
}

/**
 * Page-level feedback after a redirect. Actions redirect with a notice code
 * (`noticeHref()` in lib/notices); only known codes render, with fixed copy.
 */
export function Notice({ className }: { className?: string }) {
  return (
    <Suspense fallback={null}>
      <NoticeFromUrl className={className} />
    </Suspense>
  );
}
