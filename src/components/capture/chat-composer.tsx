"use client";

import { useId, useRef } from "react";
import { ClipboardPaste, Keyboard, ScanText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Eyebrow } from "@/components/ui/eyebrow";
import { errorId, hintId, Textarea } from "@/components/ui/field";
import { NoticeBanner } from "@/components/ui/notice";
import { Spinner } from "@/components/ui/spinner";
import { SAMPLE_CHATS } from "./samples";

const MAX_CHARS = 10_000;

export function ChatComposer({
  text,
  onTextChange,
  onRead,
  onManual,
  pending,
  error,
  canCreate,
}: {
  text: string;
  onTextChange: (value: string) => void;
  onRead: () => void;
  onManual: () => void;
  pending: boolean;
  error: string | null;
  canCreate: boolean;
}) {
  const id = useId();
  const textareaId = `${id}-chat`;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const tooShort = text.trim().length < 12;
  const disabledReason = !canCreate
    ? "Your role can't create orders"
    : tooShort
      ? "Paste the chat first"
      : undefined;

  function pickSample(sample: string) {
    onTextChange(sample);
    textareaRef.current?.focus();
  }

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) onTextChange(clip.slice(0, MAX_CHARS));
    } catch {
      // Permission denied or unsupported: the user can still paste with the keyboard.
    }
    textareaRef.current?.focus();
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!disabledReason && !pending) onRead();
        }}
        aria-busy={pending}
      >
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-end justify-between gap-3">
            <label htmlFor={textareaId} className="text-[15px] font-semibold text-ink">
              Paste the customer&apos;s WhatsApp / Instagram chat
            </label>
            {text ? (
              <button
                type="button"
                onClick={() => {
                  onTextChange("");
                  textareaRef.current?.focus();
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12.5px] text-muted hover:bg-sunken hover:text-ink"
              >
                <X aria-hidden className="size-3.5" />
                Clear
              </button>
            ) : null}
          </div>

          <div className="relative">
            <Textarea
              ref={textareaRef}
              id={textareaId}
              value={text}
              onChange={(e) => onTextChange(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              rows={10}
              hasHint
              invalid={Boolean(error)}
              disabled={pending}
              spellCheck={false}
              placeholder={"Salam! Ye lawn suit chahiye, Rs 3500 wala\nNaam: Ayesha Khan\n0300-1234567\nHouse 12, Street 4, Model Town, Lahore"}
              className="min-h-[220px] font-mono text-[13.5px] leading-relaxed sm:min-h-[260px]"
            />
            {!text ? (
              <button
                type="button"
                onClick={pasteFromClipboard}
                className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 shadow-1 hover:bg-sunken"
              >
                <ClipboardPaste aria-hidden className="size-3.5" />
                Paste
              </button>
            ) : null}
          </div>
          <p id={hintId(textareaId)} className="-mt-2 flex justify-between gap-3 text-[12.5px] text-muted">
            <span>Roman Urdu, English or both. Copy the whole thread, we skip the small talk.</span>
            <span className="hidden shrink-0 font-mono tabular sm:inline">
              {text.length.toLocaleString("en-US")} / 10,000
            </span>
          </p>

          <div>
            <Eyebrow className="mb-2">Or try a sample chat</Eyebrow>
            <ul className="flex flex-wrap gap-2">
              {SAMPLE_CHATS.map((s) => {
                const active = text === s.text;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => pickSample(s.text)}
                      aria-pressed={active}
                      title={s.hint}
                      disabled={pending}
                      className={cn(
                        "inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors disabled:opacity-55",
                        active
                          ? "border-accent bg-accent-soft text-accent-soft-ink"
                          : "border-line-strong bg-surface text-ink-2 hover:border-ink/40 hover:bg-sunken",
                      )}
                    >
                      {s.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {error ? (
            <div id={errorId(textareaId)}>
              <NoticeBanner
                tone="error"
                message={
                  <span className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span>{error}</span>
                    <span className="flex gap-2">
                      {!tooShort ? (
                        <button type="submit" className="underline underline-offset-2">
                          Try again
                        </button>
                      ) : null}
                      <button type="button" onClick={onManual} className="underline underline-offset-2">
                        Type it manually
                      </button>
                    </span>
                  </span>
                }
              />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line bg-sunken/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Button variant="ghost" onClick={onManual} disabled={pending || !canCreate} title={canCreate ? undefined : "Your role can't create orders"}>
            <Keyboard aria-hidden />
            Type it manually
          </Button>
          <span title={disabledReason} className="flex">
            <Button
              type="submit"
              size="lg"
              disabled={Boolean(disabledReason) || pending}
              aria-busy={pending}
              className="w-full sm:w-auto"
            >
              {pending ? <Spinner /> : <ScanText aria-hidden />}
              {pending ? "Reading chat…" : "Read chat"}
            </Button>
          </span>
        </div>
      </form>
    </Card>
  );
}
