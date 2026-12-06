import { Check, ClipboardPaste, Link2, Truck, X } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Container } from "./container";

function PasteMock() {
  return (
    <div className="rounded-[12px] border border-line bg-sunken p-3 font-mono text-[12px] leading-relaxed text-ink-2">
      <p>
        <span className="rounded bg-accent-soft px-1 text-accent-soft-ink">do suit</span> black M wala,{" "}
        <span className="rounded bg-accent-soft px-1 text-accent-soft-ink">h# 14 gali 3</span> model town lhr
      </p>
      <p className="mt-1">
        <span className="rounded bg-accent-soft px-1 text-accent-soft-ink">0301-2345678</span> rs 2400/- each
      </p>
    </div>
  );
}

function ConfirmMock() {
  return (
    <div className="rounded-[12px] border border-line bg-surface p-3">
      <p className="text-[12px] text-muted">Zara&rsquo;s Lawn Studio · PK-1042</p>
      <p className="mt-0.5 text-[14px] font-semibold text-ink">Kya yeh order pakka hai?</p>
      <div className="mt-3 flex gap-2">
        <span className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full bg-accent text-[12px] font-medium text-accent-ink">
          <Check aria-hidden className="size-3.5" /> Haan, pakka
        </span>
        <span className="inline-flex h-8 items-center justify-center gap-1 rounded-full border border-line-strong px-3 text-[12px] text-ink-2">
          <X aria-hidden className="size-3.5" /> Cancel
        </span>
      </div>
    </div>
  );
}

function ShipMock() {
  const rows = [
    { code: "PK-1042", name: "Ayesha K.", tone: "bg-accent-soft text-accent-soft-ink", label: "Pakka" },
    { code: "PK-1043", name: "Hina R.", tone: "bg-accent-soft text-accent-soft-ink", label: "Pakka" },
    { code: "PK-1044", name: "“Ali”", tone: "bg-danger-soft text-danger", label: "On hold" },
  ];
  return (
    <ul className="divide-y divide-line rounded-[12px] border border-line bg-surface">
      {rows.map((r) => (
        <li key={r.code} className="flex items-center gap-3 px-3 py-2 text-[12.5px]">
          <span className="font-mono text-[11px] text-muted">{r.code}</span>
          <span className="flex-1 text-ink">{r.name}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${r.tone}`}>{r.label}</span>
        </li>
      ))}
    </ul>
  );
}

const steps = [
  {
    n: "01",
    icon: ClipboardPaste,
    title: "Paste the chat",
    body: "Copy the whole conversation and paste it in. Pakka pulls out name, phone, city, address and items — Roman Urdu, English, or both in one line.",
    mock: <PasteMock />,
  },
  {
    n: "02",
    icon: Link2,
    title: "Send the confirm link",
    body: "One WhatsApp message with a link. Your customer taps “Haan, pakka order”, fixes their address, or cancels. No app, no login.",
    mock: <ConfirmMock />,
  },
  {
    n: "03",
    icon: Truck,
    title: "Ship only pakka orders",
    body: "Confirmed orders move to shipping. Silent or high-risk ones wait — so the parcel that would have come back never leaves your house.",
    mock: <ShipMock />,
  },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20 border-t border-line bg-surface py-20 lg:py-28">
      <Container>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2
              id="how-title"
              className="mt-4 max-w-[20ch] text-[clamp(32px,3.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.035em]"
            >
              Chat in. Pakka order out.
            </h2>
          </div>
          <p className="max-w-[28rem] text-[16px] leading-relaxed text-muted">
            Three steps, the same order every time. Most sellers do the first one in under a minute.
          </p>
        </div>

        <ol className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-6 xl:gap-10">
          <span aria-hidden className="absolute left-0 right-0 top-[19px] hidden h-px bg-line-strong md:block" />
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.n} className="relative flex flex-col">
                <div className="flex items-center gap-3">
                  <span className="relative grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-accent">
                    <Icon aria-hidden className="size-[18px]" />
                  </span>
                  <span className="bg-surface pr-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    Step {step.n}
                  </span>
                </div>
                <h3 className="mt-6 text-[21px] font-semibold tracking-[-0.02em] text-ink">{step.title}</h3>
                <p className="mt-2 max-w-[34ch] text-[15px] leading-relaxed text-muted">{step.body}</p>
                <div aria-hidden className="mt-6 md:mt-auto md:pt-6">
                  {step.mock}
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
