# 05 · AI parser and risk engine

This document explains the two "smart" parts of Pakka:

1. **The chat parser** (`src/lib/parse-chat.ts`): turns a pasted WhatsApp / Instagram chat into a draft order.
2. **The risk engine** (`src/lib/risk.ts`, plus helpers in `src/lib/orders.ts`): gives every order a score from 0 to 100 so the seller can stop fake or refused COD parcels.

> Where this file and `docs/SPEC.md` (the original plan) differ, the code is the truth and this file follows the code. All example outputs below were produced by running the real code with `npx tsx`.

---

## Part A · The chat parser

### A.1 What goes in and what comes out

**In:** any text, usually Roman Urdu mixed with English, for example:

```text
AOA sis
2x chiffon dupatta 1.2k each
kundan jhumka set 1450
Sana Javed
+92 300 2218765
Flat B-12, Block 13-D, Gulshan-e-Iqbal
shaam ko deliver karna please
```

**Out:** a `ParsedOrder` object:

| Field | Type | Meaning |
| --- | --- | --- |
| `customerName` | `string` | Empty string if not found |
| `phone` | `string` | Normalised `03XXXXXXXXX`, or empty string |
| `city` | `string` | Proper English city name, or empty |
| `address` | `string` | Delivery address, or empty |
| `items` | `{ name, qty, price }[]` | `price` is `0` when the chat gave no price |
| `notes` | `string` | Size, colour, timing, delivery instructions |
| `confidence` | `number` | 0 to 1 |
| `engine` | `"ai"` or `"rules"` | Which engine produced the result |

The parser **never saves anything**. Its result fills the draft form on `/app/capture`; staff check it, fix gaps and then press Save. The form's own validation (`orderFormSchema` in `src/lib/validation.ts`) still requires a name (2+ chars), a valid phone, a city, an address of 10+ chars and at least one item with a price of Rs 1 or more.

### A.2 How a chat flows through the parser

```mermaid
flowchart TD
    A["Staff pastes chat on /app/capture"] --> B["parseChatAction: logged in, role can order.create, text 12 to 10,000 chars"]
    B --> C["parseChat(text)"]
    C --> D["parseChatRules(text) always runs first"]
    D --> E{"ANTHROPIC_API_KEY set and text not blank?"}
    E -- no --> R["Return rules result, engine = rules"]
    E -- yes --> F["parseChatAI: POST to Anthropic Messages API, 12 second timeout"]
    F --> G{"HTTP OK, JSON found, schema passes?"}
    G -- no --> R
    G -- yes --> H["Merge: AI value per field, empty fields filled from rules"]
    H --> I["Return merged result, engine = ai"]
```

The server action is `parseChatAction` in `src/app/app/capture/actions.ts`. The parser file reads `ANTHROPIC_API_KEY`, so it is **server-only**; the key never reaches the browser.

The UI tells staff which engine was used (a badge that says "AI" or "Smart rules", in `src/components/capture/read-summary.tsx`), shows "Found X of Y details", and turns `confidence` into a percentage bar and a hint:

| Confidence | Message shown |
| --- | --- |
| 0.8 or more | "Strong read, just glance over it" |
| 0.5 to 0.79 | "Check the highlighted gaps" |
| below 0.5 | "Thin chat, fill in the missing bits" |

### A.3 The AI path (`parseChatAI`)

| Setting | Value in code |
| --- | --- |
| Endpoint | `POST https://api.anthropic.com/v1/messages` (plain `fetch`, no SDK) |
| Headers | `content-type: application/json`, `x-api-key: <ANTHROPIC_API_KEY>`, `anthropic-version: 2023-06-01` |
| Model | `process.env.ANTHROPIC_MODEL`, or `claude-haiku-5-5` if not set |
| `max_tokens` | 800 |
| Timeout | 12,000 ms, using an `AbortController` |
| Input size | First 6,000 characters of the chat |

**Prompt shape.** A fixed system prompt (`SYSTEM_PROMPT`) says:

- You extract COD orders for Pakistani online sellers from chats in Roman Urdu, Urdu and English.
- Return **only** a JSON object with exactly these keys: `customerName`, `phone`, `city`, `address`, `items` (`name`, `qty`, `price`), `notes`, `confidence`.
- Rules: phone as written; city as a proper English name, inferred from well-known areas (G-11 = Islamabad, DHA / Gulberg / Johar Town = Lahore, Clifton / Gulshan = Karachi) **only** when no city is written; address without the phone and without a trailing city; "2 piece" / "3pc" is part of a suit's name, not a quantity; price is the unit price in PKR, `0` if not mentioned, **"Do not invent prices"**; name in Title Case; confidence 0 to 1.

The user message is the chat wrapped in triple quotes:

```text
Chat:
"""
<first 6000 characters of the chat>
"""
```

**Reading the answer safely.**

1. Join all `text` blocks of the response.
2. Take everything from the first `{` to the last `}` (so stray words or code fences around the JSON do not break it).
3. `JSON.parse` it.
4. Validate with a **zod** schema (`aiSchema`). Each field has a `.catch()` fallback, so one bad field does not throw away the rest:

| Field | Rule | If invalid |
| --- | --- | --- |
| `customerName` | string, max 120 | `""` |
| `phone` | string, max 40 | `""` |
| `city` | string, max 80 | `""` |
| `address` | string, max 400 | `""` |
| `items` | array, max 30; each `name` 1–120 chars, `qty` integer 1–99, `price` integer 0–1,000,000 | bad `qty` → `1`, bad `price` → `0`; if the array as a whole is invalid (for example an item with an empty name) → `[]` |
| `notes` | string, max 1000 | `""` |
| `confidence` | number 0–1 | `0.8` |

5. Clean up: extra spaces removed; the phone goes through `normalisePhone()`, and an invalid phone becomes `""`; confidence is rounded to 2 decimals.

**When the AI path gives up** (returns `null`, so the rules result is used):

- the HTTP status is not OK (logs `AI request failed with HTTP <status>; using rules.`);
- no `{ ... }` in the answer;
- `JSON.parse` throws, the request times out, or the network fails (logs only the error **name**, never the chat or the key);
- zod validation fails as a whole.

**Merging AI and rules** (`parseChat`):

```ts
return {
  ...ai,
  customerName: ai.customerName || rules.customerName,
  phone: ai.phone || rules.phone,
  city: ai.city || rules.city,
  address: ai.address || rules.address,
  items: ai.items.length ? ai.items : rules.items,
  notes: ai.notes || rules.notes,
};
```

So the AI wins on every field it filled; any empty field is filled from the rules parser. `confidence` and `engine: "ai"` come from the AI result.

The tests in `scripts/test-lib.ts` mock `fetch` to check both cases: valid AI JSON with gaps back-filled from rules, and fallback to rules on HTTP errors, bad JSON and network failures. The live Anthropic API was **not** called while writing this document.

### A.4 The rules engine (`parseChatRules`)

This is plain TypeScript with regular expressions. No network, no cost, runs in about a millisecond. It is used when there is no API key, when the AI fails, and to fill AI gaps. The seed script also uses it.

**Step 0 · Clean the input.** En and em dashes become `-`, non-breaking spaces become normal spaces, and the text is cut to 10,000 characters.

**Step 1 · Phone (`findPhones`).** A regex finds Pakistani mobiles with an optional `+`, `00` or `92` prefix, optional leading `0`, an optional bracket around the `03xx` part, and spaces, tabs, dots or dashes as separators. It is bounded by non-digits, so `Rs 4500` followed by `0300 1234567` on the next line is not glued into one number. Each match goes through `normalisePhone()` (see `docs/04-database.md`, section 5); duplicates are dropped. **The first valid phone is used.**

**Step 2 · Name (`findName`).** Tries these in order and stops at the first hit:

1. **A label** (`NAME_LABEL_RE`): `name`, `customer name`, `naam`, `nam`, `mera naam`, `meri naam`, `my name is`, `this is`, `I am`, `I'm`, `main`, `me`, followed by optional `is / hai / he / : / - / =`. The captured text is cleaned by `cleanName()`: cut at the first comma, digit, `!`, `?` or sentence end; cut at stop words like `hoon`, `here`, `phone`, `address`, `order`; must be 1 to 4 words and at least 3 letters; rejected if it contains a product word or starts with a non-name word such as `urgent`, `available`, `ok`, `order` (`NOT_NAME_RE`).
2. **The line just before the phone line**, if it "looks like a name" (`looksLikeName`): at most 40 chars, 1 to 4 words, letters only, no digits, no address cue, no product word, no city, no greeting, no chat words like `hai`, `kya`, `price`, `cod`, `delivery`.
3. **Text before the phone on the same line**: `Ayesha Tariq, 0321...` → the last comma-separated part.
4. **Text after the phone on the same line**: `0345 1112223 Hina Shah`.
5. **A short capitalised line right after the phone line**: `0300 1234567` then `Amna`.
6. **Any standalone line** that looks like a name and has 2 or more words.

The result is put in Title Case.

**Step 3 · Address (`findAddress`).**

1. **A label wins:** `address`, `add`, `pata`, `adress`, `addres` or `delivery address` followed by `:`, `-` or `=`. The rest of that line, minus any phone number, is the address if it is at least 6 characters.
2. Otherwise the text is split into **segments** (lines, then sentences). A segment is used only if it contains an **address cue** (`ADDRESS_CUE`): `house`, `h#`, `h no`, `flat`, `apartment`, `plot`, `street`, `st`, `gali`, `mohalla`, `sector`, `block`, `phase`, `road`, `lane`, `colony`, `town`, `scheme`, `society`, `chowk`, `bazar`, `near`, `nazdeek`, `opposite`, `plaza`, `tower`, `village`, `chak`, `ghar`, `dha`, `gulberg`, `cantt`, or an Islamabad sector like `G-11`. Inside the segment, the address starts at the first comma-part with a cue and no product word, and stops at a part that looks like a question (`?`, `kitna`, `kab`, `price`, `delivery charges`...) or a product. Phones, the word `address` / `pata`, and a leading customer name are removed. **The longest candidate wins.**
3. **Fallback:** the line right after the phone line, if it is at least 10 characters and has no product word.

**Step 4 · City (`findCity`).** Searched in the address first, then in the whole chat.

- A list of **44 cities** with spelling variants and short forms, e.g. `khi` / `krachi` → Karachi, `lhr` / `lahor` → Lahore, `isb` / `isl` → Islamabad, `pindi` / `rwp` → Rawalpindi, `fsd` / `lyallpur` → Faisalabad, `dg khan` → Dera Ghazi Khan, `wah` → Wah Cantt. Short aliases must be whole words. If several cities are named, **the last one wins** (cities usually end an address).
- **Only if no city is named**, well-known areas imply one (`AREA_HINTS`), checked in this order:

| Area clue | City |
| --- | --- |
| Islamabad sectors like `G-11`, `F-7/2`, `E-11/3` | Islamabad |
| Bahria Enclave, Bani Gala, Blue Area, Chak Shahzad, PWD, Gulberg Greens, B-17 | Islamabad |
| Saddar Rwp, Satellite Town, Chaklala, Westridge, Bahria Town Phase 1–8, Adiala, Peshawar Road | Rawalpindi |
| DHA, Defence, Gulberg, Johar Town, Model Town, Wapda Town, Iqbal Town, Garden Town, Faisal Town, Township, Cantt, Bahria Town, Valencia, Samanabad, Shadman, Askari and more | Lahore |
| Clifton, Gulshan(-e-Iqbal), Gulistan-e-Jauhar, Nazimabad, PECHS, Bahadurabad, Korangi, Malir, Saddar, Tariq Road, FB Area, Scheme 33, Landhi, Orangi, Lyari and more | Karachi |
| Susan Road, Peoples Colony, Madina Town, D Ground, Jinnah Colony, Satiana Road | Faisalabad |
| Bosan Road, Gulgasht, Shah Rukn, New Multan, Mumtazabad | Multan |
| Hayatabad, University Town, Board Bazar | Peshawar |

**Step 5 · Items (`findItems`).** Each segment is split into fragments on `,`, `;`, `+`, `&`, `aur`, `and`, `or` (before a number), and `sath mein`. Digit-group commas are removed first, so `Rs 4,250` and the Pakistani style `1,25,000` stay one number. A fragment becomes an item **only if it contains a product word** (a list of 101 words: `suit`, `lawn`, `chiffon`, `dupatta`, `kurti`, `shawl`, `jhumka`, `bangles`, `clutch`, `cream`, `cake`, `khaddar`, `velvet`, `set`, `piece`...). Address-only and name-label fragments are skipped.

*Price formats* (`PRICE_PATTERNS`, tried in this order; the amount must be between 50 and 1,000,000):

| Format | Example | Read as |
| --- | --- | --- |
| thousands with `k` | `4.5k`, `Rs 4k`, `12 K` | 4500, 4000, 12000 |
| `hazar` | `4 hazar`, `5 hazaar` | 4000, 5000 |
| unit price | `350 each`, `1200 per piece`, `950/pc`, `800 ka ek` | 350, 1200, 950, 800 |
| currency before | `Rs 3450`, `PKR 2,900`, `rupay 1200` | 3450, 2900, 1200 |
| currency or "wala" after | `3450/-`, `3450 rs`, `3450 wala` | 3450 |
| symbol or label | `@ 1200`, `= 1200`, `price: 1200`, `rate 1200` | 1200 |
| dash | `glass bangles - 650` | 650 |
| bare trailing number (fallback) | `glass bangles 650` (must be ≥ 100) | 650 |

A price found in a fragment **without** a product word (an "orphan price", e.g. `Rs 3450 wala` on its own) is kept and later given, in order, to items that have no price.

*Quantity formats* (`extractQty`, must be 1 to 99, default 1):

| Format | Example |
| --- | --- |
| `2x`, `x2`, `qty: 2`, `2 pcs`, `2 nos`, `2 adad` | `2x brownies` |
| number at the start, before a word | `2 lawn suits` |
| number before a plural product | `3 dupattas`, `2 bags` |
| number words before a product (up to 2 words between) | `ek` / `aik` / `one` / `a` / `single` = 1, `do` / `two` / `pair` = 2, `teen` = 3, `char` / `chaar` = 4, `panch` / `paanch` = 5, `chay` / `che` = 6 |

Special case: `do` right after `bhej`, `de`, `kar`, `send`, `confirm`... is the Urdu verb "give / do", not the number two. So `bhej do lawn suit` is quantity **1**, while `do lawn suit` is quantity **2**.

The item name is what is left after removing greetings (`AOA`, `salam`, `sis`, `api`, `bhai`...), filler words (`mujhe`, `chahiye`, `wala`, `please`, `order`, `bhej dein`...), the price and the quantity. Max 120 characters, at least 3.

**Step 6 · Notes (`findNotes`).** Any segment mentioning `size`, `colour` / `rang`, `jaldi`, `urgent`, `gift`, `kal tak`, `evening`, `subah`, `shaam`, `call before`, `gate`, `guard`, `small` / `medium` / `large` / `xl`, `stitch` and similar, and not part of the address. Max 500 characters.

**Step 7 · Confidence.** A simple checklist:

| Found | Points |
| --- | --- |
| a name | 0.20 |
| a valid phone | 0.25 |
| a city | 0.15 |
| an address of 10+ characters | 0.20 |
| at least one item | 0.10 |
| every item has a price | 0.10 |
| **Maximum** | **1.00** |

### A.5 Four worked examples (real input, real output)

Run from the `app/` folder with:

```bash
npx tsx -e 'import("./src/lib/parse-chat.ts").then(({ parseChatRules }) => console.log(JSON.stringify(parseChatRules("<chat>"), null, 2)))'
```

All names and numbers below are fictional.

#### Example 1 · Labelled Roman Urdu chat, no prices

Input:

```text
Assalam o alaikum! Mujhe do embroidered chiffon formal suit aur ek chiffon dupatta chahiye.
Naam: Maryam Tariq
+92 321 5546677
House 12, Street 5, G-11/2, Islamabad
COD pe bhej dein please
```

Output:

```json
{
  "customerName": "Maryam Tariq",
  "phone": "03215546677",
  "city": "Islamabad",
  "address": "House 12, Street 5, G-11/2, Islamabad",
  "items": [
    { "name": "Embroidered chiffon formal suit", "qty": 2, "price": 0 },
    { "name": "Chiffon dupatta", "qty": 1, "price": 0 }
  ],
  "notes": "",
  "confidence": 0.9,
  "engine": "rules"
}
```

What happened: `Naam:` gave the name; `+92 321 ...` was normalised; `aur` split the two items; `do` → 2 and `ek` → 1. No prices were written, so both prices are `0` and the "all items priced" 0.1 is missing (0.9). Staff type the prices in the draft.

#### Example 2 · One long line, price with "wala"

Input:

```text
Hira here, 0321 4567890. Maroon lawn suit Rs 4,250 wala chahiye. House 12, Street 4, Model Town Lahore
```

Output:

```json
{
  "customerName": "Hira Here",
  "phone": "03214567890",
  "city": "Lahore",
  "address": "House 12, Street 4, Model Town Lahore",
  "items": [
    { "name": "Maroon lawn suit", "qty": 1, "price": 4250 }
  ],
  "notes": "",
  "confidence": 1,
  "engine": "rules"
}
```

What happened: phone, address, city and item are all right, and `Rs 4,250` kept its comma correctly. **But the name is wrong**: `Hira Here` instead of `Hira`. No name label matched, so the parser took the text before the phone on the same line (`Hira here`). The word `here` is a stop word only inside the label path (`cleanName`), not in `looksLikeName`. Confidence is still 1.0, because confidence only checks that a field was **found**, not that it is correct. This is why the draft is always reviewed before saving.

#### Example 3 · List style, `k` prices, no city written

Input:

```text
AOA sis
2x chiffon dupatta 1.2k each
kundan jhumka set 1450
Sana Javed
+92 300 2218765
Flat B-12, Block 13-D, Gulshan-e-Iqbal
shaam ko deliver karna please
```

Output:

```json
{
  "customerName": "Sana Javed",
  "phone": "03002218765",
  "city": "Karachi",
  "address": "Flat B-12, Block 13-D, Gulshan-e-Iqbal",
  "items": [
    { "name": "Chiffon dupatta each", "qty": 2, "price": 1200 },
    { "name": "Kundan jhumka set", "qty": 1, "price": 1450 }
  ],
  "notes": "shaam ko deliver karna please",
  "confidence": 1,
  "engine": "rules"
}
```

What happened: no city was written, so `Gulshan-e-Iqbal` mapped to **Karachi** through the area hints. `1.2k` → 1200, `2x` → 2, the bare `1450` was used as the jhumka price. The name came from the line before the phone. `shaam` (evening) made the last line a note. Small flaw: the item name is `Chiffon dupatta each`, because the `k` pattern matched first and left the word `each` behind.

#### Example 4 · Thin chat

Input:

```text
ye wala suit chahiye 3450 wala, pindi bhej dein. number 0333-5512340
```

Output:

```json
{
  "customerName": "",
  "phone": "03335512340",
  "city": "Rawalpindi",
  "address": "",
  "items": [
    { "name": "Suit", "qty": 1, "price": 3450 }
  ],
  "notes": "",
  "confidence": 0.6,
  "engine": "rules"
}
```

What happened: `pindi` → Rawalpindi, `3450 wala` → price, the filler words `ye wala ... chahiye` were removed from the item name. There is no name and no address cue, so both are empty. Confidence 0.25 + 0.15 + 0.1 + 0.1 = 0.6 → the UI says "Check the highlighted gaps", and the form will not save until a name and address are filled in.

### A.6 Parser limitations (honest notes)

- **No measured real-world accuracy.** The seed dry run (`npx tsx scripts/seed.ts --dry-run`) reports "Parser matched 53/53 seeded chats", and `scripts/test-lib.ts` has 33 passing tests. Both use chats the team wrote, so they show the parser works on the patterns we expected, not how often it is right on real customers' messages.
- **Confidence means "found", not "correct"** (see Example 2).
- **Names** can pick up a neighbouring word (`Hira Here`). Names written only in Urdu script are not detected: the name patterns accept Latin letters only.
- **Urdu script** in general: phones and numbers still work, but cities, product words and address cues are Roman/English only.
- **DHA, Cantt, Bahria Town, Gulberg, Saddar** exist in more than one city. When no city is written, the area hints pick one fixed city (DHA → Lahore, Saddar → Karachi).
- **Only the first phone** is used. If the customer sends the shop's number or a second number first, staff must fix it.
- **Product words** are mostly clothing, jewellery, cosmetics and baked goods. A shop selling, say, phone covers would see items missed until words are added to `PRODUCT_WORDS`.
- **AI path privacy:** when `ANTHROPIC_API_KEY` is set, the first 6,000 characters of the chat (including the customer's name, phone and address) are sent to Anthropic. Without the key, nothing leaves the server.
- **AI cost and speed:** one API call per "Read chat" click, up to 12 seconds before falling back. There is no caching.

---

## Part B · The risk engine

### B.1 The idea

A refused COD parcel costs the seller courier fees both ways and blocks stock for days. Pakka gives every order a **risk score from 0 to 100** with plain-language reasons, so the seller can call, ask for advance payment, or cancel **before** shipping.

The core is one **pure function**, `scoreRisk(input)` in `src/lib/risk.ts`. "Pure" means no database and no network: the same input always gives the same score. That is why it can run both on the server (when saving) and in the browser (live preview in `src/components/capture/order-draft-form.tsx`).

Input (`RiskInput`): `phone`, `address`, `city`, `total`, `history: { previousOrders, returned }`, and optional `confirmedViaLink`.

### B.2 Every rule, with exact weights

Rules are checked in this order. Each rule that fires adds one line to `risk_reasons`.

| # | Rule | Points | Reason text saved |
| --- | --- | --- | --- |
| 1 | Phone missing or not a valid Pakistani mobile (`normalisePhone` returns `null`) | **+30** | `Phone number is missing or not a valid Pakistani mobile (+30)` |
| 2 | Customer refused / returned earlier orders in this shop | **+40 each, max +80** (`RETURN_PENALTY = 40`, `RETURN_PENALTY_CAP = 80`) | `Refused / returned 2 earlier orders (+80)` |
| 3a | Address shorter than 15 characters (after trim) | **+20** | `Address is too short to deliver reliably (+20)` |
| 3b | Otherwise, address has no house / street / block cue | **+20** | `Address has no house / street / block details (+20)` |
| 4 | Total above Rs 8,000 (`HIGH_VALUE_THRESHOLD = 8000`, strictly greater) | **+10** | `High-value COD order over Rs 8,000 (+10)` |
| 5 | New customer: `previousOrders <= 0` | **+10** | `New customer, no order history (+10)` |
| 6 | Customer confirmed via the pakka link | **−30** | `Customer confirmed the order via pakka link (−30)` |

Rules 3a and 3b never both fire (it is `if ... else if`), so the address rule adds at most 20.

**The risk engine's address cue** (`hasAddressCue`) is its own regex, a little different from the parser's: `house`, `h#`, `h no`, `hno`, `flat`, `apartment`, `apt`, `plot`, `street`, `st`, `gali`, `mohalla`, `sector`, `block`, `phase`, `road`, `rd`, `lane`, `colony`, `town`, `scheme`, `society`, `chowk`, `bazar`, `near`, `opposite`, `opp`, `plaza`, `tower`, `village`, `chak`, **or any number** like `23`, `9-A`, `118/B`. So `Qasim Bela wala area` fails (no cue, no number) but `House 7, Gali 3` passes.

**Clamping.** The final score is `max(0, min(100, score))`. The highest possible raw sum is 30 + 80 + 20 + 10 + 10 = 150, which is cut to 100. The database also checks `risk_score BETWEEN 0 AND 100` (`orders_risk_score_range`).

**What "history" means** (`getPhoneHistory` in `src/lib/orders.ts`): orders in the **same shop** for the **same normalised phone**, excluding the order being scored.

- `previousOrders` = orders not `cancelled` (open orders like `awaiting` count too).
- `returned` = orders with status `returned`.

Note: `city` is part of the input but no rule uses it today.

### B.3 Bands

`riskBand(score)`:

| Band | Score | Used for |
| --- | --- | --- |
| low | 0 to 29 | "Low risk" badge, `ok` tone, shield-check icon |
| medium | 30 to 59 | "Medium risk" badge, `warn` tone |
| high | 60 to 100 | "High risk" badge, `danger` tone; listed in "Needs action" while open; counted as "blocked" when cancelled |

`RISK_BAND_RANGE` holds the same ranges for the risk filter on the orders list. The badge is `RiskBadge` in `src/components/ui/badge.tsx`.

### B.4 Worked examples

All rows below were computed by running `scoreRisk` and `riskBand` with `npx tsx`. Addresses and phones are fictional (taken from the seed data).

| Case | Phone | Address | Total | History (previous / returned) | Confirmed via link | Rules fired | Score | Band |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A. Loyal customer, confirmed | `0321-4567812` | House 23, Street 4, Block J, Johar Town | 3,650 | 4 / 0 | yes | −30 | **0** | low |
| B. Brand-new customer, good details | `03001234567` | House 9, Street 3, DHA Phase 5 | 3,650 | 0 / 0 | no | new +10 | **10** | low |
| C. New, bad phone, vague address, expensive | `0300-12345` | Qasim Bela wala area | 9,250 | 0 / 0 | no | +30, +20 (no cue), +10, +10 | **70** | high |
| D. Repeat refuser | `03315567890` | House 9, Gali 11, Mohalla Raja Bazar | 9,300 | 3 / 2 | no | +80, +10 | **90** | high |
| E. Worse refuser who confirmed | `03315567890` | House 9, Gali 11, Mohalla Raja Bazar | 7,050 | 4 / 3 | yes | +80 (capped), −30 | **50** | medium |
| F. One refusal, landmark-only address | `03134478120` | Jamia Masjid ke nazdeek, Ghaziabad | 2,850 | 2 / 1 | no | +40, +20 (no cue) | **60** | high |

Lessons from the table:

- Case C: four small problems add up to "high" even with no bad history.
- Case E: three refusals are capped at +80, and a link confirmation (−30) brings a known refuser down to **medium**. A seller should still look at the reasons, not only the colour.
- Case F: `nazdeek` ("near" in Urdu) is an address cue for the **parser** but not for the **risk engine**, so the landmark-only address gets +20.

### B.5 When an order's risk is (re)calculated

| Moment | Where in code | What is passed | Saved? |
| --- | --- | --- | --- |
| Staff edits the draft on `/app/capture` | `order-draft-form.tsx` calls `scoreRisk` in the browser, with history from `lookupCustomerAction` | live draft values; history `0/0` until the phone lookup returns | No, preview only |
| Staff saves the order | `createOrderAction` → `assessRisk(...)` inside the save transaction, **before** the customer upsert and order insert | phone, address, city, total; real history | Yes |
| Staff changes the order's city or address | `updateOrderDetailsAction` → `assessRisk` with `excludeOrderId` and `confirmedViaLink` = "does a `customer_confirmed` event exist?" | new address and city | Yes, only for `new` / `awaiting` / `confirmed`. A notes-only edit does **not** re-score, so cancelled orders keep the score that "Rs saved" counts |
| Customer taps "Haan, order pakka hai" on `/c/[token]` | `confirmOrderAction` → `assessRisk(..., confirmedViaLink: true)` under a row lock | current address from the locked row | Yes, with the **−30 credit**; status becomes `confirmed` |
| Customer corrects the address on `/c/[token]` | `updateAddressAction` → `assessRisk` | new address and city | Yes (only possible while `new` / `awaiting`, so there is no confirm credit yet) |
| Staff marks another order `delivered` or `returned` | `changeStatusAction` → `rescoreOpenOrders(shopId, customerId, tx, { exceptOrderId })` | each open order of that customer, keeping its link-confirm credit | Yes, for all the customer's `new` / `awaiting` / `confirmed` orders, rows locked with `FOR UPDATE` |

Not re-scored: marking shipped, marking cancelled (by staff or customer), sending the link, and **staff marking an order confirmed by hand**. A phone-call confirmation does **not** get the −30 credit; only the customer's own tap on the link does, because that is proof from the customer.

```mermaid
flowchart LR
    A["Order saved: score with history"] --> B["Customer confirms on link: rescore with -30"]
    A --> C["Address changed by staff or customer: rescore"]
    D["Another order of same customer delivered or returned"] --> E["rescoreOpenOrders: rescore all open orders of that customer"]
    E --> F["Example: a same-day second order from a refuser jumps to high"]
```

### B.6 Customer trust badge (`customerTrust`)

Shown on the customers list, the customer page and the customer card on each order. The customer screens use the counts from `listCustomers` / `getCustomer` (see `docs/04-database.md`, section 7.1); the order page uses the customer's other orders from `getOrder` (`customerHistory`). Checked in this order:

| Badge | Rule | Real output for |
| --- | --- | --- |
| `risky` | 2 or more returned orders | 4 orders, 2 returned, 0 delivered |
| `watch` | exactly 1 returned order | 2 orders, 1 returned, 1 delivered |
| `trusted` | no returns and 2 or more delivered | 5 orders, 0 returned, 3 delivered |
| `new` | everything else | 1 order, 0 returned, 1 delivered |

(`orderCount` is passed in but not used by the rule.)

### B.7 "Rs saved"

`RTO_COST_PKR = 350` in `src/lib/risk.ts`: the code comment calls it the "average courier + handling cost of one refused COD parcel (PKR)". The dashboard shows **Rs saved = (cancelled orders with risk ≥ 60) × 350**. With the demo seed this is 7 × 350 = **Rs 2,450**.

Be honest in the demo: Rs 350 is a **planning estimate, not a measured number**, and the KPI assumes every high-risk order that was cancelled would have been refused. It is a reasonable signal, not an accounting figure.

### B.8 Risk engine limitations (honest notes)

- **Hand-picked weights.** The points (+30, +40, +20, +10, −30) and the 60 / 30 thresholds were chosen by the team from how sellers describe fake orders. They were **not** trained or tested on real delivery data.
- **History is per shop.** A buyer who refused parcels at 10 other shops looks "new" (+10 only) in yours. There is no shared blacklist.
- **Only the phone identifies a customer.** A refuser using a new SIM starts clean.
- **Address check is shallow.** A fake address with a number in it (`House 1`) passes the cue test. The engine does not check that the area exists in the city.
- **City is not used** in any rule, although it is passed in.
- **Open orders count as history.** Two `awaiting` orders from a new number make the second one "not new". This is a small loophole for fake orders placed in bursts.
- **The −30 credit can hide bad history** (Case E above). The reasons list still shows the refusals.

---

## Part C · Possible improvements (not built)

These are ideas for future work. None of them exist in the code today.

| Area | Idea |
| --- | --- |
| Parser accuracy | Collect real (consented, anonymised) chats and measure field-level accuracy for both engines |
| Parser | Urdu-script names and cities; per-shop product word lists; pick the customer's phone, not the first phone |
| Parser | Show a per-field confidence instead of one number, so staff know exactly what to check |
| AI path | Cache results per chat; use the AI only when the rules confidence is low, to save cost |
| AI path | Strip or mask the phone before sending to the AI and use the rules phone instead, for privacy |
| Risk | Learn weights from each shop's own delivered / returned history once it has enough orders |
| Risk | Shared, privacy-safe "refused parcels" signal across shops (needs consent and legal review) |
| Risk | Check the address area against the city (e.g. `Clifton` with city `Lahore` is suspicious) |
| Risk | Let the owner set their own courier cost instead of the fixed Rs 350 |
| Risk | Give partial credit for a recorded phone-call confirmation |
