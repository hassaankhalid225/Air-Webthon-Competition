import type { ParsedOrder } from "@/app/app/capture/types";

export type HighlightField = "name" | "phone" | "city" | "address" | "item" | "price";

export const HIGHLIGHT_LABEL: Record<HighlightField, string> = {
  name: "Customer name",
  phone: "Phone",
  city: "City",
  address: "Address",
  item: "Item",
  price: "Price",
};

/** Order the marks appear in, matching the order the draft fields fill. */
const FIELD_ORDER: HighlightField[] = ["name", "phone", "address", "city", "item", "price"];

export type ChatSegment = { text: string; field: HighlightField | null; order: number };
export type ChatLine = { key: number; segments: ChatSegment[] };

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Flexible match for a literal: case-insensitive, any run of whitespace. */
function literalRe(value: string): RegExp | null {
  const v = value.trim();
  if (v.length < 2) return null;
  return new RegExp(v.split(/\s+/).map(escapeRe).join("\\s+"), "i");
}

function phoneRe(phone: string): RegExp | null {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "");
  if (digits.length !== 10) return null;
  return new RegExp(`(?:(?:\\+|00)?92[\\s.-]*|0)?${digits.split("").join("[\\s.\\-()]*")}`);
}

/** 4250 matches "4250" and "4,250". */
function priceRe(price: number): RegExp | null {
  if (!Number.isFinite(price) || price <= 0) return null;
  const s = String(Math.round(price));
  const groups: string[] = [];
  for (let end = s.length; end > 0; end -= 3) groups.unshift(s.slice(Math.max(0, end - 3), end));
  return new RegExp(`(?<![\\d,])${groups.join(",?")}(?![\\d,]*\\d)`);
}

function candidates(parsed: ParsedOrder): { field: HighlightField; res: RegExp[] }[] {
  const list: { field: HighlightField; res: RegExp[] }[] = [];
  const add = (field: HighlightField, ...res: (RegExp | null)[]) => {
    const clean = res.filter((r): r is RegExp => r !== null);
    if (clean.length) list.push({ field, res: clean });
  };

  add("name", literalRe(parsed.customerName));
  add("phone", phoneRe(parsed.phone));
  add("city", parsed.city ? new RegExp(`(?<![a-z])${escapeRe(parsed.city.trim())}(?![a-z])`, "i") : null);
  const address = literalRe(parsed.address);
  if (address) {
    // AI may tidy the address; fall back to its comma-separated parts.
    const parts = parsed.address
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p.length >= 4)
      .map(literalRe);
    add("address", address, ...parts);
  }
  for (const item of parsed.items) {
    // AI may reword the item; fall back to its first real word ("Hijab", "Abaya").
    const word = item.name.trim().split(/\s+/).find((w) => /^[a-z]{4,}$/i.test(w));
    add("item", literalRe(item.name), word ? new RegExp(`\\b${escapeRe(word)}\\b`, "i") : null);
    add("price", priceRe(item.price));
  }
  return list;
}

/**
 * Splits the chat into lines of text segments, tagging the parts the parser
 * extracted. Earlier fields win where matches overlap (e.g. the city inside the address).
 */
export function highlightChat(text: string, parsed: ParsedOrder | null): ChatLine[] {
  const owner = new Array<HighlightField | null>(text.length).fill(null);

  if (parsed) {
    const byField = candidates(parsed);
    // City is claimed before address so it reads as its own mark inside the address.
    const priority: HighlightField[] = ["phone", "name", "city", "address", "price", "item"];
    for (const field of priority) {
      for (const c of byField.filter((x) => x.field === field)) {
        for (const re of c.res) {
          const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
          let matched = false;
          for (const m of text.matchAll(g)) {
            const start = m.index ?? 0;
            const end = start + m[0].length;
            if (end <= start) continue;
            // The address may wrap the city (already its own mark); anything else must be free.
            let free = true;
            for (let i = start; i < end; i++) {
              const o = owner[i];
              if (o !== null && !(field === "address" && o === "city")) free = false;
            }
            if (!free) continue;
            for (let i = start; i < end; i++) if (owner[i] === null) owner[i] = field;
            matched = true;
            break;
          }
          // One hit is enough, except address parts, which each get marked.
          const isAddressPart = field === "address" && re !== c.res[0];
          if (matched && !isAddressPart) break;
        }
      }
    }
  }

  const lines: ChatLine[] = [];
  let offset = 0;
  let order = 0;
  for (const [lineIndex, raw] of text.split("\n").entries()) {
    const segments: ChatSegment[] = [];
    let current: ChatSegment | null = null;
    for (let i = 0; i < raw.length; i++) {
      const field = owner[offset + i];
      if (!current || current.field !== field) {
        current = { text: "", field, order: field ? order++ : 0 };
        segments.push(current);
      }
      current.text += raw[i];
    }
    offset += raw.length + 1;
    if (raw.trim()) lines.push({ key: lineIndex, segments });
  }

  // Re-number marks so they appear in field order (name, phone, address...).
  const marks = lines.flatMap((l) => l.segments.filter((s) => s.field !== null));
  marks
    .slice()
    .sort((a, b) => FIELD_ORDER.indexOf(a.field!) - FIELD_ORDER.indexOf(b.field!) || a.order - b.order)
    .forEach((s, i) => {
      s.order = i;
    });
  return lines;
}

export function countFound(parsed: ParsedOrder): { found: number; total: number } {
  const checks = [
    parsed.customerName.trim() !== "",
    parsed.phone.trim() !== "",
    parsed.city.trim() !== "",
    parsed.address.trim().length >= 10,
    parsed.items.length > 0,
    parsed.items.length > 0 && parsed.items.every((i) => i.price > 0),
  ];
  return { found: checks.filter(Boolean).length, total: checks.length };
}
