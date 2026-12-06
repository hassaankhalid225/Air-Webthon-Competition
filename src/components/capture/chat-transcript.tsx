"use client";

import { useMemo } from "react";
import { MessageSquareText, PencilLine } from "lucide-react";
import type { ParsedOrder } from "@/app/app/capture/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { HIGHLIGHT_LABEL, highlightChat } from "./highlight";
import { ReadSummary } from "./read-summary";

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

/** The pasted chat as bubbles, with the extracted parts marked in sequence. */
export function ChatTranscript({
  text,
  parsed,
  onEdit,
}: {
  text: string;
  parsed: ParsedOrder;
  onEdit: () => void;
}) {
  const lines = useMemo(() => highlightChat(text, parsed), [text, parsed]);

  return (
    <section
      aria-labelledby="cap-chat-title"
      className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-1"
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-muted">
          <MessageSquareText aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <h2 id="cap-chat-title" className="truncate text-[14px] font-semibold text-ink">
            {parsed.customerName || "Customer chat"}
          </h2>
          <p className="text-[12px] text-muted">
            {lines.length} message{lines.length === 1 ? "" : "s"} · marked parts went into the draft
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          <PencilLine aria-hidden />
          Edit chat
        </Button>
      </div>

      <ReadSummary parsed={parsed} className="border-b border-line" />

      <div
        role="region"
        aria-label="Pasted chat, scrollable"
        tabIndex={0}
        className="relative max-h-[300px] overflow-y-auto bg-sunken/60 focus-visible:outline-offset-[-2px] lg:max-h-[min(560px,calc(100dvh-340px))]"
      >
        <ol className="flex flex-col gap-2 px-3.5 py-4 text-[14px] leading-snug sm:px-4" aria-label="Chat messages">
          {lines.map((line) => (
            <li
              key={line.key}
              className="w-fit max-w-[92%] whitespace-pre-wrap break-words rounded-[14px] rounded-bl-[4px] border border-line bg-surface px-3 py-2 text-ink"
            >
              {line.segments.map((seg, i) =>
                seg.field ? (
                  <mark
                    key={i}
                    className="cap-mark"
                    title={HIGHLIGHT_LABEL[seg.field]}
                    style={{ "--i": seg.order } as CSSVars}
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )}
            </li>
          ))}
        </ol>
        <div aria-hidden className={cn("cap-scan pointer-events-none absolute inset-0")}>
          <div className="h-px bg-accent shadow-[0_0_12px_2px_var(--accent)]" />
          <div className="h-12 bg-linear-to-b from-accent/10 to-transparent" />
        </div>
      </div>
    </section>
  );
}
