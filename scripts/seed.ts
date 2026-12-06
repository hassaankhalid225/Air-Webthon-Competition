/**
 * Idempotent demo seed: deletes the demo shop (cascade) and recreates it with
 * realistic, fictional data. Runs over HTTPS (Neon serverless driver).
 *
 *   npm run db:seed              # writes to the database in DATABASE_URL
 *   npm run db:seed -- --dry-run # builds the data and prints a summary only
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { inArray, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import type { OrderEventType, OrderItem, OrderSource, OrderStatus } from "../src/db/schema";
import { parseChatRules } from "../src/lib/parse-chat";
import { RTO_COST_PKR, scoreRisk } from "../src/lib/risk";
import { newConfirmToken } from "../src/lib/tokens";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const DRY_RUN = process.argv.includes("--dry-run");
const SHOP_SLUG = "zaras-closet";
const OWNER_EMAIL = "owner@pakka.demo";
const STAFF_EMAIL = "staff@pakka.demo";
const DEMO_PASSWORD = "pakka1234";
const OWNER_NAME = "Zara Ahmed";
const STAFF_NAME = "Bilal Khan";

/* ------------------------------------------------------------------ */
/* Deterministic PRNG                                                 */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261206);
const between = (min: number, max: number) => min + rand() * (max - min);
const int = (min: number, max: number) => Math.floor(between(min, max + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const chance = (p: number) => rand() < p;
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Reference data (fictional)                                         */
/* ------------------------------------------------------------------ */

type Product = { name: string; price: number; chat: string };
const CATALOG: Product[] = [
  { name: "Lawn 3pc Suit — Maria B style", price: 3450, chat: "Maria B style lawn 3 piece suit" },
  { name: "Lawn 2pc Suit — printed", price: 2650, chat: "printed lawn 2 piece" },
  { name: "Chiffon dupatta", price: 1200, chat: "chiffon dupatta" },
  { name: "Embroidered Chiffon 3pc — formal", price: 6800, chat: "embroidered chiffon formal suit" },
  { name: "Khaddar 3pc Suit", price: 3950, chat: "khaddar 3 piece suit" },
  { name: "Cotton kurti — block print", price: 1850, chat: "block print kurti" },
  { name: "Silk trouser", price: 950, chat: "silk trouser" },
  { name: "Pashmina shawl", price: 2900, chat: "pashmina shawl" },
  { name: "Kundan jhumka set", price: 1450, chat: "kundan jhumka set" },
  { name: "Glass bangles (dozen)", price: 650, chat: "glass bangles" },
  { name: "Clutch bag — golden", price: 2200, chat: "golden clutch" },
  { name: "Velvet shawl", price: 4500, chat: "velvet shawl" },
  { name: "Organza dupatta", price: 1600, chat: "organza dupatta" },
];

type SeedCustomer = { name: string; phone: string; city: string; address: string };
const CUSTOMERS: SeedCustomer[] = [
  { name: "Ayesha Siddiqui", phone: "03214567812", city: "Lahore", address: "House 23, Street 4, Block J, Johar Town" },
  { name: "Hira Naveed", phone: "03004412398", city: "Lahore", address: "House 118-B, Street 12, Phase 5, DHA" },
  { name: "Mahnoor Iqbal", phone: "03334501276", city: "Lahore", address: "Flat 6, 2nd Floor, Al-Hafeez Heights, Gulberg III" },
  { name: "Sadia Rehman", phone: "03117789034", city: "Lahore", address: "House 7, Gali 3, Mohalla Islampura, Samanabad" },
  { name: "Amna Farooq", phone: "03224098761", city: "Lahore", address: "House 54, Street 2, Block C, Wapda Town" },
  { name: "Rabia Khalid", phone: "03451239087", city: "Lahore", address: "House 9-A, Street 8, Faisal Town" },
  { name: "Noor Fatima", phone: "03064412873", city: "Lahore", address: "House 31, Street 15, Neelam Block, Allama Iqbal Town" },
  { name: "Sana Javed", phone: "03002218765", city: "Karachi", address: "Flat B-12, Block 13-D, Gulshan-e-Iqbal" },
  { name: "Mehwish Ali", phone: "03218876543", city: "Karachi", address: "House 45, Street 7, Block 2, Clifton" },
  { name: "Komal Shahid", phone: "03332290145", city: "Karachi", address: "House R-214, Sector 11-A, North Karachi" },
  { name: "Fariha Aslam", phone: "03124456789", city: "Karachi", address: "Flat 304, Saima Arena, Block 19, Gulistan-e-Jauhar" },
  { name: "Zainab Qureshi", phone: "03463328190", city: "Karachi", address: "House 88, Street 3, Block 6, PECHS" },
  { name: "Bushra Anwar", phone: "03017765432", city: "Karachi", address: "House C-17, Block H, North Nazimabad" },
  { name: "Maryam Tariq", phone: "03215546677", city: "Islamabad", address: "House 12, Street 5, G-11/2" },
  { name: "Iqra Hassan", phone: "03335512340", city: "Islamabad", address: "House 221, Street 9, F-7/2" },
  { name: "Areeba Malik", phone: "03005598712", city: "Islamabad", address: "Flat 14, Block 3, PHA Apartments, I-8/1" },
  { name: "Hafsa Nadeem", phone: "03119934567", city: "Islamabad", address: "House 67, Street 22, E-11/3" },
  { name: "Saba Pervaiz", phone: "03455567781", city: "Rawalpindi", address: "House 156, Street 4, Block D, Satellite Town" },
  { name: "Kiran Shehzad", phone: "03075561234", city: "Rawalpindi", address: "House 23-B, Lane 6, Chaklala Scheme III" },
  { name: "Uzma Rafiq", phone: "03315567890", city: "Rawalpindi", address: "House 9, Gali 11, Mohalla Raja Bazar" },
  { name: "Nimra Saleem", phone: "03216678901", city: "Faisalabad", address: "House P-45, Street 3, Madina Town" },
  { name: "Tayyaba Arshad", phone: "03006654321", city: "Faisalabad", address: "House 112, Block B, Peoples Colony No. 1" },
  { name: "Anum Zafar", phone: "03476654098", city: "Faisalabad", address: "House 18, Street 6, Gulshan Colony, Susan Road" },
  { name: "Javeria Akhtar", phone: "03217789012", city: "Multan", address: "House 41, Street 2, Gulgasht Colony" },
  { name: "Shazia Bano", phone: "03097781234", city: "Multan", address: "Qasim Bela wala area" },
  { name: "Rubina Sheikh", phone: "03134478120", city: "Lahore", address: "Jamia Masjid ke nazdeek, Ghaziabad" },
];

const KOMAL = 9; // repeat refuser (2 returns)
const UZMA = 19; // repeat refuser (3 returns)
const SHAZIA = 24; // 1 return + vague address
const RUBINA = 25; // 1 return + vague address (landmark only)
const REFUSERS = [KOMAL, UZMA, SHAZIA, RUBINA];
const REGULARS = CUSTOMERS.map((_, i) => i).filter((i) => !REFUSERS.includes(i));

/* ------------------------------------------------------------------ */
/* Order plan                                                         */
/* ------------------------------------------------------------------ */

type Slot = { status: OrderStatus; ageDays: number; customer: number };

function buildSlots(): Slot[] {
  const buckets: { statuses: OrderStatus[]; minAge: number; maxAge: number }[] = [
    {
      // 26–8 days ago: settled. Returns sit early so refusers' later orders can be blocked.
      statuses: [...Array<OrderStatus>(29).fill("delivered"), ...Array<OrderStatus>(6).fill("returned"), ...Array<OrderStatus>(6).fill("cancelled")],
      minAge: 8,
      maxAge: 26,
    },
    {
      // 8–3 days ago: in transit
      statuses: [
        "delivered", "delivered", "delivered",
        ...Array<OrderStatus>(6).fill("shipped"),
        "returned", "confirmed", "confirmed",
        ...Array<OrderStatus>(5).fill("cancelled"),
      ],
      minAge: 3,
      maxAge: 7.9,
    },
    {
      // 3–1 days ago: several still unconfirmed > 24h
      statuses: ["confirmed", "confirmed", "confirmed", "awaiting", "awaiting", "awaiting", "awaiting", "awaiting", "shipped", "shipped", "cancelled"],
      minAge: 1.1,
      maxAge: 2.9,
    },
    {
      // today
      statuses: ["new", "new", "new", "new", "awaiting", "awaiting", "awaiting", "confirmed"],
      minAge: 0.05,
      maxAge: 0.95,
    },
  ];

  const slots: Slot[] = [];
  for (const b of buckets) {
    const ages = b.statuses.map(() => between(b.minAge, b.maxAge)).sort((x, y) => y - x);
    shuffle(b.statuses).forEach((status, i) => slots.push({ status, ageDays: ages[i], customer: -1 }));
  }
  slots.sort((a, b) => b.ageDays - a.ageDays); // oldest first

  // Repeat refusers: returned orders in chronological order.
  const returnOwners = [UZMA, KOMAL, RUBINA, UZMA, KOMAL, SHAZIA, UZMA];
  let r = 0;
  for (const s of slots) if (s.status === "returned") s.customer = returnOwners[r++] ?? UZMA;

  // Age of a customer's n-th return (1-based); later orders carry that history.
  const nthReturnAge = (customer: number, n: number) =>
    slots.filter((s) => s.status === "returned" && s.customer === customer)[n - 1]?.ageDays ?? -1;

  // High-risk orders the owner cancelled before shipping ("Rs saved" on the dashboard).
  // Each lands on the oldest free cancelled slot after the refusals that make it risky (score >= 60).
  const blockAfter = (customer: number, returnsBefore: number) => {
    const after = nthReturnAge(customer, returnsBefore);
    const slot = slots.find(
      (s) => s.customer === -1 && s.status === "cancelled" && after > 0 && s.ageDays < after - 1,
    );
    if (slot) slot.customer = customer;
  };
  blockAfter(UZMA, 2);
  blockAfter(KOMAL, 2);
  blockAfter(RUBINA, 1);
  blockAfter(SHAZIA, 1);
  blockAfter(UZMA, 2);
  blockAfter(KOMAL, 2);
  blockAfter(RUBINA, 1);

  // Risky follow-up orders still open, so "Needs action" has work in it.
  const assignLatest = (status: OrderStatus, customer: number, minAge: number, maxAge: number) => {
    const slot = slots.find(
      (s) => s.customer === -1 && s.status === status && s.ageDays >= minAge && s.ageDays <= maxAge,
    );
    if (slot) slot.customer = customer;
  };
  assignLatest("awaiting", UZMA, 1, 3);
  assignLatest("new", KOMAL, 0, 1);
  assignLatest("awaiting", SHAZIA, 0, 1);

  // Everyone else: weighted towards a set of loyal regulars.
  const loyal = REGULARS.slice(0, 10);
  for (const s of slots) {
    if (s.customer !== -1) continue;
    s.customer = chance(0.55) ? pick(loyal) : pick(REGULARS);
  }
  return slots;
}

function buildItems(): OrderItem[] {
  const lines = chance(0.45) ? 1 : chance(0.7) ? 2 : 3;
  const chosen = shuffle(CATALOG).slice(0, lines);
  return chosen.map((p) => ({ name: p.name, qty: chance(0.18) ? 2 : 1, price: p.price }));
}

function phoneAsTyped(phone: string): string {
  const style = int(0, 3);
  if (style === 0) return `${phone.slice(0, 4)}-${phone.slice(4)}`;
  if (style === 1) return `${phone.slice(0, 4)} ${phone.slice(4)}`;
  if (style === 2) return `+92 ${phone.slice(1, 4)} ${phone.slice(4)}`;
  return phone;
}

function chatName(item: OrderItem): string {
  return CATALOG.find((p) => p.name === item.name)?.chat ?? item.name.toLowerCase();
}

function buildRawChat(c: SeedCustomer, items: OrderItem[]): string {
  const ph = phoneAsTyped(c.phone);
  const first = items[0];
  const qtyWord = (q: number) => (q === 2 ? "do" : "ek");
  const list = items.map((i) => `${qtyWord(i.qty)} ${chatName(i)}`).join(" aur ");
  const colour = pick(["black", "maroon", "sea green", "off-white", "mustard", "navy blue"]);
  const templates = [
    () =>
      `Assalam o alaikum! Mujhe ${list} chahiye.\nNaam: ${c.name}\n${ph}\n${c.address}, ${c.city}\nCOD pe bhej dein please`,
    () =>
      `AOA sis, ye wala ${chatName(first)} available hai? Rs ${first.price} wala.\nOrder karna hai ${first.qty === 2 ? "2 pcs" : ""}\n${c.name}\n${ph}\n${c.address} ${c.city}`,
    () =>
      `Hi! ${list} bhej dein.\nName ${c.name}, number ${ph}\nAddress: ${c.address}, ${c.city}. Kal tak mil jaye ga?`,
    () =>
      `Salam api, mera naam ${c.name} hai. ${list} ka order dena hai, ${colour} colour. Pata: ${c.address}, ${c.city}. Mobile ${ph}. Delivery charges kitne hain?`,
    () =>
      `Assalamualaikum\n${items.map((i) => `${i.qty}x ${chatName(i)} - ${i.price}`).join("\n")}\n${c.name}\n${ph}\nHouse wala address: ${c.address}, ${c.city}\nshaam ko deliver karna please, subah koi ghar nahi hota`,
  ];
  // Template 2 talks about a single piece only.
  const usable = items.length === 1 ? templates : templates.filter((_, i) => i !== 1);
  return pick(usable)();
}

/* ------------------------------------------------------------------ */
/* Build                                                              */
/* ------------------------------------------------------------------ */

const DAY = 86_400_000;
const HOUR = 3_600_000;

type BuiltEvent = { type: OrderEventType; message: string; actor: string; at: Date };
type BuiltOrder = {
  code: string;
  customer: number;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  city: string;
  address: string;
  notes: string | null;
  rawChat: string | null;
  source: OrderSource;
  riskScore: number;
  riskReasons: string[];
  confirmToken: string;
  confirmedAt: Date | null;
  createdBy: "owner" | "staff";
  createdAt: Date;
  updatedAt: Date;
  events: BuiltEvent[];
};

const NOTES = [
  "Gift wrap kar dein — bhen ki shaadi hai",
  "Call before delivery, gate pe guard hai",
  "Size medium, stitching nahi chahiye",
  "Evening delivery only",
  "Same colour as last time please",
];
const COURIERS = ["TCS", "Leopards", "M&P", "Trax", "PostEx"];

function buildOrders(now: number): BuiltOrder[] {
  const slots = buildSlots();
  const history = new Map<number, { previous: number; returned: number }>();
  const out: BuiltOrder[] = [];
  const latest = now - 5 * 60_000;
  const clamp = (t: number) => new Date(Math.min(t, latest));

  slots.forEach((slot, idx) => {
    const c = CUSTOMERS[slot.customer];
    const createdAtMs = now - slot.ageDays * DAY;
    const createdAt = new Date(createdAtMs);
    let items = buildItems();
    if (slot.customer === UZMA || slot.customer === KOMAL) {
      // Refusers tend to order big formal pieces.
      items = [{ name: CATALOG[3].name, qty: 1, price: CATALOG[3].price }, ...items.slice(0, 1)];
    }
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    const deliveryFee = c.city === "Lahore" ? 200 : 250;
    const total = subtotal + deliveryFee;
    const source: OrderSource = chance(0.68) ? "chat" : "manual";
    const createdBy: "owner" | "staff" = chance(0.6) ? "owner" : "staff";
    const actorName = createdBy === "owner" ? OWNER_NAME : STAFF_NAME;
    const otherStaff = chance(0.5) ? OWNER_NAME : STAFF_NAME;

    const passedConfirmation = ["confirmed", "shipped", "delivered", "returned"].includes(slot.status);
    const refuser = slot.customer === UZMA || slot.customer === KOMAL;
    const confirmedViaLink = passedConfirmation && !refuser && chance(0.72);

    const h = history.get(slot.customer) ?? { previous: 0, returned: 0 };
    const risk = scoreRisk({
      phone: c.phone,
      address: c.address,
      city: c.city,
      total,
      history: { previousOrders: h.previous, returned: h.returned },
      confirmedViaLink,
    });

    const events: BuiltEvent[] = [];
    let t = createdAtMs;
    const step = (minH: number, maxH: number) => {
      t += between(minH, maxH) * HOUR;
      return clamp(t);
    };
    events.push({
      type: "created",
      message: source === "chat" ? "Order captured from WhatsApp chat" : "Order added manually",
      actor: actorName,
      at: createdAt,
    });

    let confirmedAt: Date | null = null;
    if (slot.status !== "new") {
      events.push({
        type: "link_sent",
        message: "Confirmation link sent on WhatsApp",
        actor: actorName,
        at: step(0.1, 0.6),
      });
    }
    if (passedConfirmation) {
      if (confirmedViaLink) {
        confirmedAt = step(0.5, 6);
        events.push({
          type: "customer_confirmed",
          message: "Customer confirmed the order via pakka link",
          actor: "customer",
          at: confirmedAt,
        });
        if (chance(0.15)) {
          events.push({
            type: "address_updated",
            message: "Customer added landmark to the delivery address",
            actor: "customer",
            at: step(0.05, 0.3),
          });
        }
      } else {
        confirmedAt = step(1, 8);
        events.push({
          type: "status",
          message: "Marked Confirmed after phone call",
          actor: otherStaff,
          at: confirmedAt,
        });
      }
    }
    if (["shipped", "delivered", "returned"].includes(slot.status)) {
      events.push({
        type: "status",
        message: `Shipped via ${pick(COURIERS)}`,
        actor: otherStaff,
        at: step(10, 30),
      });
    }
    if (slot.status === "delivered") {
      events.push({
        type: "status",
        message: "Delivered — cash collected",
        actor: otherStaff,
        at: step(36, 72),
      });
    }
    if (slot.status === "returned") {
      events.push({
        type: "status",
        message: pick([
          "Returned — customer refused the parcel at the door",
          "Returned — phone switched off, courier could not deliver",
          "Returned — customer said she never placed the order",
        ]),
        actor: otherStaff,
        at: step(48, 96),
      });
    }
    if (slot.status === "cancelled") {
      if (risk.score >= 60) {
        events.push({
          type: "status",
          message: "Cancelled before shipping — repeat refuser, high risk",
          actor: OWNER_NAME,
          at: step(1, 5),
        });
      } else if (chance(0.5)) {
        events.push({
          type: "customer_cancelled",
          message: "Customer cancelled via pakka link",
          actor: "customer",
          at: step(1, 10),
        });
      } else {
        events.push({
          type: "status",
          message: "Cancelled — customer not responding for 2 days",
          actor: otherStaff,
          at: step(30, 50),
        });
      }
    }

    const updatedAt = events[events.length - 1].at;
    out.push({
      code: `PK-${1001 + idx}`,
      customer: slot.customer,
      status: slot.status,
      items,
      subtotal,
      deliveryFee,
      total,
      city: c.city,
      address: c.address,
      notes: chance(0.2) ? pick(NOTES) : null,
      rawChat: source === "chat" ? buildRawChat(c, items) : null,
      source,
      riskScore: risk.score,
      riskReasons: risk.reasons,
      confirmToken: newConfirmToken(),
      confirmedAt,
      createdBy,
      createdAt,
      updatedAt,
      events,
    });

    if (slot.status !== "cancelled") h.previous += 1;
    if (slot.status === "returned") h.returned += 1;
    history.set(slot.customer, h);
  });
  return out;
}

function summarise(built: BuiltOrder[]): void {
  const byStatus = new Map<OrderStatus, number>();
  for (const o of built) byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1);
  const high = built.filter((o) => o.riskScore >= 60);
  const stale = built.filter(
    (o) => (o.status === "awaiting" || o.status === "new") && Date.now() - o.createdAt.getTime() > DAY,
  );
  console.log(`Orders: ${built.length}`, Object.fromEntries(byStatus));
  console.log(`Events: ${built.reduce((s, o) => s + o.events.length, 0)}`);
  console.log(`High risk: ${high.map((o) => `${o.code}(${o.status},${o.riskScore})`).join(", ")}`);
  console.log(`Awaiting > 24h: ${stale.length}`);
  const blocked = built.filter((o) => o.status === "cancelled" && o.riskScore >= 60).length;
  console.log(`Blocked risky (cancelled, risk >= 60): ${blocked} -> Rs saved ${blocked * RTO_COST_PKR}`);
  const delivered = byStatus.get("delivered") ?? 0;
  const returned = byStatus.get("returned") ?? 0;
  console.log(`RTO rate: ${returned}/${delivered + returned} = ${((returned / (delivered + returned)) * 100).toFixed(1)}%`);
  console.log(`Chat-sourced: ${built.filter((o) => o.source === "chat").length}`);
}

/* ------------------------------------------------------------------ */
/* Write                                                              */
/* ------------------------------------------------------------------ */

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function main(): Promise<void> {
  const now = Date.now();
  const built = buildOrders(now);
  summarise(built);

  if (DRY_RUN) {
    const sample = built.find((o) => o.rawChat);
    if (sample) console.log(`\nSample chat (${sample.code}):\n${sample.rawChat}`);
    // Parser self-check against the seeded chats (ground truth is known here).
    const chats = built.filter((o) => o.rawChat);
    let ok = 0;
    for (const o of chats) {
      const c = CUSTOMERS[o.customer];
      const p = parseChatRules(o.rawChat ?? "");
      const good =
        p.phone === c.phone &&
        p.customerName === c.name &&
        p.city === c.city &&
        p.items.length === o.items.length &&
        p.address.includes(c.address.split(",")[0]);
      if (good) ok++;
      else
        console.log(
          `  parser miss ${o.code}:`,
          JSON.stringify({ name: p.customerName, phone: p.phone, city: p.city, address: p.address, items: p.items }),
        );
    }
    console.log(`Parser matched ${ok}/${chats.length} seeded chats.`);
    console.log("\nDry run: nothing written.");
    return;
  }

  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.STORAGE_URL;
  if (!url) throw new Error("Set DATABASE_URL (or POSTGRES_URL / STORAGE_URL) in .env.local first.");
  const db = drizzle({ client: neon(url), schema });

  console.log("Resetting demo shop...");
  await db.delete(schema.shops).where(eq(schema.shops.slug, SHOP_SLUG));
  await db.delete(schema.users).where(inArray(schema.users.email, [OWNER_EMAIL, STAFF_EMAIL]));

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [shop] = await db
    .insert(schema.shops)
    .values({
      name: "Zara's Closet",
      slug: SHOP_SLUG,
      city: "Lahore",
      whatsapp: "03214455667",
      createdAt: new Date(now - 45 * DAY),
    })
    .returning({ id: schema.shops.id });

  const insertedUsers = await db
    .insert(schema.users)
    .values([
      { shopId: shop.id, name: OWNER_NAME, email: OWNER_EMAIL, passwordHash, role: "owner", createdAt: new Date(now - 45 * DAY) },
      { shopId: shop.id, name: STAFF_NAME, email: STAFF_EMAIL, passwordHash, role: "staff", createdAt: new Date(now - 30 * DAY) },
    ])
    .returning({ id: schema.users.id, role: schema.users.role });
  const userIdByRole = new Map(insertedUsers.map((u) => [u.role, u.id]));

  const firstOrderAt = new Map<number, Date>();
  for (const o of built) if (!firstOrderAt.has(o.customer)) firstOrderAt.set(o.customer, o.createdAt);
  const insertedCustomers = await db
    .insert(schema.customers)
    .values(
      CUSTOMERS.map((c, i) => ({
        shopId: shop.id,
        name: c.name,
        phone: c.phone,
        city: c.city,
        address: c.address,
        createdAt: firstOrderAt.get(i) ?? new Date(now - 25 * DAY),
      })),
    )
    .returning({ id: schema.customers.id, phone: schema.customers.phone });
  const customerIdByPhone = new Map(insertedCustomers.map((c) => [c.phone, c.id]));

  console.log(`Inserting ${built.length} orders...`);
  const orderIds: string[] = [];
  for (const part of chunk(built, 30)) {
    const rows = await db
      .insert(schema.orders)
      .values(
        part.map((o) => ({
          shopId: shop.id,
          customerId: customerIdByPhone.get(CUSTOMERS[o.customer].phone) as string,
          code: o.code,
          status: o.status,
          items: o.items,
          subtotal: o.subtotal,
          deliveryFee: o.deliveryFee,
          total: o.total,
          city: o.city,
          address: o.address,
          notes: o.notes,
          rawChat: o.rawChat,
          source: o.source,
          riskScore: o.riskScore,
          riskReasons: o.riskReasons,
          confirmToken: o.confirmToken,
          confirmedAt: o.confirmedAt,
          createdById: userIdByRole.get(o.createdBy) ?? null,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        })),
      )
      .returning({ id: schema.orders.id });
    orderIds.push(...rows.map((r) => r.id));
  }

  const events = built.flatMap((o, i) =>
    o.events.map((e) => ({
      orderId: orderIds[i],
      type: e.type,
      message: e.message,
      actor: e.actor,
      createdAt: e.at,
    })),
  );
  for (const part of chunk(events, 100)) {
    await db.insert(schema.orderEvents).values(part);
  }

  console.log(
    `Seeded "${"Zara's Closet"}": 2 users, ${insertedCustomers.length} customers, ${orderIds.length} orders, ${events.length} events.`,
  );
  console.log(`Log in with ${OWNER_EMAIL} or ${STAFF_EMAIL} / ${DEMO_PASSWORD}`);
}

main().catch((err: unknown) => {
  console.error(`Seed failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
