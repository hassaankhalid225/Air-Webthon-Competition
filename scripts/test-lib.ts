/**
 * Unit tests for pure business rules. Run: npm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseChatRules } from "../src/lib/parse-chat";
import { can } from "../src/lib/permissions";
import { normalisePhone } from "../src/lib/phone";
import { customerTrust, riskBand, scoreRisk } from "../src/lib/risk";
import { canTransition } from "../src/lib/status";
import { formatPKR, waLink } from "../src/lib/format";
import { resolveNotice } from "../src/lib/notices";
import { orderFormSchema, signupSchema } from "../src/lib/validation";

describe("normalisePhone", () => {
  it("accepts common PK formats", () => {
    for (const v of ["0321-4567890", "03214567890", "+92 321 4567890", "0092 321 4567890", "3214567890", "92-321-4567890"]) {
      assert.equal(normalisePhone(v), "03214567890", v);
    }
  });
  it("rejects landlines and junk", () => {
    for (const v of ["042-35761234", "12345", "", "0421234567", "04214567890"]) {
      assert.equal(normalisePhone(v), null, v);
    }
  });
});

describe("scoreRisk", () => {
  const good = { phone: "03214567890", address: "House 12, Street 5, G-11/2", city: "Islamabad", total: 3650 };
  it("repeat customer with clean history is low risk", () => {
    const r = scoreRisk({ ...good, history: { previousOrders: 3, returned: 0 } });
    assert.equal(r.score, 0);
    assert.equal(riskBand(r.score), "low");
  });
  it("new customer adds 10", () => {
    assert.equal(scoreRisk({ ...good, history: { previousOrders: 0, returned: 0 } }).score, 10);
  });
  it("returns add 40 each, capped at 80", () => {
    assert.equal(scoreRisk({ ...good, history: { previousOrders: 2, returned: 1 } }).score, 40);
    assert.equal(scoreRisk({ ...good, history: { previousOrders: 5, returned: 3 } }).score, 80);
  });
  it("invalid phone, vague address and high value stack and clamp to 100", () => {
    const r = scoreRisk({
      phone: "123",
      address: "near masjid",
      city: "Lahore",
      total: 12000,
      history: { previousOrders: 2, returned: 2 },
    });
    assert.equal(r.score, 100);
    assert.equal(riskBand(r.score), "high");
    assert.ok(r.reasons.length >= 4);
  });
  it("link confirmation subtracts 30 and never goes below 0", () => {
    assert.equal(scoreRisk({ ...good, history: { previousOrders: 0, returned: 0 }, confirmedViaLink: true }).score, 0);
  });
  it("bands", () => {
    assert.equal(riskBand(29), "low");
    assert.equal(riskBand(30), "medium");
    assert.equal(riskBand(60), "high");
  });
  it("trust badges", () => {
    assert.equal(customerTrust({ orderCount: 4, returnedCount: 2, deliveredCount: 2 }), "risky");
    assert.equal(customerTrust({ orderCount: 3, returnedCount: 0, deliveredCount: 3 }), "trusted");
  });
});

describe("permissions", () => {
  const owner = { role: "owner" as const };
  const staff = { role: "staff" as const };
  it("owner can do everything", () => {
    for (const a of ["order.create", "order.update", "order.delete", "team.manage", "revenue.view", "order.export"] as const) {
      assert.equal(can(owner, a), true, a);
    }
  });
  it("staff is forbidden from delete, team, revenue and export", () => {
    assert.equal(can(staff, "order.create"), true);
    assert.equal(can(staff, "order.update"), true);
    assert.equal(can(staff, "order.delete"), false);
    assert.equal(can(staff, "team.manage"), false);
    assert.equal(can(staff, "revenue.view"), false);
    assert.equal(can(staff, "order.export"), false);
  });
  it("anonymous is forbidden", () => {
    assert.equal(can(null, "order.create"), false);
  });
});

describe("status machine", () => {
  it("allows the happy path and blocks skipping back", () => {
    assert.ok(canTransition("awaiting", "confirmed"));
    assert.ok(canTransition("shipped", "returned"));
    assert.ok(!canTransition("delivered", "awaiting"));
    assert.ok(!canTransition("shipped", "cancelled"));
  });
});

describe("format", () => {
  it("formats PKR", () => {
    assert.equal(formatPKR(3450), "Rs 3,450");
    assert.equal(formatPKR(1200000), "Rs 1,200,000");
  });
  it("builds wa.me links", () => {
    assert.equal(waLink("0321-4567890", "Order pakka?"), "https://wa.me/923214567890?text=Order%20pakka%3F");
  });
});

describe("validation", () => {
  it("normalises phone and coerces numbers in the order form", () => {
    const r = orderFormSchema.safeParse({
      customerName: "Ayesha Tariq",
      phone: "+92 321 4567890",
      city: "Islamabad",
      address: "House 12 Street 5 G-11/2",
      items: [{ name: "Lawn suit", qty: "2", price: "3450" }],
      deliveryFee: "200",
    });
    assert.ok(r.success);
    if (r.success) {
      assert.equal(r.data.phone, "03214567890");
      assert.equal(r.data.items[0].qty, 2);
      assert.equal(r.data.deliveryFee, 200);
    }
  });
  it("rejects bad orders with field paths", () => {
    const r = orderFormSchema.safeParse({ customerName: "A", phone: "123", city: "", address: "short", items: [] });
    assert.ok(!r.success);
    if (!r.success) {
      const paths = r.error.issues.map((i) => i.path.join("."));
      for (const p of ["customerName", "phone", "city", "address", "items"]) assert.ok(paths.includes(p), p);
    }
  });
  it("caps the order total so it fits the integer columns", () => {
    const items = Array.from({ length: 22 }, (_, i) => ({ name: `Bulk ${i + 1}`, qty: "99", price: "1000000" }));
    const r = orderFormSchema.safeParse({
      customerName: "Wholesale Buyer",
      phone: "03214567890",
      city: "Lahore",
      address: "Shop 4, Azam Cloth Market",
      items,
      deliveryFee: "0",
    });
    assert.ok(!r.success);
    if (!r.success) assert.ok(r.error.issues.some((i) => i.path.join(".") === "items"));
  });
  it("signup lowercases email and needs 8+ char password", () => {
    const ok = signupSchema.safeParse({ name: "Zara", email: " Zara@Shop.PK ", password: "pakka1234", shopName: "Zara's", city: "Lahore" });
    assert.ok(ok.success && ok.data.email === "zara@shop.pk");
    assert.ok(!signupSchema.safeParse({ name: "Zara", email: "z@x.pk", password: "short", shopName: "Zara's", city: "Lahore" }).success);
  });
});

describe("resolveNotice", () => {
  it("maps known codes to fixed copy and ignores crafted text", () => {
    assert.equal(resolveNotice("order_deleted", "PK-1042")?.message, "Order PK-1042 deleted.");
    assert.equal(resolveNotice("Plan expired, send Rs 999 on JazzCash", null), null);
    assert.equal(resolveNotice("order_deleted", "Plan expired, send Rs 999"), null);
    assert.equal(resolveNotice("toString", null), null);
  });
});

describe("parseChatRules", () => {
  it("extracts the canonical Roman Urdu example", () => {
    const p = parseChatRules(
      "Assalam o alaikum mujhe ye wala black lawn suit chahiye 2 piece, aur ek chiffon dupatta. Name: Ayesha Tariq, 0321-4567890, House 12 Street 5 G-11/2 Islamabad. Price kitni hai? 3450 wala",
    );
    assert.equal(p.customerName, "Ayesha Tariq");
    assert.equal(p.phone, "03214567890");
    assert.equal(p.city, "Islamabad");
    assert.equal(p.address, "House 12 Street 5 G-11/2 Islamabad");
    assert.equal(p.items.length, 2);
    assert.equal(p.items[0].price, 3450);
    assert.match(p.items[0].name, /black lawn suit 2 piece/i);
    assert.match(p.items[1].name, /chiffon dupatta/i);
    assert.equal(p.engine, "rules");
  });
  it("handles list-style chats with quantities and prices", () => {
    const p = parseChatRules(
      "AOA\n2x Lawn 3pc suit Rs 3450\n1 chiffon dupatta - 1200\nSana Malik\n0300 1234567\nHouse 45-B, Block C, Johar Town Lahore\nkal tak deliver kar dein please",
    );
    assert.equal(p.customerName, "Sana Malik");
    assert.equal(p.city, "Lahore");
    assert.deepEqual(
      p.items.map((i) => [i.qty, i.price]),
      [
        [2, 3450],
        [1, 1200],
      ],
    );
    assert.match(p.notes, /kal tak/);
  });
  it("infers city from areas when no city is written", () => {
    assert.equal(parseChatRules("House 5, Street 2, Gulberg III. 03001234567").city, "Lahore");
    assert.equal(parseChatRules("Flat 3, Block 5, Clifton. 03001234567").city, "Karachi");
  });
  it("keeps thousands separators inside prices", () => {
    const a = parseChatRules("Hira here, 0321 4567890. Maroon lawn suit Rs 4,250 wala chahiye. House 12, Street 4, Model Town Lahore");
    assert.deepEqual(a.items.map((i) => i.price), [4250]);
    const b = parseChatRules("red velvet cake - 2,400\n2x brownies @ 1,25,000\nSana 0300 1234567");
    assert.equal(b.items[0].name, "Red velvet cake");
    assert.equal(b.items[0].price, 2400);
    assert.equal(b.items[1].price, 125000);
  });
  it("finds a name with no 'name:' cue next to the phone", () => {
    const a = parseChatRules("Sana 0333 9876543 Flat 3, Block 7, Clifton Karachi. black lawn suit 3450");
    assert.equal(a.customerName, "Sana");
    assert.equal(a.address, "Flat 3, Block 7, Clifton Karachi"); // name is not glued onto the address
    const b = parseChatRules("black lawn suit Rs 3450\n0300 1234567\nAmna\nHouse 1 Street 2 F-7 Islamabad");
    assert.equal(b.customerName, "Amna");
    const c = parseChatRules("Sana\n0333 9876543\nFlat 3, Block 7, Clifton Karachi\nek pashmina shawl Rs 2900");
    assert.equal(c.customerName, "Sana");
    assert.equal(c.address, "Flat 3, Block 7, Clifton Karachi");
    // A lowercase word or a city after the phone is not a name.
    assert.equal(parseChatRules("0300 1234567\nthanks\nHouse 9 Street 3 DHA Lahore").customerName, "");
    assert.equal(parseChatRules("0300 1234567\nLahore\nHouse 9 Street 3 DHA").customerName, "");
  });
  it("reads self-introductions", () => {
    assert.equal(parseChatRules("AOA main Ayesha hoon, 0321-4567890. 2 lawn suits 350 each").customerName, "Ayesha");
    assert.equal(parseChatRules("mera naam Hira Khan hai\n03001234567").customerName, "Hira Khan");
    assert.equal(parseChatRules("Hi this is Hira, 0300 1234567. velvet shawl 4500").customerName, "Hira");
    assert.equal(parseChatRules("I'm Hira. velvet shawl 4 hazar. 0300 1234567").customerName, "Hira");
    assert.equal(parseChatRules("this is urgent, lawn suit 3450. 0300 1234567").customerName, "");
    // "me" / "main" cues only match whole words, not the start of "Mehwish" / "Maina".
    assert.equal(parseChatRules("1x glass bangles - 650\nMehwish Ali\n0321 8876543").customerName, "Mehwish Ali");
  });
  it("reads unit prices: each, per piece, @, k and /-", () => {
    const price = (t: string) => parseChatRules(t).items.map((i) => [i.qty, i.price]);
    assert.deepEqual(price("2 lawn suits 350 each"), [[2, 350]]);
    assert.deepEqual(price("do chiffon dupattay 1200 per piece"), [[2, 1200]]);
    assert.deepEqual(price("teen glass bangles @350"), [[3, 350]]);
    assert.deepEqual(price("kundan jhumka set x2 - 4.5k"), [[2, 4500]]);
    assert.deepEqual(price("black lawn suit Rs 4.5k"), [[1, 4500]]);
    assert.deepEqual(price("embroidered chiffon suit 4,500/-"), [[1, 4500]]);
    assert.deepEqual(price("velvet shawl 2 pcs Rs 4500"), [[2, 4500]]);
    assert.deepEqual(price("velvet shawl 4 hazar"), [[1, 4000]]);
    assert.deepEqual(price("lawn suit 350 per piece qty 3"), [[3, 350]]);
    const items = parseChatRules("2 lawn suits 350 each").items;
    assert.equal(items[0].name, "Lawn suits"); // price words are not left in the item name
  });
  it("treats 'bhej do' as a request, not a quantity", () => {
    assert.deepEqual(parseChatRules("bhej do lawn suit 3450").items.map((i) => i.qty), [1]);
    assert.deepEqual(parseChatRules("do lawn suit 3450").items.map((i) => i.qty), [2]);
  });
  it("does not glue a price onto the next line's phone number", () => {
    const p = parseChatRules("velvet shawl 2 pcs Rs 4500\n0300 1234567 Hina Shah\nHouse 1 Street 2 F-7 Islamabad");
    assert.equal(p.phone, "03001234567");
    assert.equal(p.customerName, "Hina Shah");
  });
  it("returns empty fields for unrelated text", () => {
    const p = parseChatRules("hello");
    assert.equal(p.phone, "");
    assert.equal(p.items.length, 0);
    assert.ok(p.confidence < 0.3);
  });
});

describe("parseChat AI path (fetch mocked)", () => {
  const chat = "Name: Ayesha Tariq, 0321-4567890, House 12 Street 5 G-11/2 Islamabad. ek chiffon dupatta 1200";
  it("uses validated AI JSON and back-fills gaps from rules", async () => {
    const { parseChat } = await import("../src/lib/parse-chat");
    const realFetch = globalThis.fetch;
    process.env.ANTHROPIC_API_KEY = "test-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          content: [
            {
              type: "text",
              text: '{"customerName":"Ayesha Tariq","phone":"0321 4567890","city":"Islamabad","address":"","items":[{"name":"Chiffon dupatta","qty":1,"price":1200}],"notes":"","confidence":0.95}',
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      )) as typeof fetch;
    try {
      const p = await parseChat(chat);
      assert.equal(p.engine, "ai");
      assert.equal(p.phone, "03214567890");
      assert.match(p.address, /House 12/); // back-filled from rules
    } finally {
      globalThis.fetch = realFetch;
      delete process.env.ANTHROPIC_API_KEY;
    }
  });
  it("falls back to rules on HTTP errors, bad JSON or network failure", async () => {
    const { parseChat } = await import("../src/lib/parse-chat");
    const realFetch = globalThis.fetch;
    const realWarn = console.warn;
    console.warn = () => {};
    process.env.ANTHROPIC_API_KEY = "test-key";
    try {
      for (const impl of [
        async () => new Response("overloaded", { status: 529 }),
        async () => new Response(JSON.stringify({ content: [{ type: "text", text: "not json" }] }), { status: 200 }),
        async () => {
          throw new TypeError("fetch failed");
        },
      ]) {
        globalThis.fetch = impl as unknown as typeof fetch;
        const p = await parseChat(chat);
        assert.equal(p.engine, "rules");
        assert.equal(p.phone, "03214567890");
      }
    } finally {
      globalThis.fetch = realFetch;
      console.warn = realWarn;
      delete process.env.ANTHROPIC_API_KEY;
    }
  });
});

describe("db module", () => {
  it("imports without a database URL and only fails on first use", async () => {
    const saved = { a: process.env.DATABASE_URL, b: process.env.POSTGRES_URL, c: process.env.STORAGE_URL };
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_URL;
    delete process.env.STORAGE_URL;
    try {
      const mod = await import("../src/db/index");
      assert.ok(mod.db);
      assert.throws(() => mod.db.select(), /Database is not configured/);
    } finally {
      if (saved.a) process.env.DATABASE_URL = saved.a;
      if (saved.b) process.env.POSTGRES_URL = saved.b;
      if (saved.c) process.env.STORAGE_URL = saved.c;
    }
  });
});
