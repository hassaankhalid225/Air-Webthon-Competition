/**
 * Turns a messy WhatsApp / DM order chat (Roman Urdu + English) into a structured draft.
 * Server-side only: reads ANTHROPIC_API_KEY. Import only from server actions / route handlers.
 */
import { z } from "zod";
import { normalisePhone } from "./phone";

export type ParsedItem = { name: string; qty: number; price: number };

export type ParsedOrder = {
  /** Empty string when not found. */
  customerName: string;
  /** Normalised "03XXXXXXXXX", or empty string when not found. */
  phone: string;
  city: string;
  address: string;
  /** price is 0 when the chat did not mention one. */
  items: ParsedItem[];
  notes: string;
  confidence: number;
  engine: "ai" | "rules";
};

/* ------------------------------------------------------------------ */
/* Reference data                                                     */
/* ------------------------------------------------------------------ */

const CITIES: { name: string; aliases: string[] }[] = [
  { name: "Karachi", aliases: ["karachi", "khi", "krachi"] },
  { name: "Lahore", aliases: ["lahore", "lhr", "lahor"] },
  { name: "Islamabad", aliases: ["islamabad", "isb", "isl", "islambad"] },
  { name: "Rawalpindi", aliases: ["rawalpindi", "pindi", "rwp", "rawal pindi"] },
  { name: "Faisalabad", aliases: ["faisalabad", "fsd", "faislabad", "lyallpur"] },
  { name: "Multan", aliases: ["multan", "mltn"] },
  { name: "Peshawar", aliases: ["peshawar", "pesh", "pshawar"] },
  { name: "Quetta", aliases: ["quetta", "queta"] },
  { name: "Hyderabad", aliases: ["hyderabad", "hyd"] },
  { name: "Gujranwala", aliases: ["gujranwala", "grw"] },
  { name: "Sialkot", aliases: ["sialkot", "skt"] },
  { name: "Sargodha", aliases: ["sargodha"] },
  { name: "Bahawalpur", aliases: ["bahawalpur", "bwp"] },
  { name: "Sukkur", aliases: ["sukkur"] },
  { name: "Larkana", aliases: ["larkana"] },
  { name: "Sheikhupura", aliases: ["sheikhupura", "shekhupura"] },
  { name: "Gujrat", aliases: ["gujrat"] },
  { name: "Sahiwal", aliases: ["sahiwal"] },
  { name: "Okara", aliases: ["okara"] },
  { name: "Kasur", aliases: ["kasur", "qasur"] },
  { name: "Rahim Yar Khan", aliases: ["rahim yar khan", "rahimyar khan", "ryk"] },
  { name: "Dera Ghazi Khan", aliases: ["dera ghazi khan", "dg khan", "d.g. khan", "d.g khan"] },
  { name: "Dera Ismail Khan", aliases: ["dera ismail khan", "di khan", "d.i. khan", "d.i khan"] },
  { name: "Mardan", aliases: ["mardan"] },
  { name: "Abbottabad", aliases: ["abbottabad", "abbotabad", "atd"] },
  { name: "Mirpur", aliases: ["mirpur"] },
  { name: "Muzaffarabad", aliases: ["muzaffarabad", "muzafarabad"] },
  { name: "Jhelum", aliases: ["jhelum"] },
  { name: "Chiniot", aliases: ["chiniot"] },
  { name: "Jhang", aliases: ["jhang"] },
  { name: "Wah Cantt", aliases: ["wah cantt", "wah cant", "wah"] },
  { name: "Taxila", aliases: ["taxila"] },
  { name: "Gujar Khan", aliases: ["gujar khan"] },
  { name: "Nawabshah", aliases: ["nawabshah", "shaheed benazirabad"] },
  { name: "Mirpur Khas", aliases: ["mirpur khas", "mirpurkhas"] },
  { name: "Swat", aliases: ["swat", "mingora"] },
  { name: "Gilgit", aliases: ["gilgit"] },
  { name: "Skardu", aliases: ["skardu"] },
  { name: "Hafizabad", aliases: ["hafizabad"] },
  { name: "Mandi Bahauddin", aliases: ["mandi bahauddin", "mandi bahaudin", "mbdin"] },
  { name: "Vehari", aliases: ["vehari"] },
  { name: "Khanewal", aliases: ["khanewal"] },
  { name: "Attock", aliases: ["attock"] },
  { name: "Chakwal", aliases: ["chakwal"] },
];

/** Well-known neighbourhoods that imply a city. Checked only when no explicit city is named. */
const AREA_HINTS: { re: RegExp; city: string }[] = [
  { re: /\b[defghi]-?\s?\d{1,2}(?:\s?\/\s?\d)?\b/i, city: "Islamabad" },
  { re: /\b(bahria enclave|bani gala|blue area|chak shahzad|pwd|gulberg green|b-?17)\b/i, city: "Islamabad" },
  { re: /\b(saddar rwp|satellite town|chaklala|westridge|bahria town phase [1-8]\b|adiala|peshawar road)\b/i, city: "Rawalpindi" },
  {
    re: /\b(dha|defen[cs]e|gulberg|johar town|model town|wapda town|iqbal town|allama iqbal town|garden town|faisal town|township|cantt|bahria town|valencia|state life|samanabad|shadman|ichhra|anarkali|raiwind|thokar|sabzazar|green town|cavalry ground|askari)\b/i,
    city: "Lahore",
  },
  {
    re: /\b(clifton|gulshan(?:-e-iqbal)?|gulistan(?:-e-)?jauhar|jauhar|nazimabad|north nazimabad|pechs|bahadurabad|korangi|malir|saddar|tariq road|federal b area|fb area|defence view|scheme 33|shah faisal|landhi|orangi|lyari|kda)\b/i,
    city: "Karachi",
  },
  { re: /\b(susan road|peoples colony|madina town|d ground|jinnah colony|satiana road|canal road fsd)\b/i, city: "Faisalabad" },
  { re: /\b(bosan road|gulgasht|shah rukn|cantt multan|new multan|mumtazabad)\b/i, city: "Multan" },
  { re: /\b(hayatabad|university town|board bazar|ring road peshawar)\b/i, city: "Peshawar" },
];

const ADDRESS_CUE =
  /\b(house|hous|h\s?#|h\.?\s?no\.?|hno|ghar|flat|apartment|apt|plot|street|st\.?|gali|mohalla|mohallah|muhalla|sector|block|phase|road|rd|lane|colony|town|scheme|society|chowk|bazar|bazaar|near|nazdeek|opposite|opp|plaza|tower|village|chak|address|pata|dha|gulberg|cantt)\b|\b[defghi]-\d{1,2}\b/i;

const PRODUCT_WORDS = [
  "suit", "suits", "lawn", "chiffon", "dupatta", "duppata", "dupata", "shirt", "shirts", "kurta", "kurti",
  "kurtis", "shalwar", "salwar", "trouser", "trousers", "pajama", "frock", "frocks", "abaya", "abayas",
  "dupattay", "dupatte", "scarf", "scarves", "hijab", "hijabs", "stole", "shawl", "shawls", "bag", "bags", "purse", "clutch",
  "pouch", "shoes", "shoe", "sandal", "sandals", "heels", "khussa", "jhumka", "jhumkay", "jhumke",
  "earring", "earrings", "bangles", "bangle", "choori", "chooriyan", "necklace", "ring", "rings",
  "bracelet", "watch", "cream", "serum", "lipstick", "lipsticks", "foundation", "perfume", "attar",
  "lotion", "soap", "shampoo", "oil", "facewash", "mehndi", "cake", "cakes", "brownie", "brownies",
  "cupcake", "cupcakes", "cookies", "cookie", "jar", "candle", "candles", "khaddar", "linen", "karandi",
  "organza", "silk", "velvet", "cotton", "embroidered", "unstitched", "stitched", "pret", "kameez",
  "set", "sets", "piece", "jewellery", "jewelry", "tops", "top", "jeans", "tights", "socks",
];
const PRODUCT_RE = new RegExp(`\\b(${PRODUCT_WORDS.join("|")})\\b`, "i");

const NUMBER_WORDS: Record<string, number> = {
  ek: 1, aik: 1, one: 1, a: 1, an: 1, single: 1,
  do: 2, two: 2, pair: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4,
  panch: 5, paanch: 5, five: 5, chay: 6, che: 6, six: 6,
};

const GREETING_RE =
  /\b(assalam[\s-]?o[\s-]?alaikum|assalamualaikum|asalam[\s-]?o[\s-]?alaikum|aslam o alaikum|salam|salaam|aoa|a\.o\.a|hi+|hello|helo|hey|dear|sis|baji|api|bhai|madam|mam|ma'am|jazakallah|jazak allah|shukriya|thanks|thank you|thx)\b[,!.]*/gi;

const FILLER_RE =
  /\b(mujhe|mjhe|muje|mujhy|hame|hamein|humein|mera|meri|mere|ye|yeh|yah|wo|woh|wala|wali|wale|waala|chahiye|chahye|chaiye|chahiyay|chahie|chahiye\s+tha|chahte|chahti|hai|hain|he|tha|please|plz|pls|kindly|i\s+want|i\s+need|want|need|order|krna|karna|karni|kar\s+dein|kar\s+do|kr\s+dein|de\s+do|dedo|bhej\s+do|bhejo|bhej\s+dein|send|book|aur|and|bhi|also|mein|me|main|ka|ki|ke|ko|for|my|the|is|of|walay|dena|deni|chaye|available|availble|stock|milega|milegi|sakta|sakti|bhej|dein)\b/gi;

/* ------------------------------------------------------------------ */
/* Heuristic parser                                                   */
/* ------------------------------------------------------------------ */

function cleanSpaces(s: string): string {
  return s.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((w) => (w.length <= 1 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

function capitalise(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function toInt(s: string): number {
  return Number.parseInt(s.replace(/[,\s]/g, ""), 10);
}

type PhoneMatch = { phone: string; raw: string; index: number };

function findPhones(text: string): PhoneMatch[] {
  const out: PhoneMatch[] = [];
  // Bounded by non-digits so "Rs 4500\n0300 1234567" is not read as "00 0300…"; separators stay on one line.
  const re =
    /(?<!\d)(?:(?:\+|00)?(?:92)?[ \t.-]?\(?0?3\d{2}\)?[ \t.-]?\d{3}[ \t.-]?\d{4}|(?:\+|00)?(?:92)?[ \t.-]?0?3\d{2}[ \t.-]?\d{7})(?!\d)/g;
  for (const m of text.matchAll(re)) {
    const phone = normalisePhone(m[0]);
    if (phone && !out.some((p) => p.phone === phone)) {
      out.push({ phone, raw: m[0].trim(), index: m.index ?? 0 });
    }
  }
  return out;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findCity(text: string): { city: string; index: number } | null {
  let best: { city: string; index: number } | null = null;
  for (const c of CITIES) {
    for (const alias of c.aliases) {
      // Short aliases (isb, lhr, wah...) must be whole words; avoid matching inside other words.
      const re = new RegExp(`(?<![a-z])${escapeRe(alias)}(?![a-z])`, "i");
      const m = re.exec(text);
      if (m && (best === null || m.index > best.index)) {
        // Prefer the last explicit mention: cities usually close the address.
        best = { city: c.name, index: m.index };
      }
    }
  }
  if (best) return best;
  for (const hint of AREA_HINTS) {
    const m = hint.re.exec(text);
    if (m) return { city: hint.city, index: m.index };
  }
  return null;
}

const NAME_LABEL_RE =
  /(?:\b(?:customer\s+)?name|\bnaam|\bnam|\bmera\s+naam|\bmeri\s+naam|\bmy\s+name\s+is|\bmy\s+name|\bthis\s+is|\bi\s+am|\bi'm|\bmain|\bme)\b\s*(?:is|hai|he|:|-|=)?\s*[:\-=]?\s*([A-Za-z][A-Za-z.'\s]{1,48})/i;

const NAME_STOP =
  /\b(hoon|hun|hu|here|bol\s+rahi|bol\s+raha|hai|hain|he|and|aur|phone|ph|cell|mobile|mob|number|no|num|contact|address|add|pata|house|h|city|from|se|ka|ki|ke|wala|wali|order|whatsapp|wa|chahiye|mujhe|ye|yeh|plz|please|price|total)\b.*$/i;

/** First words that follow "this is" / "main" / "I am" without being a name ("this is urgent"). */
const NOT_NAME_RE =
  /^(urgent|available|ok|okay|fine|good|great|my|the|a|an|for|from|here|interested|looking|ready|not|sure|done|very|so|also|just|abhi|yahan|wahan|ghar|bohat|bht|bahut|order|ordering|asking|kal|aaj|home|office|out|sorry|confirm|confirmed)\b/i;

function cleanName(raw: string): string {
  // Stop at the first comma / digit / sentence end ("Hira. velvet shawl"), keeping initials like "M. Ali".
  const cut = raw.split(/[,\n\r;|0-9+!?]|(?<=[A-Za-z]{3})\.\s/)[0] ?? "";
  const stopped = cut.replace(NAME_STOP, "");
  const words = cleanSpaces(stopped.replace(/[^A-Za-z.'\s]/g, " ")).split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 4) return "";
  const name = words.join(" ");
  if (name.length < 3 || PRODUCT_RE.test(name) || NOT_NAME_RE.test(name)) return "";
  return titleCase(name);
}

function looksLikeName(line: string): boolean {
  const t = line.trim().replace(/^[-*•>\s]+/, "").replace(/[.,:;]+$/, "");
  if (!t || t.length > 40) return false;
  if (/\d/.test(t)) return false;
  if (ADDRESS_CUE.test(t) || PRODUCT_RE.test(t)) return false;
  const words = t.split(/\s+/);
  if (words.length < 1 || words.length > 4) return false;
  if (findCity(t)) return false;
  const low = t.toLowerCase();
  if (/\b(hai|hain|ji|haan|nahi|kya|kab|kitna|kitni|kitne|price|cod|delivery|thanks|shukriya|ok|okay|please|plz)\b/.test(low)) return false;
  if (GREETING_RE.test(t)) {
    GREETING_RE.lastIndex = 0;
    return false;
  }
  GREETING_RE.lastIndex = 0;
  return words.every((w) => /^[A-Za-z][A-Za-z.']*$/.test(w));
}

function isCapitalised(line: string): boolean {
  const words = line.trim().replace(/[.,:;]+$/, "").split(/\s+/);
  return words.length >= 1 && words.length <= 3 && words.every((w) => /^[A-Z]/.test(w));
}

function findName(text: string, phones: PhoneMatch[]): string {
  const labelled = NAME_LABEL_RE.exec(text);
  if (labelled) {
    const n = cleanName(labelled[1]);
    if (n) return n;
  }
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  // A short alphabetic line right before the phone line.
  if (phones.length) {
    const phoneLineIdx = lines.findIndex((l) => l.includes(phones[0].raw));
    if (phoneLineIdx > 0 && looksLikeName(lines[phoneLineIdx - 1])) {
      return titleCase(lines[phoneLineIdx - 1].replace(/[.,:;]+$/, ""));
    }
    // "Ayesha Tariq, 0321..." on the same line
    if (phoneLineIdx >= 0) {
      const before = lines[phoneLineIdx].slice(0, lines[phoneLineIdx].indexOf(phones[0].raw));
      const parts = before.split(/[,;|-]/).map((p) => p.trim()).filter(Boolean);
      const last = parts[parts.length - 1];
      if (last && looksLikeName(last)) return titleCase(last);
      // "0345 1112223 Hina Shah" — name right after the number
      const line = lines[phoneLineIdx];
      const after = line.slice(line.indexOf(phones[0].raw) + phones[0].raw.length);
      const firstPart = after.split(/[,;|]/)[0]?.trim() ?? "";
      if (firstPart && looksLikeName(firstPart)) return titleCase(firstPart.replace(/[.,:;]+$/, ""));
    }
    // A short line of capitalised words right after the phone line: "0300 1234567\nAmna".
    const next = phoneLineIdx >= 0 ? lines[phoneLineIdx + 1] : undefined;
    if (next && looksLikeName(next) && isCapitalised(next)) return titleCase(next.replace(/[.,:;]+$/, ""));
  }
  // Any standalone name-looking line.
  const standalone = lines.find((l) => looksLikeName(l) && l.split(/\s+/).length >= 2);
  return standalone ? titleCase(standalone.replace(/[.,:;]+$/, "")) : "";
}

/** Splits into sentence-ish segments: lines, then ". " / "? " / "! " followed by a capital or digit. */
function segments(text: string): string[] {
  return text
    .split(/\r?\n/)
    .flatMap((line) => line.split(/(?<=[?!])\s+|(?<=[A-Za-z]{3}\.|\d{4,}\.)\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

/** "Sana Flat 3" -> "Flat 3" when the customer's name opens an address fragment. */
function stripLeadingName(part: string, name: string): string {
  if (!name) return part;
  const low = part.toLowerCase();
  const n = name.toLowerCase();
  if (low === n) return "";
  if (low.startsWith(`${n} `)) return part.slice(name.length).trim();
  return part;
}

const QUESTION_RE =
  /\?|\b(kitna|kitni|kitne|kab|kaise|kese|kya|price|rate|total|delivery charges|available|stock|cod hoga|bata|batain|batayen)\b/i;

function findAddress(text: string, phones: PhoneMatch[], name: string): string {
  // Explicit label wins: "Address: ...", "Pata: ..."
  const label = /\b(?:address|add|pata|adress|addres|delivery address)\s*[:\-=]\s*(.+)/i.exec(text);
  if (label) {
    let a = label[1];
    for (const p of phones) a = a.replace(p.raw, " ");
    a = cleanSpaces(a.replace(/^[,\s]+|[,\s]+$/g, ""));
    if (a.length >= 6) return a.replace(/[.,]+$/, "");
  }

  const segs = segments(text);
  let best = "";
  for (const seg of segs) {
    if (!ADDRESS_CUE.test(seg)) continue;
    const parts = seg.split(/,|;|\|/).map((p) => p.trim()).filter(Boolean);
    const startIdx = parts.findIndex((p) => ADDRESS_CUE.test(p) && !PRODUCT_RE.test(p));
    if (startIdx < 0) continue;
    const kept: string[] = [];
    for (let i = startIdx; i < parts.length; i++) {
      let p = parts[i];
      for (const ph of phones) p = p.replace(ph.raw, " ");
      p = p.replace(/\b(?:address|pata)\s*[:\-=]?/i, " ");
      p = stripLeadingName(cleanSpaces(p), name);
      if (!p) continue;
      if (i > startIdx && (QUESTION_RE.test(p) || (PRODUCT_RE.test(p) && !ADDRESS_CUE.test(p)))) break;
      kept.push(p);
    }
    const candidate = cleanSpaces(kept.join(", ")).replace(/[.,]+$/, "");
    if (candidate.length > best.length) best = candidate;
  }
  if (best) return best;

  // Fallback: line right after the phone line if it is long and not a product line.
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (phones.length) {
    const idx = lines.findIndex((l) => l.includes(phones[0].raw));
    const next = idx >= 0 ? lines[idx + 1] : undefined;
    if (next && next.length >= 10 && !PRODUCT_RE.test(next)) return stripLeadingName(next, name).replace(/[.,]+$/, "");
  }
  return "";
}

/** Each pattern captures the amount in group 1; `scale` multiplies it ("4.5k" -> 4500). */
const PRICE_PATTERNS: { re: RegExp; scale?: number }[] = [
  // "4.5k", "Rs 4k", "12 K" — thousands shorthand
  { re: /(?:(?:rs\.?|pkr|@)\s*)?(?<![\d.])(\d{1,3}(?:\.\d{1,2})?)\s?k\b(?:\s*(?:wala|wali|wale)\b)?/i, scale: 1000 },
  // "4 hazar", "5 hazaar"
  { re: /(?<![\d.])(\d{1,3}(?:\.\d)?)\s*(?:hazar|hazaar|hazzar|hzr)\b/i, scale: 1000 },
  // Unit price: "350 each", "1200 per piece", "950/pc", "800 ka ek"
  { re: /(\d[\d,]{1,8})\s*(?:\/-\s*)?(?:each|per\s+(?:piece|pc|pcs|item|suit|unit|set|jar|box)|\/\s*(?:piece|pc|pcs|item|unit)\b|ka\s+ek|ki\s+ek|har\s+ek)/i },
  { re: /(?:rs\.?|pkr|rupees?|rupay|rupaye)\s*[:\-=]?\s*(\d[\d,]{1,8})/i },
  { re: /(\d[\d,]{1,8})\s*(?:\/-|rs\b|pkr\b|rupees?\b|rupay\b|rupaye\b|wala\b|wali\b|wale\b)/i },
  { re: /(?:@|=|price\s*[:\-=]?|rate\s*[:\-=]?)\s*(?:rs\.?\s*)?(\d[\d,]{1,8})/i },
  { re: /(?:^|\s)[-–]\s*(\d[\d,]{2,8})\b/ },
];

function extractPrice(s: string): { price: number; rest: string } | null {
  for (const { re, scale } of PRICE_PATTERNS) {
    const m = re.exec(s);
    if (m) {
      const price = scale ? Math.round(Number.parseFloat(m[1]) * scale) : toInt(m[1]);
      if (price >= 50 && price <= 1_000_000) {
        return { price, rest: s.replace(m[0], " ") };
      }
    }
  }
  return null;
}

function extractQty(s: string): { qty: number; rest: string } {
  const patterns: RegExp[] = [
    /\b(\d{1,2})\s*x\b/i,
    /\bx\s*(\d{1,2})\b/i,
    /\bqty\s*[:=\-]?\s*(\d{1,2})\b/i,
    /\b(\d{1,2})\s*(?:pcs|nos|adad|qty)\b/i,
    /^(\d{1,2})\s+(?!pc\b|pcs?\b|piece\b|pieces\b|\d)(?=[a-z])/i,
    /\b(\d{1,2})\s+(?=(?:suits|shirts|kurtis|dupattas|bags|frocks|sets|jars|cakes|pairs|abayas|scarves|shawls|rings|bangles|earrings|lipsticks|candles|cupcakes|brownies|cookies)\b)/i,
  ];
  for (const re of patterns) {
    const m = re.exec(s);
    if (m) {
      const q = toInt(m[1]);
      if (q >= 1 && q <= 99) return { qty: q, rest: s.replace(m[0], " ") };
    }
  }
  // Number words right before a product word: "ek chiffon dupatta", "do suit"
  const wordRe = new RegExp(
    `\\b(${Object.keys(NUMBER_WORDS).join("|")})\\s+(?:[a-z]+\\s+){0,2}?(?=(?:${PRODUCT_WORDS.join("|")})\\b)`,
    "i",
  );
  const w = wordRe.exec(s);
  // "bhej do lawn suit" / "de do" is an imperative, not "two".
  const imperative = w && /^do$/i.test(w[1]) && /\b(?:bhej|de|kar|kr|dikha|bata|send|rakh|confirm)\s*$/i.test(s.slice(0, w.index));
  if (w && !imperative) {
    const q = NUMBER_WORDS[w[1].toLowerCase()] ?? 1;
    const rest = s.slice(0, w.index) + s.slice(w.index).replace(new RegExp(`^${w[1]}\\s+`, "i"), "");
    return { qty: q, rest };
  }
  return { qty: 1, rest: s };
}

function cleanItemName(s: string): string {
  let t = s.replace(GREETING_RE, " ");
  GREETING_RE.lastIndex = 0;
  t = t.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, " ");
  t = t.replace(FILLER_RE, " ");
  t = t.replace(/[!?:;=@]+/g, " ").replace(/\s+[-–]\s*$/, " ");
  t = cleanSpaces(t).replace(/^[,.\-–\s]+|[,.\-–\s]+$/g, "");
  return capitalise(t).slice(0, 120);
}

function findItems(
  text: string,
  exclude: string[],
): { items: ParsedItem[]; orphanPrices: number[] } {
  const items: ParsedItem[] = [];
  const orphanPrices: number[] = [];
  for (const seg of segments(text)) {
    let s = seg;
    for (const ex of exclude) if (ex) s = s.split(ex).join(" ");
    // "Rs 4,250" / "1,25,000": drop digit-group commas before splitting items on commas.
    s = s.replace(/\d{1,3}(?:,\d{2,3})*,\d{3}(?!\d)/g, (m) => m.replace(/,/g, ""));
    const fragments = s
      .split(/,|;|\+|&|\baur\b|\band\b|\bor\b(?=\s+(?:ek|aik|do|teen|\d))|\bsath\s+(?:mein|me)\b/i)
      .map((f) => f.trim())
      .filter(Boolean);
    for (const frag of fragments) {
      if (ADDRESS_CUE.test(frag) && !PRODUCT_RE.test(frag)) continue;
      if (NAME_LABEL_RE.test(frag) && !PRODUCT_RE.test(frag)) continue;
      let priced = extractPrice(frag);
      if (!PRODUCT_RE.test(frag)) {
        if (priced) orphanPrices.push(priced.price);
        continue;
      }
      if (!priced) {
        // Bare trailing amount on a product line: "glass bangles 650"
        const tail = /\s(\d{3,7})\s*[.!]?$/.exec(frag);
        const amount = tail ? toInt(tail[1]) : 0;
        if (tail && amount >= 100) priced = { price: amount, rest: frag.slice(0, tail.index) };
      }
      const afterPrice = priced ? priced.rest : frag;
      const { qty, rest } = extractQty(afterPrice);
      const name = cleanItemName(rest);
      if (name.length < 3) continue;
      items.push({ name, qty, price: priced?.price ?? 0 });
    }
  }
  return { items, orphanPrices };
}

const NOTE_RE =
  /\b(size|colou?r|rang|jaldi|urgent|asap|gift|deliver(?:y)?\s+(?:kal|aaj|before|by|after)|kal\s+tak|evening|subah|shaam|sham|raat|call\s+kar|call\s+before|ring\s+kar|gate|guard|office\s+time|small|medium|large|xl|xxl|length|lambai|stitch)\b/i;

function findNotes(text: string, used: string[]): string {
  const notes = segments(text).filter((seg) => {
    if (!NOTE_RE.test(seg)) return false;
    return !used.some((u) => u && seg.includes(u));
  });
  return cleanSpaces(notes.join(" ")).slice(0, 500);
}

export function parseChatRules(text: string): ParsedOrder {
  const input = text.replace(/[–—]/g, "-").replace(/ /g, " ").slice(0, 10_000);
  const phones = findPhones(input);
  const phone = phones[0]?.phone ?? "";
  const customerName = findName(input, phones);
  const address = findAddress(input, phones, customerName);
  const cityHit = findCity(address) ?? findCity(input);
  const city = cityHit?.city ?? "";

  const nameLabel = NAME_LABEL_RE.exec(input)?.[0] ?? "";
  const { items, orphanPrices } = findItems(input, [
    ...phones.map((p) => p.raw),
    address,
    nameLabel && customerName ? nameLabel : "",
  ]);
  // Prices mentioned separately ("3450 wala", "Rs 1200") fill items that have none, in order.
  for (const item of items) {
    if (item.price === 0 && orphanPrices.length) item.price = orphanPrices.shift() ?? 0;
  }

  const notes = findNotes(input, [address]);

  let confidence = 0;
  if (customerName) confidence += 0.2;
  if (phone) confidence += 0.25;
  if (city) confidence += 0.15;
  if (address.length >= 10) confidence += 0.2;
  if (items.length) confidence += 0.1;
  if (items.length && items.every((i) => i.price > 0)) confidence += 0.1;

  return {
    customerName,
    phone,
    city,
    address,
    items,
    notes,
    confidence: Math.round(confidence * 100) / 100,
    engine: "rules",
  };
}

/* ------------------------------------------------------------------ */
/* AI path (Anthropic Messages API)                                    */
/* ------------------------------------------------------------------ */

const aiSchema = z.object({
  customerName: z.string().max(120).catch(""),
  phone: z.string().max(40).catch(""),
  city: z.string().max(80).catch(""),
  address: z.string().max(400).catch(""),
  items: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        qty: z.coerce.number().int().min(1).max(99).catch(1),
        price: z.coerce.number().int().min(0).max(1_000_000).catch(0),
      }),
    )
    .max(30)
    .catch([]),
  notes: z.string().max(1000).catch(""),
  confidence: z.coerce.number().min(0).max(1).catch(0.8),
});

const SYSTEM_PROMPT = `You extract Cash-on-Delivery orders for Pakistani online sellers from WhatsApp/Instagram chats written in Roman Urdu, Urdu and English.
Return ONLY a JSON object, no prose, no code fences, with exactly these keys:
{"customerName": string, "phone": string, "city": string, "address": string, "items": [{"name": string, "qty": integer, "price": integer}], "notes": string, "confidence": number}
Rules:
- phone: the customer's Pakistani mobile as written (e.g. 0321-4567890). Empty string if none.
- city: proper English city name (e.g. Lahore, Karachi, Islamabad). Infer from well-known areas (G-11 = Islamabad, DHA/Gulberg/Johar Town = Lahore, Clifton/Gulshan = Karachi) only when no city is written.
- address: the full delivery address without the phone number and without the city if it is the final word.
- items: each product requested. "2 piece"/"3pc" describes a suit type and is part of the name, not quantity. price is the unit price in PKR as an integer; use 0 if no price is mentioned for that item. Do not invent prices.
- name: the customer's name as given; Title Case. Empty string if not stated.
- notes: delivery instructions, size, colour or timing requests; empty string if none.
- confidence: 0 to 1, how complete and unambiguous the order is.`;

async function parseChatAI(text: string, apiKey: string): Promise<ParsedOrder | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
        max_tokens: 800,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: `Chat:\n"""\n${text.slice(0, 6000)}\n"""` }],
      }),
    });
    if (!res.ok) {
      console.warn(`[parse-chat] AI request failed with HTTP ${res.status}; using rules.`);
      return null;
    }
    const body = (await res.json()) as { content?: { type?: string; text?: string }[] };
    const raw = (body.content ?? [])
      .filter((c) => c.type === "text" && typeof c.text === "string")
      .map((c) => c.text as string)
      .join("");
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const parsed = aiSchema.safeParse(JSON.parse(raw.slice(start, end + 1)) as unknown);
    if (!parsed.success) return null;
    const d = parsed.data;
    return {
      customerName: cleanSpaces(d.customerName),
      phone: normalisePhone(d.phone) ?? "",
      city: cleanSpaces(d.city),
      address: cleanSpaces(d.address),
      items: d.items.map((i) => ({ name: cleanSpaces(i.name), qty: i.qty, price: i.price })),
      notes: cleanSpaces(d.notes),
      confidence: Math.round(d.confidence * 100) / 100,
      engine: "ai",
    };
  } catch (err) {
    const reason = err instanceof Error ? err.name : "unknown";
    console.warn(`[parse-chat] AI parse unavailable (${reason}); using rules.`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parses an order chat. Uses Claude when ANTHROPIC_API_KEY is set, otherwise (or on any
 * failure / timeout) the heuristic parser. AI gaps are back-filled from the rules result.
 */
export async function parseChat(text: string): Promise<ParsedOrder> {
  const rules = parseChatRules(text);
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || !text.trim()) return rules;

  const ai = await parseChatAI(text, apiKey);
  if (!ai) return rules;
  return {
    ...ai,
    customerName: ai.customerName || rules.customerName,
    phone: ai.phone || rules.phone,
    city: ai.city || rules.city,
    address: ai.address || rules.address,
    items: ai.items.length ? ai.items : rules.items,
    notes: ai.notes || rules.notes,
  };
}
