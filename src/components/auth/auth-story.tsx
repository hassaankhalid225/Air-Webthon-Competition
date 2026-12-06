import Link from "next/link";
import { Check } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { Eyebrow } from "@/components/ui/eyebrow";

const register = [
  { who: "Ayesha — Model Town", what: "2 lawn suits", amt: "4,800", state: "kept" },
  { who: "Bilal — Sector G-11", what: "Perfume set", amt: "3,200", state: "returned" },
  { who: "Hina — Gulshan", what: "Bridal clutch", amt: "6,500", state: "kept" },
  { who: "“Ali” — no address", what: "3 kurtas", amt: "7,900", state: "returned" },
] as const;

/** Brand side of the auth split: a seller's register page, and what Pakka changes about it. */
export function AuthStory() {
  return (
    <aside className="relative hidden overflow-hidden border-r border-line bg-sunken lg:flex lg:flex-col">
      <div aria-hidden className="ruled absolute inset-0 opacity-70" />
      <div aria-hidden className="absolute inset-y-0 left-[72px] w-px bg-danger/25" />

      <div className="relative flex flex-1 flex-col px-12 py-10 pl-[104px] xl:px-16 xl:pl-[112px]">
        <Link href="/" className="self-start rounded-md" aria-label="Pakka home">
          <Wordmark />
        </Link>

        <div className="mt-auto max-w-[480px]">
          <Eyebrow tone="accent">Why we built this</Eyebrow>
          <h2 className="mt-4 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink xl:text-[40px]">
            Every seller we met kept a register like this.
          </h2>
          <p className="mt-4 text-[15.5px] leading-relaxed text-ink-2">
            Orders copied from WhatsApp at midnight. No way to know if the customer meant it. And every refused
            parcel quietly eats Rs 300 of courier fee. Pakka copies the chat for you, asks the customer to say{" "}
            <span className="font-medium text-ink">&ldquo;haan, pakka&rdquo;</span> before you ship, and remembers who
            refused last time.
          </p>

          <ol className="mt-8 rounded-[var(--radius-card)] border border-line bg-surface/80 shadow-2 backdrop-blur-[2px]">
            {register.map((row, i) => (
              <li
                key={row.who}
                className="flex items-center gap-4 border-b border-line px-4 py-3 text-[13.5px] last:border-b-0"
              >
                <span className="w-5 font-mono text-[11px] text-faint">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className={row.state === "returned" ? "text-muted line-through decoration-danger/60" : "text-ink"}>
                    {row.who}
                  </span>
                  <span className="block text-[12px] text-muted">{row.what}</span>
                </span>
                <span className="font-mono text-[12.5px] tabular text-ink-2">Rs {row.amt}</span>
                {row.state === "returned" ? (
                  <span className="w-[112px] whitespace-nowrap text-right font-mono text-[10.5px] uppercase tracking-[0.1em] text-danger">
                    RTO · −Rs 300
                  </span>
                ) : (
                  <span className="inline-flex w-[112px] whitespace-nowrap items-center justify-end gap-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-accent">
                    Pakka <Check aria-hidden className="size-3" strokeWidth={3} />
                  </span>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            Sample register · two of four would have been caught
          </p>
        </div>
      </div>
    </aside>
  );
}
