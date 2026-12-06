import { Eyebrow } from "@/components/ui/eyebrow";
import { Container } from "./container";

const ledger = [
  { label: "COD orders taken from chats", value: "60", note: "a normal week" },
  { label: "Refused at the door", value: "~15", note: "20–30% RTO is common for social COD" },
  { label: "Courier fee lost on each return", value: "Rs 250–400", note: "both ways, you pay" },
  { label: "Days that stock sits with the courier", value: "~7", note: "can't sell it meanwhile" },
  { label: "Hours copying chats into a register", value: "~10", note: "usually after midnight" },
];

export function Problem() {
  return (
    <section aria-labelledby="problem-title" className="py-20 lg:py-28">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-20">
        <div className="lg:pt-4">
          <Eyebrow>The COD tax</Eyebrow>
          <h2
            id="problem-title"
            className="mt-4 max-w-[16ch] text-[clamp(32px,3.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.035em]"
          >
            You pay the courier. The parcel comes back anyway.
          </h2>
          <p className="mt-6 max-w-[36rem] text-[16.5px] leading-relaxed text-ink-2">
            Cash on Delivery is how Pakistan buys online, and it&rsquo;s also how a home business bleeds money. A
            customer says &ldquo;haan bhej dein&rdquo; in a DM, forgets, and refuses the parcel. You lose the delivery
            charge, the stock is stuck for a week, and nobody wrote down that it was the same number as last month.
          </p>
          <p className="mt-4 max-w-[36rem] text-[16.5px] leading-relaxed text-ink-2">
            Pakka is built around one habit: <span className="font-semibold text-ink">don&rsquo;t ship until the customer
            has said pakka.</span>
          </p>
        </div>

        <figure className="relative">
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-2">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5 sm:px-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink">A typical week · home seller</p>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Illustrative</p>
            </div>
            <dl>
              {ledger.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-0.5 border-b border-dashed border-line px-5 py-4 sm:px-6"
                >
                  <dt className="text-[15px] text-ink">{row.label}</dt>
                  <dd className="row-span-2 text-right font-mono text-[clamp(18px,1.6vw,22px)] font-medium tabular text-ink">
                    {row.value}
                  </dd>
                  <dd className="text-[13px] text-muted">{row.note}</dd>
                </div>
              ))}
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-danger-soft px-5 py-5 sm:px-6">
                <dt className="text-[15px] font-semibold text-danger">Gone before the next sale</dt>
                <dd className="font-mono text-[clamp(24px,2.4vw,32px)] font-semibold tabular text-danger">
                  ≈ Rs 4,500<span className="text-[0.55em] font-medium"> / week</span>
                </dd>
              </div>
            </dl>
          </div>
          <figcaption className="mt-3 text-[12.5px] text-muted">
            15 returns × ~Rs 300 courier fee. Numbers describe a typical social seller, not Pakka users.
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
