import { CircleAlert, ShieldAlert, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { CustomerTrust } from "@/lib/risk";

export type TrustCounts = { orderCount: number; returnedCount: number; deliveredCount: number };

const META: Record<CustomerTrust, { label: string; tone: BadgeTone; icon: LucideIcon }> = {
  trusted: { label: "Trusted", tone: "ok", icon: ShieldCheck },
  new: { label: "New", tone: "neutral", icon: Sparkles },
  watch: { label: "Watch", tone: "warn", icon: CircleAlert },
  risky: { label: "Risky", tone: "danger", icon: ShieldAlert },
};

export function trustMeta(trust: CustomerTrust) {
  return META[trust];
}

export function TrustBadge({ trust, className }: { trust: CustomerTrust; className?: string }) {
  const { label, tone, icon: Icon } = META[trust];
  return (
    <Badge tone={tone} className={className}>
      <Icon aria-hidden />
      {label}
      <span className="sr-only"> customer</span>
    </Badge>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Plain-language reason for the badge plus what the seller should do before shipping. */
export function trustExplanation(trust: CustomerTrust, c: TrustCounts): { headline: string; advice: string } {
  switch (trust) {
    case "risky":
      return {
        headline: `${plural(c.returnedCount, "returned parcel", "returned parcels")} — ask for advance payment.`,
        advice:
          "This buyer has refused COD more than once. Take at least the delivery charges in advance (JazzCash / Easypaisa) before you ship again.",
      };
    case "watch":
      return {
        headline: "1 returned parcel — confirm before you dispatch.",
        advice:
          "One earlier parcel came back. Send the pakka link and wait for their confirmation, or call once before handing it to the courier.",
      };
    case "trusted":
      return {
        headline: `${plural(c.deliveredCount, "parcel", "parcels")} delivered, none returned — safe for COD.`,
        advice: "A repeat buyer who pays on delivery. No extra checks needed; ship as usual.",
      };
    case "new":
    default:
      return c.deliveredCount === 1
        ? {
            headline: "1 parcel delivered so far — one more and they're trusted.",
            advice: "Good start. Keep sending the pakka link until they have a couple of deliveries.",
          }
        : {
            headline: "No delivery history yet.",
            advice: "Send the pakka link and ship only after the customer confirms on it.",
          };
  }
}
