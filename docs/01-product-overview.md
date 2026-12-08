# 01 · Product overview

**Pakka** helps Pakistani Cash-on-Delivery (COD) sellers who take orders in Instagram, Facebook and WhatsApp chats. The seller pastes a chat, Pakka turns it into a clean order, the customer confirms it from a WhatsApp link, and a risk score warns the seller before a fake or refused parcel leaves the house.

- Live app: https://air-webthon-competition.vercel.app
- Code: https://github.com/hassaankhalid225/Pakka-COD-Orders
- Built at Air Webathon '26 (Air University, Islamabad, 6 Dec 2026) by Hassaan Khalid, Usman Shoukat, Yumna Aziz and Hamna, University of Sargodha.

> This document explains **what** Pakka is and **why** it exists. For how the code works, see the other docs listed in [README.md](./README.md), starting with [02-features-guide.md](./02-features-guide.md). Where this file and `docs/SPEC.md` (the original plan) differ, the code is the truth and this file follows the code.

---

## 1. The problem

### How small online shops in Pakistan sell today

1. A customer sees a post on Instagram or Facebook.
2. They send a DM or WhatsApp message, often in Roman Urdu mixed with English: *"Salam, ye maroon suit chahiye, Rs 4250 wala, ghar ka address ye hai..."*
3. The seller copies the name, phone, address and items **by hand** into a notebook or an Excel sheet.
4. The seller books a courier, almost always **Cash on Delivery**, because that is how most Pakistani customers trust online shops.
5. The parcel goes out. Sometimes the customer pays. Sometimes they refuse it at the door, the phone is off, or the order was never real.

### What goes wrong

| Problem | What it costs the seller |
| --- | --- |
| **Manual copying** | Time every night, typing mistakes in phone numbers and addresses, orders lost in long chats. |
| **Refused and fake COD parcels** (called **RTO**, "return to origin") | The seller pays the courier fee, often both ways, and gets nothing. Sellers and courier staff commonly describe 20–30% of social-commerce COD parcels coming back. This is a market estimate we used for planning, **not a number we measured**. |
| **Stock stuck in transit** | A returned item sits with the courier for about a week and cannot be sold. |
| **No memory of bad buyers** | Nothing tells the seller that this phone number refused a parcel last month. |
| **No proof the customer really wants it** | "Haan bhej dein" in a DM is easy to forget. There is no clear "yes, I will pay" step. |

The landing page shows this as an **illustrative** week for a home seller (`src/components/landing/problem.tsx`): 60 COD orders, about 15 refused, Rs 250–400 lost per return, about Rs 4,500 lost per week. The page itself labels these numbers "Illustrative" and says they describe "a typical social seller, not Pakka users".

---

## 2. Who the customer is

Pakka's paying customer is the **seller**, not the shopper.

- Home businesses and small shops that sell through **Instagram, Facebook and WhatsApp**.
- Typical products (from `src/components/landing/audience-strip.tsx`): lawn and pret clothes, cosmetics, home bakers, handmade jewellery, kids wear, perfumes.
- Size: roughly **10–200 COD orders a week** (from `docs/SPEC.md`).
- Often one owner plus one or two helpers who pack and ship.
- Comfortable with WhatsApp and copy-paste, not with complex software.

The demo shop in the seed data is **Zara's Closet**, a fictional lawn-suit seller in Lahore (`scripts/seed.ts`).

---

## 3. Founder answers

| Question | Answer |
| --- | --- |
| **Who is the customer?** | Pakistani social-commerce sellers (Instagram, Facebook, WhatsApp home businesses) doing about 10–200 COD orders a week. |
| **What is the pain?** | Orders arrive as messy Roman Urdu + English chats and are copied by hand. A large share of COD parcels are refused or fake, and each one costs a courier fee and a week of stuck stock. |
| **Why would they pay?** | Pakka counts the money it saves. Each high-risk order that is cancelled before shipping is counted as **Rs 350** not lost (`RTO_COST_PKR` in `src/lib/risk.ts`). Three such orders a month (Rs 1,050) already cover the Rs 999 Pro price. |
| **Why is it better than now?** | Paste a chat and the order fills in by itself. Every order gets a customer confirmation link before it ships. A risk score with plain reasons flags weak addresses and repeat refusers. Confirmed orders export straight to a courier CSV. |

---

## 4. How Pakka solves it, end to end

### The journey in one picture

```mermaid
flowchart LR
    A["Customer sends order<br/>in a chat"] --> B["Seller pastes chat<br/>into Pakka"]
    B --> C["Pakka reads it<br/>AI or rules parser"]
    C --> D["Seller checks draft<br/>risk score shows live"]
    D --> E["Order saved<br/>status: awaiting"]
    E --> F["Seller sends<br/>WhatsApp confirm link"]
    F --> G{"Customer opens<br/>/c/token"}
    G -->|"Haan, order pakka hai"| H["Confirmed<br/>risk minus 30"]
    G -->|"Address theek karein"| E
    G -->|"Cancel order"| X["Cancelled"]
    H --> I["Courier CSV<br/>confirmed orders only"]
    I --> J["Shipped"]
    J --> K["Delivered"]
    J --> L["Returned"]
```

### Step by step

| Step | What the seller sees | What the code does |
| --- | --- | --- |
| **1. Paste a chat** | `/app/capture`, the "Paste a chat" screen. Sample chips are there for a quick try (`src/components/capture/samples.ts`). | `parseChat()` in `src/lib/parse-chat.ts`. If `ANTHROPIC_API_KEY` is set it calls the Claude Messages API (default model `claude-haiku-5-5`, or `ANTHROPIC_MODEL` if set) with a 12-second timeout. If there is no key, the call fails, or it times out, the **rules parser** (`parseChatRules`) is used. Any field the AI leaves empty is filled from the rules result. The screen says which engine read the chat. |
| **2. Check the draft** | Name, phone, city, address, items and prices are filled in. The risk score updates as you edit. A returning customer is recognised by phone. | Risk is scored by `scoreRisk()` in `src/lib/risk.ts`. Phones are normalised to `03XXXXXXXXX` by `src/lib/phone.ts`. |
| **3. Save** | Click **Save order**. You land on the new order page. | `src/app/app/capture/actions.ts`: in one database transaction it re-scores risk, creates or updates the customer (unique per shop + phone), gives the order a code like `PK-1042`, saves it with status **awaiting**, creates a random confirm token, and writes a `created` event to the timeline. |
| **4. Send the confirm link** | "Pakka link" card → **Send on WhatsApp**. WhatsApp opens with a ready Roman Urdu message. | `confirmMessage()` and `waLink()` in `src/lib/format.ts` build a `wa.me` link. A `link_sent` event is logged. Pakka does **not** send messages itself; the seller presses Send in their own WhatsApp. |
| **5. Customer decides** | The customer opens `/c/[token]` on their phone. No app, no account. They see the shop name, items, total and address. | `src/app/c/[token]/actions.ts`. Three actions, allowed only while the order is `new` or `awaiting` (`customerCanAct()` in `src/lib/status.ts`): **confirm** (status → `confirmed`, risk re-scored with −30), **fix address** (address updated, risk re-scored), **cancel** (status → `cancelled`). Each writes an event. |
| **6. Ship only confirmed orders** | Orders page → **Courier CSV (n)**. | `src/app/api/export/orders/route.ts` returns confirmed orders by default, with the columns couriers use for bulk upload. |
| **7. Close the loop** | **Next step** on the order: shipped → delivered or returned. | Allowed moves are in `NEXT_STATUSES` in `src/lib/status.ts`. Returned orders raise the risk score of that phone's next order. |
| **8. See the money** | Dashboard `/app`: orders this week, % confirmed, RTO rate (30 days), cash collected (owner only), **Rs saved by Pakka**, pipeline, needs action, recent activity. | `getDashboardStats()` in `src/lib/orders.ts`. |

### The risk score in plain words

Every order gets a score from 0 to 100, with a reason for every point (`src/lib/risk.ts`):

| Signal | Points |
| --- | --- |
| Phone missing or not a valid Pakistani mobile | +30 |
| Each earlier returned order from the same phone in this shop | +40 each, at most +80 |
| Address shorter than 15 characters, or with no house / street / block type detail | +20 |
| COD total over Rs 8,000 | +10 |
| New customer (no earlier orders) | +10 |
| Customer confirmed through the pakka link | −30 |

Bands: **0–29 low, 30–59 medium, 60+ high**. The score is a set of simple rules that a seller can read and argue with. There is no hidden model behind it.

### How "Rs saved" is counted

In `src/lib/orders.ts`:

```
Rs saved = (orders with status "cancelled" AND risk score >= 60) × RTO_COST_PKR
RTO_COST_PKR = 350   (src/lib/risk.ts)
```

So every high-risk order that was cancelled before it shipped (by the seller, staff or the customer) counts as one return the seller did not pay for. It is an **estimate**, not a measured saving: we cannot know for sure that each of those parcels would have come back.

---

## 5. User roles

There are two logged-in roles and one public visitor. Roles are stored in `users.role` (`owner` or `staff`, `src/db/schema.ts`). Permissions live in one place, `can(user, action)` in `src/lib/permissions.ts`, and are checked **on the server** inside every action.

| What | Owner | Staff | Customer (no login) |
| --- | --- | --- | --- |
| How they get access | Signs up at `/signup`. This creates the shop and the owner account together. | Added by the owner at `/app/team` (name, email, temporary password). | Gets a `/c/[token]` link on WhatsApp. |
| Capture and save orders (`order.create`) | Yes | Yes | No |
| Edit orders and move statuses (`order.update`) | Yes | Yes | No |
| Delete orders (`order.delete`) | Yes | No (button disabled, server refuses) | No |
| Manage the team (`team.manage`) | Yes | No (Team menu item hidden; if opened by URL the page is read-only and the server refuses changes) | No |
| See cash collected / revenue (`revenue.view`) | Yes | No | No |
| Download the courier CSV (`order.export`) | Yes | No | No |
| See their own order, confirm, fix address, cancel | n/a | n/a | Yes, only for that one order and only while it is `new` or `awaiting` |

The owner cannot be removed from the team (`src/app/app/team/actions.ts`). A removed staff member loses access on their next request, because the session code reads the user from the database every time (`src/lib/auth/session.ts`).

---

## 6. Pricing plans

These are the plans **exactly as shown on the landing page** (`src/components/landing/pricing.tsx`). Prices are in PKR.

| Plan | Price | Who it is for | What is included | Button |
| --- | --- | --- | --- | --- |
| **Free** | Rs 0, forever | "Try it on this week's orders." | 50 orders a month · Chat-to-order capture · Customer confirm links · Risk score on every order · Owner account | Start free |
| **Pro** (marked "Most sellers") | Rs 999 per month | "For sellers doing 10–50 orders a week." | Unlimited orders · Everything in Free · Up to 3 staff · Customer trust history · "Rs saved" report | Start with Pro |
| **Business** | Rs 2,499 per month | "For teams packing 200+ parcels a week." | Everything in Pro · Unlimited staff · Multiple shop numbers · Priority WhatsApp support | Talk to us |

Footnote on the page: *"Prices in PKR. Every plan starts on Free — upgrade when you outgrow 50 orders."*

> **Important: plans are not enforced in the app yet.** All three buttons go to `/signup`. There is no plan column in the database (`src/db/schema.ts`), no 50-order limit, no staff limit and no payment step. Every shop gets every feature today. Billing is planned work, not built work.

---

## 7. Business model and unit economics

### How Pakka makes money

A simple monthly subscription per shop (the plans above). Free brings sellers in with no risk. Pro is the main plan. Business is for bigger teams.

### Why a seller would pay, in numbers from the code

The only cost number in the code is the return cost: **`RTO_COST_PKR = 350`** (`src/lib/risk.ts`), the average courier and handling loss of one refused COD parcel.

| Plan | Monthly price | Avoided returns needed to pay for it | Math |
| --- | --- | --- | --- |
| Pro | Rs 999 | **3 a month** | 3 × 350 = Rs 1,050 |
| Business | Rs 2,499 | **8 a month** | 8 × 350 = Rs 2,800 |

The landing page says the same: "Three of those a month (Rs 1,050) already cover Pro".

Take the illustrative seller from the landing page: 60 orders a week, about 15 returns. If confirmation and risk checks stop even **one return a week**, that is about Rs 1,400 a month saved, more than the Pro price. Every avoided return after that is profit for the seller. The dashboard's **Rs saved** card shows this number so the seller can see the value for themselves.

### Our costs (honest view)

- **Hosting:** Vercel (app) and Neon Postgres (database). Both are usage-based. We have not measured cost per shop yet.
- **AI:** optional. One Claude call per pasted chat, only if `ANTHROPIC_API_KEY` is set, capped at 800 output tokens and 6,000 characters of chat (`src/lib/parse-chat.ts`). Without a key, the rules parser costs nothing extra. So AI cost can be kept off for Free users and on for paid users.
- **Messaging:** zero. Pakka uses `wa.me` links, so the seller sends from their own WhatsApp. There are no per-message fees.

We have **no real revenue or user numbers yet**. Everything above is a model, not a result.

---

## 8. Competitive landscape

Described in general terms. We have not measured market share or user counts for any of these.

| What sellers use today | What it does well | Where it falls short for COD sellers |
| --- | --- | --- |
| **Notebook / register or Excel** | Free, familiar, no setup. | All copying is by hand. No confirmation step. No memory of refusers across months. No dashboard. |
| **WhatsApp Business app** (labels, catalogue, quick replies) | Already where the customer is. | Chats are not turned into orders. No risk score, no courier sheet, no shared view for staff. |
| **Generic order / inventory / store apps** | Good for stock and catalogues. | Built for website checkouts, not chat orders in Roman Urdu. They do not focus on the real loss: refused COD parcels. |
| **Courier merchant portals** | Book parcels and track them. | They act after the order is shipped. They do not read chats or ask the customer to confirm first. |
| **WhatsApp chatbots** | Can automate replies. | Need the WhatsApp Business API, approval and per-message fees. Many sellers do not want a bot talking to their customers. |

Pakka sits **between the chat and the courier**: the exact point where a fake order can still be stopped cheaply.

---

## 9. What makes Pakka original

1. **Built for how Pakistani customers actually write.** The rules parser understands `03xx` and `+92` phones, prices like `Rs 2,400/-` or `2400 wala`, quantity words like `2x` and `do`, address words like `gali`, `mohalla`, `sector` and `block`, and many city names and short forms (`lhr`, `isb`, `pindi`, `khi`) (`src/lib/parse-chat.ts`).
2. **Works without AI.** AI is optional. The rules engine always runs and fills any gaps, so the product works with no API key and no extra cost.
3. **A "pakka" step before shipping.** The customer confirms on a one-page link with Roman Urdu buttons ("Haan, order pakka hai", "Address theek karein", "Cancel order"). No app or login is needed. The link uses a 144-bit random token (`src/lib/tokens.ts`).
4. **Risk you can read.** Every point in the score has a plain reason. Sellers can see why an order is flagged.
5. **Shows its own value.** The "Rs saved" number connects the product directly to money in the seller's pocket.
6. **Courier sheet that only holds pakka orders.** The CSV export defaults to confirmed orders and protects against spreadsheet formula tricks in names (`src/app/api/export/orders/route.ts`).

---

## 10. What is built and what is planned

| Built and working in the code | Planned, **not built** |
| --- | --- |
| Paste-a-chat capture with AI or rules parser | Plan limits and billing (Free / Pro / Business) |
| Customer confirmation page `/c/[token]` | Direct courier booking through courier APIs instead of a CSV |
| Risk score with reasons, customer trust badges | A shared refuser list across shops |
| Dashboard with RTO rate and Rs saved | Instagram DM import |
| Owner / staff roles, team management | Automatic WhatsApp reminders for orders unconfirmed after 24 hours |
| Courier CSV export | Measured savings data from real sellers |

Most planned items come from the "What's next?" answer in [DEMO.md](./DEMO.md); the plan-limits row comes from the pricing note above. See [09-future-scope.md](./09-future-scope.md) for the full roadmap, and [02-features-guide.md](./02-features-guide.md) for every screen that is built today.
