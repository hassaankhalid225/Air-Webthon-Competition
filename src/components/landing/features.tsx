import { ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Container } from "./container";

const features = [
  {
    title: "Chat to order in seconds",
    body: "Understands how customers actually write: “do suit”, “2x”, “Rs 2,400/-”, “gali”, “mohalla”, 03xx and +92 numbers. You check the draft, fix anything, save.",
    tag: "Roman Urdu + English",
  },
  {
    title: "One-tap customer confirmation",
    body: "A small page with your shop name, the items and the total. Haan, pakka · address theek karein · cancel. Every tap lands on the order’s timeline.",
    tag: "No app for the customer",
  },
  {
    title: "Risk score before you ship",
    body: "Repeat refusers, half addresses, invalid numbers, unusually large COD. Every score comes with reasons you can read, not a black box.",
    tag: "Low · Medium · High",
  },
  {
    title: "A customer book that remembers",
    body: "Every phone number becomes a customer with their orders, returns and a trust badge. The next time “Ali” orders, you’ll know.",
    tag: "Per shop, private",
  },
  {
    title: "Owner and staff roles",
    body: "Staff capture orders and move them along. Only the owner deletes orders, sees revenue and manages the team.",
    tag: "Checked on the server",
  },
  {
    title: "“Rs saved” on your dashboard",
    body: "Every high-risk order cancelled before dispatch counts as a return you didn’t pay for. Watch the number grow week by week.",
    tag: "Your own numbers",
  },
];

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-20 py-20 lg:py-28">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>What&rsquo;s inside</Eyebrow>
          <h2
            id="features-title"
            className="mt-4 max-w-[14ch] text-[clamp(32px,3.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.035em]"
          >
            Small tools for a shop that runs on WhatsApp.
          </h2>
          <p className="mt-6 max-w-[30rem] text-[16px] leading-relaxed text-muted">
            No courier integrations to set up, no catalogue to upload. If you can copy a chat, you can use Pakka today.
          </p>
          <LinkButton href="/signup" variant="secondary" className="mt-8">
            Try it on today&rsquo;s orders <ArrowRight aria-hidden />
          </LinkButton>
        </div>

        <ol className="border-t border-line">
          {features.map((f, i) => (
            <li
              key={f.title}
              className="grid gap-x-8 gap-y-2 border-b border-line py-7 sm:grid-cols-[56px_minmax(0,1fr)_auto] sm:py-8"
            >
              <span className="font-mono text-[12px] text-accent tabular">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-ink">{f.title}</h3>
                <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-muted">{f.body}</p>
              </div>
              <span className="self-start whitespace-nowrap font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted sm:pt-1.5">
                {f.tag}
              </span>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
