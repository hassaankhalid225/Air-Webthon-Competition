import { Container } from "./container";

const kinds = ["Lawn & pret", "Cosmetics", "Home bakers", "Handmade jewellery", "Kids wear", "Perfumes"];

export function AudienceStrip() {
  return (
    <div className="border-y border-line bg-surface">
      <Container className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:gap-8">
        <p className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          Made for shops that sell on Instagram, Facebook &amp; WhatsApp
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-ink-2 md:ml-auto">
          {kinds.map((k, i) => (
            <li key={k} className="flex items-center gap-5">
              {i > 0 ? <span aria-hidden className="hidden size-1 rounded-full bg-line-strong sm:block" /> : null}
              {k}
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}
