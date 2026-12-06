"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, X } from "lucide-react";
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

function NoticeFromUrl({ className }: { className?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  const error = params.get("error");
  const notice = params.get("notice");
  const message = error ?? notice;
  const key = params.toString();
  if (!message || dismissedKey === key) return null;

  function dismiss() {
    setDismissedKey(key);
    const next = new URLSearchParams(params.toString());
    next.delete("notice");
    next.delete("error");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return <NoticeBanner tone={error ? "error" : "success"} message={message} onDismiss={dismiss} className={className} />;
}

/**
 * Page-level feedback after a redirect: `?notice=Order%20saved` shows a success
 * banner, `?error=...` shows an error banner. Dismissing strips the param.
 */
export function Notice({ className }: { className?: string }) {
  return (
    <Suspense fallback={null}>
      <NoticeFromUrl className={className} />
    </Suspense>
  );
}
