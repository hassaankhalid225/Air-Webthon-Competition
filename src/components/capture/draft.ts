import type { ParsedOrder } from "@/app/app/capture/types";

/** Editable draft kept as strings so half-typed values never get coerced away. */
export type DraftItem = { key: string; name: string; qty: string; price: string };

export type Draft = {
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  deliveryFee: string;
  items: DraftItem[];
};

export type DraftField = "customerName" | "phone" | "city" | "address" | "notes";

export const DEFAULT_DELIVERY_FEE = 200;

/** Cities offered as suggestions in the city field (free text is still allowed). */
export const CITY_SUGGESTIONS = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Hyderabad",
  "Gujranwala",
  "Sialkot",
  "Sargodha",
  "Bahawalpur",
  "Sukkur",
  "Abbottabad",
  "Mardan",
] as const;

let itemSeq = 0;
export function newItemKey(): string {
  itemSeq += 1;
  return `item-${itemSeq}`;
}

export function blankItem(): DraftItem {
  return { key: newItemKey(), name: "", qty: "1", price: "" };
}

export function emptyDraft(): Draft {
  return {
    customerName: "",
    phone: "",
    city: "",
    address: "",
    notes: "",
    deliveryFee: String(DEFAULT_DELIVERY_FEE),
    items: [blankItem()],
  };
}

export function draftFromParsed(p: ParsedOrder): Draft {
  const items: DraftItem[] = p.items.map((it) => ({
    key: newItemKey(),
    name: it.name,
    qty: String(Math.max(1, it.qty || 1)),
    // The parser returns 0 when the chat named no price: leave it blank so "price?" shows.
    price: it.price > 0 ? String(it.price) : "",
  }));
  return {
    customerName: p.customerName,
    phone: p.phone ? `${p.phone.slice(0, 4)}-${p.phone.slice(4)}` : "",
    city: p.city,
    address: p.address,
    notes: p.notes,
    deliveryFee: String(DEFAULT_DELIVERY_FEE),
    items: items.length ? items : [blankItem()],
  };
}

/** Whole, non-negative number from a draft string; NaN when empty or invalid. */
export function toWhole(value: string): number {
  const digits = value.replace(/[,\s]/g, "");
  if (!/^\d+$/.test(digits)) return Number.NaN;
  return Number.parseInt(digits, 10);
}

/** Keeps digits only, capped in length, for qty / price / fee inputs. */
export function digitsOnly(value: string, maxLength: number): string {
  return value.replace(/\D/g, "").slice(0, maxLength);
}

export function draftTotals(d: Draft): { subtotal: number; deliveryFee: number; total: number; missingPrices: number } {
  let subtotal = 0;
  let missingPrices = 0;
  for (const it of d.items) {
    const qty = toWhole(it.qty);
    const price = toWhole(it.price);
    if (!Number.isFinite(price) || price < 1) {
      if (it.name.trim()) missingPrices += 1;
      continue;
    }
    subtotal += (Number.isFinite(qty) && qty > 0 ? qty : 1) * price;
  }
  const fee = toWhole(d.deliveryFee);
  const deliveryFee = Number.isFinite(fee) ? fee : 0;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee, missingPrices };
}

/** The object the shared orderFormSchema validates (same shape the server reads). */
export function draftToFormInput(d: Draft, rawChat: string | null) {
  return {
    customerName: d.customerName,
    phone: d.phone,
    city: d.city,
    address: d.address,
    // Rows are sent as-is so "items.N.*" errors line up with the rows on screen.
    items: d.items.map((it) => ({ name: it.name, qty: it.qty || "1", price: it.price })),
    deliveryFee: d.deliveryFee === "" ? "0" : d.deliveryFee,
    notes: d.notes,
    rawChat: rawChat ?? "",
    source: rawChat ? "chat" : "manual",
  };
}
