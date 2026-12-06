"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

type CopyState = "idle" | "copied" | "manual";

function legacyCopy(text: string): boolean {
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  el.remove();
  return ok;
}

/** Read-only link field with a copy button (Clipboard API, then execCommand, then select-for-manual-copy). */
export function CopyLinkField({ id, url }: { id: string; url: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState<CopyState>("idle");

  function flash(next: CopyState) {
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2400);
  }

  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        flash("copied");
        return;
      }
    } catch {
      // fall through to the legacy path
    }
    if (legacyCopy(url)) {
      flash("copied");
      return;
    }
    inputRef.current?.focus();
    inputRef.current?.select();
    flash("manual");
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
        Customer link
      </label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          id={id}
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="h-10 min-w-0 flex-1 rounded-[var(--radius-field)] border border-line bg-sunken px-3 font-mono text-[12.5px] text-ink-2 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20"
        />
        <Button variant="secondary" onClick={copy} aria-label="Copy customer link" className="px-4">
          {state === "copied" ? <Check aria-hidden className="text-accent" /> : <Copy aria-hidden />}
          <span aria-hidden>{state === "copied" ? "Copied" : "Copy"}</span>
        </Button>
      </div>
      <p aria-live="polite" className={state === "idle" ? "sr-only" : "text-[12.5px] text-muted"}>
        {state === "copied" ? "Link copied. Paste it in any chat." : state === "manual" ? "Link selected, press Ctrl+C to copy." : ""}
      </p>
    </div>
  );
}
