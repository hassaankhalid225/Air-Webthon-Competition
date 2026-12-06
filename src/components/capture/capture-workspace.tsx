"use client";

import { useRef, useState, useTransition } from "react";
import { ArrowLeft, FileText, Keyboard, MessageSquareText } from "lucide-react";
import { parseChatAction } from "@/app/app/capture/actions";
import type { ParsedOrder } from "@/app/app/capture/types";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { CaptureStyles } from "./capture-styles";
import { ChatComposer } from "./chat-composer";
import { ChatTranscript } from "./chat-transcript";
import { draftFromParsed, emptyDraft, type Draft } from "./draft";
import { countFound } from "./highlight";
import { OrderDraftForm } from "./order-draft-form";

type DraftStage = { id: number; draft: Draft; parsed: ParsedOrder | null; rawChat: string | null };

export type CapturePrefill = Partial<Pick<Draft, "customerName" | "phone" | "city" | "address">>;

/**
 * Paste chat → read → editable draft → save. The draft stays mounted (hidden) while the seller
 * goes back to the chat, so typed prices and fixes survive a round trip.
 */
export function CaptureWorkspace({
  canCreate,
  startManual,
  prefill,
}: {
  canCreate: boolean;
  startManual?: boolean;
  /** Known customer details (e.g. "New order" from a customer page); opens manual mode. */
  prefill?: CapturePrefill;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [pending, startTransition] = useTransition();
  const [stage, setStage] = useState<DraftStage | null>(() =>
    startManual || prefill
      ? { id: 0, draft: { ...emptyDraft(), ...prefill }, parsed: null, rawChat: null }
      : null,
  );
  const [view, setView] = useState<"compose" | "draft">(() => (startManual || prefill ? "draft" : "compose"));
  const draftSeq = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const showingDraft = view === "draft" && stage !== null;

  function focusHeading() {
    requestAnimationFrame(() => {
      headingRef.current?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function returnToDraft() {
    setView("draft");
    setError(null);
    setAnnouncement("Back to your draft. Your edits are still there.");
    focusHeading();
  }

  function readChat() {
    const chat = text;
    // Same chat as the kept draft: go back to it instead of wiping the edits with a re-read.
    if (stage?.rawChat && stage.rawChat.trim() === chat.trim()) {
      returnToDraft();
      return;
    }
    setError(null);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof parseChatAction>>;
      try {
        res = await parseChatAction(chat);
      } catch {
        res = { ok: false, error: "Connection dropped while reading the chat. Check your internet and try again." };
      }
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const { found, total } = countFound(res.parsed);
      draftSeq.current += 1;
      setStage({ id: draftSeq.current, draft: draftFromParsed(res.parsed), parsed: res.parsed, rawChat: chat });
      setView("draft");
      setAnnouncement(
        `Chat read with ${res.parsed.engine === "ai" ? "AI" : "smart rules"}. Found ${found} of ${total} details. Review the draft below.`,
      );
      focusHeading();
    });
  }

  function startManualDraft() {
    if (stage && !stage.parsed) {
      returnToDraft();
      return;
    }
    draftSeq.current += 1;
    setError(null);
    setStage({ id: draftSeq.current, draft: emptyDraft(), parsed: null, rawChat: null });
    setView("draft");
    setAnnouncement("Empty order form opened.");
    focusHeading();
  }

  function backToChat() {
    setView("compose");
    setAnnouncement(stage ? "Chat shown. Your draft is kept, use Back to draft to return." : "");
  }

  return (
    <div className="flex flex-col gap-6">
      <CaptureStyles />
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <Eyebrow tone="accent">{showingDraft ? "Capture · step 2 of 2" : "Capture · step 1 of 2"}</Eyebrow>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 text-[clamp(1.6rem,1.2rem+1.6vw,2.25rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-ink outline-none"
          >
            {!showingDraft
              ? "Paste a chat, get an order."
              : stage.parsed
                ? "Check the draft, then save."
                : "Type the order in."}
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {!showingDraft
              ? "Drop in the customer's messages as they are. Pakka pulls out the name, number, address and items, and scores the order's risk before you ship."
              : stage.parsed
                ? "Marked parts of the chat filled the form. Fix anything that looks off, add missing prices, and save. Phir customer se pakka karwa lein."
                : "Every field the customer would normally send. Risk and total update as you type."}
          </p>
        </div>
        {showingDraft ? (
          stage.parsed ? (
            <Button variant="secondary" onClick={backToChat} className="self-start sm:self-auto">
              <ArrowLeft aria-hidden />
              Back to chat
            </Button>
          ) : (
            <Button variant="secondary" onClick={backToChat} className="self-start sm:self-auto">
              <MessageSquareText aria-hidden />
              Paste a chat instead
            </Button>
          )
        ) : stage ? (
          <Button variant="secondary" onClick={returnToDraft} className="self-start sm:self-auto">
            <FileText aria-hidden />
            Back to draft
          </Button>
        ) : null}
      </header>

      {!showingDraft ? (
        <div className="flex flex-col gap-4">
          {stage ? (
            <div
              role="note"
              className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-sunken px-4 py-3 text-[14px] text-ink-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <p>
                Your draft and everything you typed in it are kept.{" "}
                {stage.parsed
                  ? "Read chat with the same text to go back to it; changing the chat starts a fresh draft."
                  : "Type it in manually to go back to it."}
              </p>
              <Button variant="secondary" size="sm" onClick={returnToDraft} className="self-start sm:self-auto">
                <FileText aria-hidden />
                Back to draft
              </Button>
            </div>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start">
            <ChatComposer
              text={text}
              onTextChange={(v) => {
                setText(v);
                if (error) setError(null);
              }}
              onRead={readChat}
              onManual={startManualDraft}
              pending={pending}
              error={error}
              canCreate={canCreate}
            />
            <HowItReads />
          </div>
        </div>
      ) : null}

      {stage ? (
        <div
          key={stage.id}
          hidden={!showingDraft}
          className={
            stage.parsed
              ? "grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start xl:gap-8"
              : "grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start"
          }
        >
          {stage.parsed && stage.rawChat ? (
            // Form first on phones so "Read chat" lands on the fields; chat beside it on desktop.
            <div className="order-2 lg:sticky lg:top-8 lg:order-none">
              <ChatTranscript text={stage.rawChat} parsed={stage.parsed} onEdit={backToChat} />
            </div>
          ) : null}
          <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-1 sm:p-6">
            <OrderDraftForm
              initial={stage.draft}
              parsed={stage.parsed}
              rawChat={stage.rawChat}
              canCreate={canCreate}
            />
          </div>
          {!stage.parsed ? <ManualTips onPaste={backToChat} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function HowItReads() {
  const steps = [
    { k: "01", t: "Reads Roman Urdu + English", d: "Naam, number, “house 14 gali 3”, “do suit 2400 wala”, it knows the shorthand." },
    { k: "02", t: "Marks what it used", d: "Every value it pulls is highlighted in the chat, so you can see where it came from." },
    { k: "03", t: "Scores the risk", d: "Short address, bad number or a history of refused parcels push the score up before you ship." },
  ];
  return (
    <aside aria-label="How chat capture works" className="rounded-[var(--radius-card)] border border-line bg-sunken/60 p-5 sm:p-6">
      <Eyebrow>What happens next</Eyebrow>
      <ol className="mt-4 flex flex-col gap-4">
        {steps.map((s) => (
          <li key={s.k} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
            <span className="font-mono text-[12px] font-medium text-accent tabular">{s.k}</span>
            <div>
              <p className="text-[14px] font-semibold text-ink">{s.t}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-t border-line pt-4 text-[12.5px] text-muted">
        Nothing is saved until you press <span className="font-medium text-ink-2">Save order</span>.
      </p>
    </aside>
  );
}

function ManualTips({ onPaste }: { onPaste: () => void }) {
  return (
    <aside aria-label="Tips for manual entry" className="rounded-[var(--radius-card)] border border-line bg-sunken/60 p-5 sm:p-6">
      <span className="grid size-9 place-items-center rounded-full border border-line bg-surface text-accent">
        <Keyboard aria-hidden className="size-4" />
      </span>
      <p className="mt-3 text-[14px] font-semibold text-ink">Faster with the chat</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">
        If the order came on WhatsApp or Instagram, paste the whole thread instead. Pakka fills these fields for you
        and keeps the chat with the order.
      </p>
      <Button variant="secondary" size="sm" onClick={onPaste} className="mt-4">
        <MessageSquareText aria-hidden />
        Paste a chat
      </Button>
      <ul className="mt-5 flex flex-col gap-1.5 border-t border-line pt-4 text-[12.5px] text-muted">
        <li>Phone: any format, 0321-4567890 or +92 321 4567890.</li>
        <li>Address: house, street and area, so the rider finds it.</li>
        <li>Prices are per item, delivery is added on top.</li>
      </ul>
    </aside>
  );
}
