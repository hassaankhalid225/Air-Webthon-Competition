"use client";

import { useState } from "react";
import { Check, CheckCheck, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";

/**
 * Signature hero: a customer's WhatsApp-style chat gets read, the useful bits are
 * marked, they land in a structured order card, and the customer's confirmation
 * stamps it "Pakka". Pure CSS timeline (see .hv in globals.css); reduced motion
 * shows the end state.
 */
export function HeroVisual() {
  const [run, setRun] = useState(0);

  return (
    <div className="relative" key={run}>
      <div
        className="hv relative flex flex-col"
        role="img"
        aria-label="A customer's Instagram chat in Roman Urdu is turned into order PK-1042: Ayesha Khan, Model Town Lahore, two black lawn suits, total Rs 5,050, low risk, and the customer confirmed it."
      >
        <ChatPanel />
        <OrderCard />
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
        <StoryRail />
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          aria-label="Replay the chat to order animation"
          className="inline-flex h-8 shrink-0 items-center self-end sm:self-auto gap-1.5 rounded-full border border-line bg-surface px-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted shadow-1 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <RotateCcw aria-hidden className="size-3" />
          Replay
        </button>
      </div>
    </div>
  );
}

/** Story-style progress: one segment per beat of the animation, in sync with the CSS timeline. */
const beats = [
  { label: "Chat comes in", start: 400, dur: 2500 },
  { label: "Details picked out", start: 2900, dur: 1400 },
  { label: "Order drafted", start: 4300, dur: 2100 },
  { label: "Customer says pakka", start: 6400, dur: 700 },
];

function StoryRail() {
  return (
    <ol aria-hidden className="hv-rail grid min-w-0 flex-1 grid-cols-4 gap-2 sm:gap-4">
      {beats.map((b, i) => (
        <li
          key={b.label}
          style={{ "--at": `${b.start}ms`, "--dur": `${b.dur}ms` } as React.CSSProperties}
          className="min-w-0"
        >
          <span className="block h-[3px] overflow-hidden rounded-full bg-line">
            <span className="hv-rail-fill block h-full rounded-full bg-accent" />
          </span>
          <span className="hv-rail-label mt-2 flex gap-1.5 text-[11.5px] leading-tight sm:text-[12.5px]">
            <span className="font-mono tabular">{i + 1}</span>
            <span>{b.label}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function ChatPanel() {
  return (
    <div
      aria-hidden
      className="relative w-full overflow-hidden rounded-[18px] border border-line bg-surface shadow-2 sm:w-[78%] lg:w-[74%]"
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="grid size-9 place-items-center rounded-full bg-sunken text-[12px] font-semibold text-ink-2">
          AK
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[14px] font-semibold text-ink">Ayesha Khan</p>
          <p className="relative h-4 text-[12px] text-muted">
            <span className="typing-label absolute inset-0">typing…</span>
            <span className="online-label absolute inset-0">Instagram DM · 9:41 pm</span>
          </p>
        </div>
        <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          COD
        </span>
      </div>

      <div className="relative flex flex-col gap-2 bg-sunken/70 px-3.5 pb-14 pt-4 sm:pb-16 text-[13.5px] leading-snug sm:px-4">
        <Bubble step={1}>
          Salam! <mark style={{ "--m": 0 } as React.CSSProperties}>2 black lawn suits</mark> chahiye, size M. COD ho
          jayega?
        </Bubble>
        <Bubble step={2} outgoing>
          Ji bilkul. Rs 2,400 each + Rs 250 delivery.
        </Bubble>
        <Bubble step={3}>
          <mark style={{ "--m": 1 } as React.CSSProperties}>Ayesha Khan</mark>,{" "}
          <mark style={{ "--m": 2 } as React.CSSProperties}>House 14, Gali 3, Model Town</mark>,{" "}
          <mark style={{ "--m": 3 } as React.CSSProperties}>Lahore</mark>
        </Bubble>
        <Bubble step={4}>
          <mark style={{ "--m": 4 } as React.CSSProperties}>0301 2345678</mark> — kal tak mil jayega?
        </Bubble>

        <div className="scan pointer-events-none absolute inset-x-0 top-0 h-10" style={{ "--scan-h": "220px" } as React.CSSProperties}>
          <div className="h-full bg-linear-to-b from-transparent to-accent/15" />
          <div className="h-px bg-accent" />
        </div>
      </div>
    </div>
  );
}

function Bubble({ children, step, outgoing }: { children: React.ReactNode; step: number; outgoing?: boolean }) {
  return (
    <div
      data-step={step}
      className={
        outgoing
          ? "ml-auto max-w-[80%] rounded-[14px] rounded-br-[4px] bg-chat px-3 py-2 text-chat-ink"
          : "max-w-[86%] rounded-[14px] rounded-bl-[4px] border border-line bg-surface px-3 py-2 text-ink"
      }
    >
      {children}
      {outgoing ? (
        <CheckCheck className="ml-1.5 inline size-3.5 text-accent" />
      ) : null}
    </div>
  );
}

function Row({ i, label, children }: { i: number; label: string; children: React.ReactNode }) {
  return (
    <div
      data-fill
      style={{ "--f": i } as React.CSSProperties}
      className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-3 border-b border-dashed border-line py-2 last:border-b-0"
    >
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="min-w-0 text-[13.5px] text-ink">{children}</dd>
    </div>
  );
}

function OrderCard() {
  return (
    <div
      aria-hidden
      className="order-card relative z-10 -mt-10 ml-4 w-[calc(100%-1rem)] self-end rounded-[18px] border border-line bg-surface p-4 shadow-3 sm:-mt-12 sm:w-[64%] sm:p-5 lg:w-[60%]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink">PK-1042</span>
          <span className="hidden items-center gap-1 whitespace-nowrap rounded-full bg-sunken px-2 py-0.5 font-mono min-[420px]:inline-flex text-[10px] uppercase tracking-[0.1em] text-muted">
            <Sparkles className="size-3" />
            From chat
          </span>
        </div>
        <span className="relative inline-flex h-6 min-w-[124px] justify-end">
          <span className="status-swap-a absolute right-0 inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full bg-warn-soft px-2.5 text-[12px] font-medium text-warn">
            <span className="size-1.5 rounded-full bg-current" />
            Awaiting confirm
          </span>
          <span className="status-swap-b absolute right-0 inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-accent-soft px-2.5 text-[12px] font-medium text-accent-soft-ink">
            Pakka <Check className="size-3.5" strokeWidth={3} />
          </span>
        </span>
      </div>

      <dl className="mt-3">
        <Row i={0} label="Customer">
          Ayesha Khan <span className="font-mono text-[12px] text-muted tabular">· 0301-2345678</span>
        </Row>
        <Row i={1} label="Address">
          House 14, Gali 3, Model Town, <span className="font-medium">Lahore</span>
        </Row>
        <Row i={2} label="Items">
          <span className="flex justify-between gap-2">
            <span className="truncate">Black lawn suit (M) × 2</span>
            <span className="font-mono text-[12.5px] tabular">4,800</span>
          </span>
        </Row>
        <Row i={3} label="Total">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] text-muted">incl. Rs 250 delivery</span>
            <span className="font-mono text-[15px] font-semibold tabular">Rs 5,050</span>
          </span>
        </Row>
      </dl>

      <div data-fill style={{ "--f": 4 } as React.CSSProperties} className="mt-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-ok-soft px-2.5 text-[12px] font-medium text-ok">
          <ShieldCheck className="size-3.5" />
          Low risk <span className="font-mono text-[11px] opacity-80">18</span>
        </span>
        <span className="text-[12px] text-muted">First order · full address · valid number</span>
      </div>

      <div className="stamp pointer-events-none absolute -right-2 -top-7 rounded-[10px] border-2 border-accent bg-surface/90 px-3 py-1.5 text-accent shadow-1 backdrop-blur-sm sm:-right-5 sm:-top-9">
        <p className="font-mono text-[9.5px] font-semibold uppercase leading-none tracking-[0.18em]">
          Customer confirmed
        </p>
        <p className="mt-1 flex items-center gap-1 text-[18px] font-bold leading-none tracking-[-0.02em]">
          Pakka <Check className="size-4" strokeWidth={3.5} />
        </p>
      </div>
    </div>
  );
}
