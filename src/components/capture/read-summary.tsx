import { ListChecks, Sparkles } from "lucide-react";
import type { ParsedOrder } from "@/app/app/capture/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { countFound } from "./highlight";

function confidenceCopy(c: number): { label: string; tone: "ok" | "warn" | "danger" } {
  if (c >= 0.8) return { label: "Strong read, just glance over it", tone: "ok" };
  if (c >= 0.5) return { label: "Check the highlighted gaps", tone: "warn" };
  return { label: "Thin chat, fill in the missing bits", tone: "danger" };
}

const barTone = { ok: "bg-accent", warn: "bg-warn", danger: "bg-danger" } as const;

/** Which engine read the chat and how sure it is. */
export function ReadSummary({ parsed, className }: { parsed: ParsedOrder; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, parsed.confidence)) * 100);
  const copy = confidenceCopy(parsed.confidence);
  const { found, total } = countFound(parsed);
  const engineLabel = parsed.engine === "ai" ? "Read by AI" : "Read by smart rules";

  return (
    <div className={cn("flex flex-col gap-2.5 px-4 py-3.5", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {parsed.engine === "ai" ? (
          <Badge tone="accent" title="Parsed with Claude">
            <Sparkles aria-hidden />
            AI
          </Badge>
        ) : (
          <Badge tone="neutral" title="Parsed with Pakka's Roman Urdu rules (no AI key set)">
            <ListChecks aria-hidden />
            Smart rules
          </Badge>
        )}
        <span className="text-[12.5px] text-muted">
          Found <span className="font-medium text-ink tabular">{found}</span> of {total} details
        </span>
        <span className="ml-auto font-mono text-[12px] font-medium text-ink tabular">{pct}%</span>
      </div>
      <div
        role="meter"
        aria-label={`${engineLabel} confidence`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}% confident. ${copy.label}`}
        className="h-1.5 overflow-hidden rounded-full bg-sunken"
      >
        <div
          className={cn("cap-meter h-full w-full rounded-full", barTone[copy.tone])}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      <p className="text-[12.5px] text-muted">{copy.label}</p>
    </div>
  );
}
