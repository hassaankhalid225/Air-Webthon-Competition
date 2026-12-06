import { normalisePhone } from "./phone";

export type RiskBand = "low" | "medium" | "high";

export type RiskHistory = {
  /** Earlier orders for the same phone in this shop (excluding cancelled). */
  previousOrders: number;
  /** Earlier orders for the same phone that were returned / refused. */
  returned: number;
};

export type RiskInput = {
  phone: string | null | undefined;
  address: string | null | undefined;
  city: string | null | undefined;
  total: number;
  history: RiskHistory;
  /** Customer confirmed via the pakka link. */
  confirmedViaLink?: boolean;
};

export type RiskResult = { score: number; reasons: string[] };

export const RETURN_PENALTY = 40;
export const RETURN_PENALTY_CAP = 80;
export const HIGH_VALUE_THRESHOLD = 8000;
/** Average courier + handling cost of one refused COD parcel (PKR). */
export const RTO_COST_PKR = 350;

const ADDRESS_CUE =
  /\b(house|h\s?#|h\.?\s?no|hno|flat|apartment|apt|plot|street|st\.?|gali|mohalla|mohallah|muhalla|sector|block|phase|road|rd|lane|colony|town|scheme|society|chowk|bazar|bazaar|near|opposite|opp|plaza|tower|village|chak|\d+[-/]?[a-z]?\b)/i;

export function hasAddressCue(address: string): boolean {
  return ADDRESS_CUE.test(address);
}

/** Pure risk scorer. 0–29 low, 30–59 medium, 60+ high. */
export function scoreRisk(input: RiskInput): RiskResult {
  let score = 0;
  const reasons: string[] = [];

  const phone = normalisePhone(input.phone ?? "");
  if (!phone) {
    score += 30;
    reasons.push("Phone number is missing or not a valid Pakistani mobile (+30)");
  }

  const returned = Math.max(0, Math.floor(input.history.returned));
  if (returned > 0) {
    const pts = Math.min(returned * RETURN_PENALTY, RETURN_PENALTY_CAP);
    score += pts;
    reasons.push(
      `Refused / returned ${returned} earlier order${returned === 1 ? "" : "s"} (+${pts})`,
    );
  }

  const address = (input.address ?? "").trim();
  if (address.length < 15) {
    score += 20;
    reasons.push("Address is too short to deliver reliably (+20)");
  } else if (!hasAddressCue(address)) {
    score += 20;
    reasons.push("Address has no house / street / block details (+20)");
  }

  if (input.total > HIGH_VALUE_THRESHOLD) {
    score += 10;
    reasons.push(`High-value COD order over Rs ${HIGH_VALUE_THRESHOLD.toLocaleString("en-US")} (+10)`);
  }

  if (input.history.previousOrders <= 0) {
    score += 10;
    reasons.push("New customer, no order history (+10)");
  }

  if (input.confirmedViaLink) {
    score -= 30;
    reasons.push("Customer confirmed the order via pakka link (−30)");
  }

  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export function riskBand(score: number): RiskBand {
  if (score >= 60) return "high";
  if (score >= 30) return "medium";
  return "low";
}

export const RISK_BAND_RANGE: Record<RiskBand, { min: number; max: number }> = {
  low: { min: 0, max: 29 },
  medium: { min: 30, max: 59 },
  high: { min: 60, max: 100 },
};

export type CustomerTrust = "trusted" | "new" | "watch" | "risky";

/** Trust badge for a customer from their history. */
export function customerTrust(c: { orderCount: number; returnedCount: number; deliveredCount: number }): CustomerTrust {
  if (c.returnedCount >= 2) return "risky";
  if (c.returnedCount === 1) return "watch";
  if (c.deliveredCount >= 2) return "trusted";
  return "new";
}
