# 09 · Future scope and roadmap

This page explains where Pakka goes after the hackathon. It is a plan, not a list of features
that exist. Everything under "Future" below is **not built yet** unless the text says
"already built".

We read the code before writing this page, so nothing that already works is listed as future
work. Where the original plan (`docs/SPEC.md`) and the code differ, the code is the truth. For what
is built today, see [02-features-guide.md](./02-features-guide.md); for the business side, see
[01-product-overview.md](./01-product-overview.md).

---

## 1. What Pakka does today (the starting point)

Built at Air Webathon '26 (6 Dec 2026) and live at https://air-webthon-competition.vercel.app.

| Area | What exists now | Where in the code |
| --- | --- | --- |
| Chat to order | Paste a chat (max 10,000 characters). Claude reads it if `ANTHROPIC_API_KEY` is set (model from `ANTHROPIC_MODEL`, default `claude-haiku-5-5`, 12-second timeout, `max_tokens` 800). Otherwise, or on any failure, the rules parser reads it. Empty AI fields are filled from the rules result. | `src/lib/parse-chat.ts` (`parseChat`, `parseChatRules`), `src/app/app/capture/actions.ts` |
| Rules parser | Pakistani phone formats, 45 cities with aliases, area hints (DHA, Gulberg, Clifton, F-7 ...), price and quantity words, address cues. Latin script only. | `src/lib/parse-chat.ts` |
| Customer confirm link | Seller taps **Send on WhatsApp**, which opens `wa.me` with a Roman Urdu message. The seller must press send by hand. Customer can confirm, fix the address or cancel on `/c/[token]` while the order is `new` or `awaiting`. | `src/lib/format.ts` (`waLink`, `confirmMessage`), `src/app/c/[token]/actions.ts`, `src/lib/tokens.ts` |
| Risk score | 0–100 with reasons. Bad phone +30, each earlier return +40 (cap +80), weak address +20, COD over Rs 8,000 +10, new customer +10, confirmed by link −30. Open orders are re-scored when a parcel is returned or delivered. | `src/lib/risk.ts` (`scoreRisk`), `src/lib/orders.ts` (`rescoreOpenOrders`) |
| History scope | Risk history and customer trust look **only inside one shop** (customers are unique per `shop_id` + `phone`). | `src/db/schema.ts` (`customers_shop_phone_uq`) |
| Dashboard | Orders this week vs last week, % confirmed, RTO rate (30 days), cash collected (owner only), Rs saved (high-risk orders cancelled × Rs 350), pipeline, "needs action" (unconfirmed over 24h or risk 60+), last 10 events, 14-day sparkline. | `src/lib/orders.ts` (`getDashboardStats`), `src/lib/dashboard-extra.ts` |
| Orders | Status machine `new → awaiting → confirmed → shipped → delivered / returned`, cancel from the first three. List shows up to 100 orders (`LIST_LIMIT`). Owner can hard-delete an order. | `src/lib/status.ts`, `src/app/app/orders/queries.ts`, `src/app/app/orders/actions.ts` |
| Courier CSV | One generic CSV (Order Ref, Consignee Name, Consignee Phone, Destination City, Consignee Address, Items, Pieces, COD Amount (PKR), Special Instructions), confirmed orders by default, formula-injection guard, UTF-8 BOM. | `src/app/api/export/orders/route.ts` |
| Team | Two roles, `owner` and `staff`. Five actions in a fixed matrix. Owner adds staff with a temporary password and can remove them. | `src/lib/permissions.ts`, `src/app/app/team/actions.ts` |
| Auth | Own auth: bcrypt hashes, HS256 JWT cookie for 30 days, user re-read from the DB on every request. | `src/lib/auth/session.ts`, `src/lib/auth/password.ts` |
| Pricing | Free (50 orders/month), Pro Rs 999 (up to 3 staff), Business Rs 2,499. **Shown on the landing page only. No limits are enforced and there is no billing.** | `src/components/landing/pricing.tsx` |

### Gaps we found while reading the code

These are small, real gaps. They shape the "Now" phase.

- **No shop settings page.** `shops.whatsapp` is only filled by `scripts/seed.ts`. Sign-up does not
  ask for it, so for new shops the "message the shop" button on `/c/[token]`
  (`src/components/public/order-status-panel.tsx`) never shows.
- **No password change or reset.** Staff keep the temporary password the owner typed.
- **No rate limiting** on login, sign-up, the public `/c/[token]` actions or the chat parser (which can
  call a paid AI API).
- **Order delete is permanent.** `deleteOrderAction` deletes the row and its `order_events` cascade
  with it, so there is no record of who deleted what.
- **"Rs saved" uses one fixed number**, `RTO_COST_PKR = 350`, for every shop.
- **Orders list stops at 100 rows** with no "load more".
- **No notifications.** `src/components/orders/refresh-on-focus.tsx` re-fetches when the tab gets
  focus, and the order detail page also polls every 15 seconds while the order is `new` or
  `awaiting`. If the seller is on another page or has the app closed, nothing tells them a customer
  confirmed or cancelled.
- **Customer link never expires.** Actions lock after `awaiting`, but the page still shows the
  delivery address (the phone is masked by `maskPhone()` in `src/components/public/order-receipt.tsx`)
  for as long as the token exists.
- **`orders.raw_chat` is kept forever.** No retention rule.
- **No PWA files.** `public/` is empty (no manifest, no service worker).

---

## 2. Roadmap at a glance

Effort sizes are for our team of four students working part time:
**S** = up to 1 week, **M** = 2–4 weeks, **L** = 1–3 months.

```mermaid
flowchart LR
  subgraph NOW["Now: next 4 weeks"]
    N1["Shop settings + WhatsApp number"]
    N2["Password change and reset"]
    N3["Rate limiting"]
    N4["Soft delete + audit trail"]
    N5["Per-shop RTO cost"]
    N6["Courier-specific CSV templates"]
    N7["Plan limits counted"]
    N8["Orders list paging"]
    N9["Confirm link expiry"]
  end
  subgraph NEXT["Next 3 months"]
    X1["WhatsApp Business API + reminders"]
    X2["Courier APIs: book + track"]
    X3["Advance payment links"]
    X4["Smarter AI: Urdu, images, voice"]
    X5["Catalogue lite"]
    X6["Analytics by city and product"]
    X7["PWA + offline capture"]
    X8["Notifications"]
    X9["Billing for Pro and Business"]
  end
  subgraph LATER["6 to 12 months"]
    L1["Shared refusal network"]
    L2["COD reconciliation"]
    L3["Instagram + Messenger inbox"]
    L4["Urdu UI"]
    L5["Granular roles"]
    L6["Scale, queues, observability"]
    L7["Data protection + retention"]
  end
  NOW --> NEXT --> LATER
```

---

## 3. Now (next 4 weeks): close the hackathon gaps

These items make the current product safe for real sellers. Most are small and extend files we
already have.

| # | What | Why it matters to the seller | Effort | Technical approach |
| --- | --- | --- | --- | --- |
| N1 | **Shop settings page** (shop name, city, WhatsApp number, default delivery fee) | Customers can tap "message the shop" from the confirm page. Less typing per order if the delivery fee is pre-filled. | S | New `src/app/app/settings/page.tsx` + action. Reuse `phoneSchema` from `src/lib/validation.ts`. Add `default_delivery_fee` to `shops` in `src/db/schema.ts`. Ask for WhatsApp at sign-up in `signupSchema`. |
| N2 | **Change password, and owner resets a staff password** | Staff stop using a password someone else typed. Owner can recover a locked-out staff member in seconds. | S | New action next to `src/app/app/team/actions.ts`, hashing with `src/lib/auth/password.ts`. Add a `password_changed_at` column and reject JWTs issued before it in `getCurrentUser()` (`src/lib/auth/session.ts`), so old sessions die. Email reset needs an email provider, so it comes later. |
| N3 | **Rate limiting** | Stops password guessing and stops someone spamming a customer link or burning the shop's AI budget. | S | Limit by IP and by user in the server actions: `loginAction`, `signupAction` (`src/app/(auth)/actions.ts`), `parseChatAction` (`src/app/app/capture/actions.ts`) and the three actions in `src/app/c/[token]/actions.ts`. Start with a small Postgres table (`rate_limits`: key, window, count); move to Redis if traffic grows. |
| N4 | **Soft delete + simple audit trail** | Owner can see who deleted or changed an order. Mistakes can be undone. | S | Add `deleted_at` to `orders`; `deleteOrderAction` sets it instead of `db.delete`. Filter `deleted_at is null` in `listOrders`, `getDashboardStats`, the CSV route and history queries in `src/lib/orders.ts`. Add `actor_user_id` (uuid) to `order_events` beside the current `actor` text. |
| N5 | **Per-shop RTO cost** | "Rs saved" becomes the seller's own real number (a Karachi seller and a Gilgit seller pay different courier fees). | S | Add `rto_cost_pkr` to `shops`, default 350. `getDashboardStats` in `src/lib/orders.ts` reads it instead of `RTO_COST_PKR`. |
| N6 | **Courier-specific CSV templates** | Bulk upload works on the first try, with no column fixing in Excel. | S | Keep `cell()` and the BOM in `src/app/api/export/orders/route.ts`; add `?courier=` that picks a column map. Column names must be copied from each courier's current bulk-upload sample file, not guessed. |
| N7 | **Count plan usage** | Prepares billing. The seller sees "38 of 50 free orders used this month". | S | Add `plan` enum to `shops` (`free`, `pro`, `business`). Count this month's orders in `createOrderAction` (`src/app/app/capture/actions.ts`) and staff in `addStaffAction`. Warn first; block only after billing (X9) exists. |
| N8 | **Orders list paging** | Busy shops can reach older orders. | S | Cursor on `created_at` in `listOrders`; replace the fixed `LIST_LIMIT = 100` in `src/app/app/orders/queries.ts` with "Load more". |
| N9 | **Confirm link expiry** | Customer address is not visible forever to anyone holding an old link. | S | In `getOrderByToken` (`src/lib/orders.ts`) hide address details when the order is delivered, returned or cancelled and older than 30 days. |

---

## 4. Next 3 months: automate the boring parts

### X1. Official WhatsApp Business API (Cloud API)

**Today:** `waLink()` opens WhatsApp with a ready message and the seller presses send by hand. Then
`markLinkSentAction` logs `link_sent`. Nothing is sent automatically and the app does not see replies.

**What:** Send the confirm link from the shop's own WhatsApp Business number automatically when an
order is saved. Send one reminder if the customer has not confirmed in 24 hours. Read the reply:
"haan", "pakka", "ji" confirms; "cancel", "nahi" cancels. Show delivered/read ticks on the order.

**Why it matters:** The "needs action" list already flags orders unconfirmed for over 24 hours.
Today the seller must chase each one by hand. Automatic reminders save about 1–2 minutes per order
and catch more fake orders before they ship.

**Effort:** L (most of the time goes to Meta business verification and message template approval,
not code).

**Approach:**
- New `wa_accounts` table (shop id, phone number id, encrypted access token) and `wa_messages` table
  (order id, direction, Meta message id, status).
- Outbound: a server function that sends an approved **template** message. Reuse the text of
  `confirmMessage()` in `src/lib/format.ts` as the template body, with the link from `confirmUrl()`.
- Inbound: new route `src/app/api/webhooks/whatsapp/route.ts`. Check the `X-Hub-Signature-256`
  header with the app secret before trusting anything. Match the reply to the latest open order for
  that phone in that shop, then run the same logic as `confirmOrderAction` / `cancelOrderAction`
  (`src/app/c/[token]/actions.ts`), so the status rules in `src/lib/status.ts` still apply.
- Reminders: a Vercel Cron job every hour picks orders in `new`/`awaiting` older than 24 hours with
  no reminder yet.
- New `order_events` types: `wa_sent`, `wa_delivered`, `wa_read`, `reminder_sent`.
- Keep the manual `wa.me` button as a fallback for shops that do not connect the API.

```mermaid
sequenceDiagram
  participant S as Seller in Pakka
  participant P as Pakka server
  participant M as WhatsApp Cloud API
  participant C as Customer phone
  S->>P: Save order
  P->>M: Send approved template with confirm link
  M->>C: WhatsApp message
  M-->>P: Webhook - delivered, read
  Note over P: No reply after 24 hours
  P->>M: Send one reminder template
  C->>M: Reply "haan pakka"
  M-->>P: Webhook - inbound message
  P->>P: Verify signature, confirm order, re-score risk
  P-->>S: Order shows Confirmed
```

**Watch out:** Meta charges per conversation and needs customer opt-in rules to be followed. We pass
the cost into the Pro and Business plans, and we never send marketing messages through this channel.

### X2. Courier integrations, phase 1: book and track

**Today:** confirmed orders go out as a CSV. Statuses `shipped`, `delivered` and `returned` are
set by hand on the order page.

**What:** Connect PostEx, Leopards, TCS, Trax and M&P (start with the two our pilot sellers use
most). From a confirmed order: book the shipment, save the tracking number, print the label link.
Then pull tracking and move the order to `delivered` or `returned` automatically.

**Why it matters:** Booking by hand on a courier portal takes 1–2 minutes per parcel. Auto-marking
returns also makes the risk score smarter without any work: `rescoreOpenOrders` already runs when
a parcel is returned, so a refuser's other open orders get flagged the same day.

**Effort:** L (each courier API is different; we build one, then copy the pattern).

**Approach:**
- New columns on `orders`: `courier`, `tracking_number`, `courier_status`, `booked_at`, `settled_at`.
- One adapter file per courier under `src/lib/couriers/` with the same three functions:
  `book(order)`, `track(trackingNumber)`, `mapStatus(courierStatus)`.
- Status moves go through `canTransition()` in `src/lib/status.ts` and write an `order_events` row
  with actor `courier`, exactly like manual moves in `changeStatusAction`
  (`src/app/app/orders/actions.ts`).
- Tracking sync: courier webhooks where offered, otherwise a cron job polling `shipped` orders.
- Each courier's real endpoints, auth and status names must be taken from their merchant API docs
  when we get access. We have not tested any of them yet.

```mermaid
flowchart LR
  A["Order confirmed"] --> B["Book with courier adapter"]
  B --> C["Save tracking number, status shipped"]
  C --> D{"Courier status"}
  D -- "delivered" --> E["Mark delivered"]
  D -- "returned / refused" --> F["Mark returned"]
  F --> G["rescoreOpenOrders for this customer"]
  E --> H["Dashboard: cash collected"]
  F --> I["Dashboard: RTO rate"]
```

### X3. Advance payment link for risky customers

**What:** For a high-risk order (score 60+), the seller can ask for an advance: the delivery fee
only, or a part of the total, through a JazzCash or Easypaisa payment link. The confirm page shows
"Pay Rs 300 advance to confirm".

**Why it matters:** A customer who pays even Rs 200–300 almost never refuses the parcel. If they
still refuse, the courier fee is already covered.

**Effort:** M per payment provider (merchant account approval takes extra calendar time).

**Approach:** Add `advance_requested`, `advance_paid`, `payment_ref` to `orders`. The payment
provider's callback hits a new route that verifies the provider's signature, then writes an
`advance_paid` event. In `src/lib/risk.ts`, add an `advancePaid` input to `RiskInput` that lowers the
score, like `confirmedViaLink` does today. The courier CSV COD amount becomes `total − advance_paid`.
Pakka never holds the money; it goes straight to the seller's merchant account.

### X4. Smarter AI reading

| Part | What | Why it matters | Effort | Approach |
| --- | --- | --- | --- | --- |
| Urdu script | Read chats written in Urdu script (نستعلیق), not only Roman Urdu. | Many older customers type in Urdu script. | M | The AI prompt in `parse-chat.ts` already mentions Urdu, but the rules parser is Latin-only. Add Urdu city names, number words and address cues (گلی, محلہ, مکان) to `CITIES`, `NUMBER_WORDS` and `ADDRESS_CUE`, and add test chats to `scripts/test-lib.ts`. |
| Screenshot / handwritten order | Upload a photo of a chat screenshot or a handwritten slip. | Some orders come as screenshots or on paper at stalls. | M | Send the image to Claude as an image content block in `parseChatAI`. Cap uploads at 3 MB (Vercel body limit) and check type and size on the server. Rules fallback cannot read images, so show a clear message when no AI key is set. |
| Voice notes | Customer sends a WhatsApp voice note with the address. | Voice notes are very common in Pakistan. | M | Transcribe with a speech-to-text service that handles Urdu, then pass the text to `parseChat`. Needs X1 (to receive the audio) or a file upload. |
| Learn from corrections | When the seller changes a field the parser filled, remember it. | Fewer edits per order over time; each shop's product names get learned. | M | Save the parsed draft next to the saved order (new `parse_feedback` table: field, parsed value, final value). Use the shop's recent corrections as examples in the prompt, and show "field accuracy" on an internal page so we can measure progress. |

### X5. Catalogue lite (not an inventory tracker)

**What:** A short list of the shop's products: name, usual price, and nicknames customers use
("maroon wala", "3 piece chiffon"). When the parser finds an item, it suggests the closest product
and fills the price.

**Why it matters:** Fewer price mistakes and faster capture. It also makes product analytics (X6)
possible, because today `orders.items` is free text in JSON.

**What it is not:** It does not count stock, track warehouses or sync with any store. Sellers asked
us for speed, not for another stock sheet to maintain.

**Effort:** M. **Approach:** New `products` table (shop id, name, price, aliases). Suggestions in
`src/components/capture/item-rows.tsx`. Pass product names to the AI prompt. Store an optional
`productId` inside each item of the `orders.items` JSON so old orders keep working.

### X6. Analytics sellers can act on

**Today:** dashboard numbers are shop-wide only.

**What:** RTO rate by city, by product and by risk band. Best cities by delivered value.
Monthly cohorts: of customers who first ordered in a month, how many ordered again. Was the risk
score right? (Returned rate for low vs high band.)

**Why it matters:** A seller who sees "Karachi RTO 34%, Lahore 12%" can ask Karachi customers for an
advance (X3) and stop losing money there.

**Effort:** M. **Approach:** New `/app/insights` page with queries in a new `src/lib/insights.ts`,
scoped by `shopId` like `getDashboardStats`. Use the `settled_at` column from X2 instead of the current
`coalesce(max(order_events.created_at) ...)` subquery, which will get slow on big shops. Owner only,
behind the existing `revenue.view` permission.

### X7. Mobile PWA and offline capture

**What:** Install Pakka on the phone home screen. Capture an order with no internet; it saves when
the signal comes back.

**Why it matters:** Most sellers run their business from a phone, often on weak mobile data.

**Effort:** M. **Approach:** Add a web app manifest and icons (`public/` is empty today) and a service
worker. Keep unsent drafts in IndexedDB. `parseChatRules` is pure TypeScript (it only imports `zod`
and `./phone`; the API key is read only on the AI path), so it can be moved to its own file and
also run in the browser to fill the draft offline; the
server still validates and scores risk on save.

### X8. Notifications

**What:** Tell the seller when a customer confirms, cancels or fixes an address, and when a parcel
is returned.

**Why it matters:** Today the seller only sees it when they come back to the Pakka tab, or if they
keep that order's page open (it polls every 15 seconds while the order is `new` or `awaiting`,
`refresh-on-focus.tsx`). So a confirmed order can wait hours before it ships.

**Effort:** M. **Approach:** A `notifications` table filled wherever we already insert
`order_events` for customer actions (`src/app/c/[token]/actions.ts`). Show an unread count in
`src/components/shell/app-nav.tsx`. Add web push once the PWA (X7) exists, and an optional daily
WhatsApp summary once X1 exists.

### X9. Billing for Pro and Business

**What:** Upgrade from Free to Pro (Rs 999/month) or Business (Rs 2,499/month) inside the app, with
the limits from the landing page enforced.

**Why it matters:** This is how Pakka earns money. Sellers already understand the value through the
"Rs saved" card.

**Effort:** M. **Approach:** Uses the `plan` column from N7. Start simple: manual bank or
JazzCash/Easypaisa transfer, owner marks it paid in an admin page, `plan_expires_at` on `shops`.
Move to automatic recurring payments once a provider supports it for our account type.
Enforce in `createOrderAction` (50 orders/month on Free) and `addStaffAction` (3 staff on Pro).
Never block a customer's confirm link because of the seller's plan.

---

## 5. Six to twelve months: network and scale

### L1. Shared refusal network across shops

**What:** If a phone number refused parcels at three other Pakka shops, the risk score warns the
next shop too.

**Why it matters:** This is Pakka's strongest long-term advantage. Today `getPhoneHistory` only
sees the seller's own orders, so a serial refuser is "new customer" at every new shop. Each new shop
that joins makes the warning better for all shops (network effect).

**Effort:** L (the code is medium; the privacy and fairness work is the large part).

**Approach, privacy first:**
- Store **no names, no addresses, no chats** in the shared table. Only: a keyed hash of the
  normalised phone (`normalisePhone` in `src/lib/phone.ts`), the number of shops that saw a refusal,
  and the date of the last one.
- Use an **HMAC with a secret server key**, not a plain hash. Pakistani mobile numbers have only
  about a billion possible values, so a plain SHA-256 can be reversed by trying every number.
- Count a phone only after refusals from **at least 2–3 different shops**, so one angry seller cannot
  blacklist a customer alone.
- Old refusals fade out (for example after 12 months).
- Sellers opt in. The customer confirm page explains that delivery history may be used to prevent
  fraud, and there is a way to dispute a flag.
- In `src/lib/risk.ts`, add `networkRefusals` to `RiskHistory` with its own capped points and a
  plain reason ("Refused parcels at 3 other shops").

```mermaid
flowchart TD
  A["Order marked returned in Shop A"] --> B["normalisePhone"]
  B --> C["HMAC with secret server key"]
  C --> D[("shared_refusals: hash, shop count, last seen")]
  E["New order in Shop B"] --> F["Same HMAC of phone"]
  F --> D
  D --> G{"Refused at 2 or more shops?"}
  G -- "yes" --> H["Add network points + reason to risk score"]
  G -- "no" --> I["No change"]
```

### L2. Courier integrations, phase 2: COD reconciliation

**What:** Match courier payment reports to orders. Show "Rs 48,300 collected by courier, Rs 41,000
paid to you, Rs 7,300 pending" and flag missing payments.

**Why it matters:** Sellers lose track of COD money held by couriers. Finding one missing payment
can be worth more than a month of Pakka.

**Effort:** L. **Approach:** Import courier settlement files or API data into a `settlements` table,
match by tracking number from X2, show unmatched rows on an owner-only page (`revenue.view`).

### L3. Multi-channel inbox: Instagram DM and Facebook Messenger

**What:** Orders from Instagram and Facebook DMs appear in Pakka directly, ready for "Read chat",
with no copy-paste.

**Why it matters:** Removes the copy step completely, and no order is missed in a busy inbox.

**Effort:** L. **Approach:** Meta Graph API messaging webhooks for Instagram and Messenger (needs
Meta app review). Store conversations in a new `conversations` table; a "Make order" button sends
the selected messages to `parseChat`. Add `instagram` and `messenger` to `orderSourceEnum`
(today: `chat`, `manual`).

### L4. Urdu user interface

**What:** Full Urdu UI (right to left, Nastaliq font) as an option, starting with the customer
confirm page.

**Why it matters:** Many customers, and some sellers, read Urdu more easily than English. The
confirm page already uses Roman Urdu buttons ("Haan, order pakka hai").

**Effort:** M for the customer page, L for the whole app. **Approach:** Move strings into message
files, set `dir="rtl"` on the root layout for Urdu, add an Urdu font. Test on 390px phones.

### L5. Granular roles and a full audit log

**What:** More roles, for example `packer` (sees only confirmed orders, can mark shipped) and
`viewer`. A full audit log for team changes, logins and exports, not only order changes.

**Why it matters:** Bigger shops hire packers and part-time helpers and need control.

**Effort:** M. **Approach:** Extend `userRoleEnum` in `src/db/schema.ts` and the `MATRIX` in
`src/lib/permissions.ts` (every signed-in server action already calls `can()`, so new roles plug in). New
`audit_log` table written by team actions, the CSV route and login.

### L6. Scale and reliability

| What | Why | Effort | Approach |
| --- | --- | --- | --- |
| Background jobs / queue | WhatsApp sends, reminders and courier polling must not slow down page loads or be lost on a timeout. | M | Move sends and syncs out of server actions into a queue with retries (a Postgres job table first, a hosted queue later). |
| Observability | Find bugs before sellers report them. | S | Structured logs instead of plain `console.error`, error tracking, uptime check on `/` and `/c/[token]`, an alert when the AI fallback rate jumps. |
| Backups and restore drill | Seller data is their business record. | S | Use Neon point-in-time restore (check the plan's retention window), plus a nightly logical export. Test a restore once a quarter. |
| Faster dashboard | `getDashboardStats` uses a subquery over `order_events` per order. | S | Use `settled_at` (X2) and the existing indexes `orders_shop_status_idx`, `orders_shop_created_idx`. |
| Multi-region | Only if we grow outside Pakistan or need lower latency. | L | Not needed for now. Keep the database in one region close to Pakistan; revisit at real scale. |

### L7. Security and data protection

**What and why:** Pakka stores customer names, phones, addresses and raw chats. Sellers and customers
must be able to trust us.

**Effort:** M. **Approach:**
- Follow PECA 2016 and Pakistan's proposed Personal Data Protection Bill now, so we are ready if it
  becomes law: privacy policy page (none exists today), clear purpose for each data field, a way for
  a customer to ask for their data to be deleted.
- **Retention:** clear `orders.raw_chat` after 90 days (the structured order stays). Hide address on
  old confirm links (N9).
- Encrypt WhatsApp and courier access tokens at rest (X1, X2).
- Keep the current rules: every query scoped by `shopId`, every action checks `can()`, secrets only
  in env vars.
- Yearly outside security review once paying sellers are live.

### L8. Go-to-market

| Step | What | Target |
| --- | --- | --- |
| Pilot | 15–20 real sellers in Lahore, Sargodha and Islamabad, free for 2 months, weekly call with each. | Real RTO numbers before and after Pakka. |
| Pricing test | Try Rs 999 vs Rs 1,499 for Pro, and a per-order price (for example Rs 5 per confirmed order). | Find the price that converts best without losing sellers. |
| Courier partnerships | Talk to courier sales teams: fewer refused parcels saves them money too. Ask for API access and co-marketing to their merchants. | One courier partner in year one. |
| Seller communities | Facebook seller groups, Instagram reseller circles, university entrepreneurship societies. | Low-cost growth through word of mouth. |
| Proof | Publish real (with permission) before/after RTO numbers from pilots. No fake numbers. | Trust with new sellers. |

---

## 6. Success metrics

| Metric | How we measure it in Pakka | Target after pilot |
| --- | --- | --- |
| **RTO rate reduction** | `rtoRate` from `getDashboardStats` (returned ÷ settled, 30 days), compared with the seller's own number before Pakka. | Down by a third (for example 25% → about 16%). |
| **Minutes saved per order** | Time from opening `/app/capture` to "Save order", compared with the seller timing a hand-typed order once. | From about 3 minutes to under 30 seconds. |
| **Confirm rate** | `confirmedPct` on the dashboard. | 70%+ of orders confirmed before shipping. |
| **Rs saved per shop per month** | `rsSaved` (high-risk orders cancelled before shipping × the shop's RTO cost). | More than the plan price (Rs 999) for most Pro shops. |
| **AI parse accuracy** | Share of parsed fields the seller did not change (needs X4 "learn from corrections"). | 90%+ fields kept as read. |
| **Paid conversion** | Free shops that move to Pro or Business within 60 days (needs N7 + X9). | 10–15%. |
| **Retention** | Shops still creating orders 3 months after sign-up. | 60%+. |

---

## 7. Risks and how we handle them

| Risk | Impact | How we handle it |
| --- | --- | --- |
| Meta rejects or delays WhatsApp Business API access, or changes pricing | Automatic sends (X1) slip. | Keep the manual `wa.me` button, which works today with no approval. Apply early. Pass message costs into paid plans. |
| Courier APIs are hard to get, poorly documented or change | Booking and tracking (X2) slip. | CSV export stays as the fallback. One adapter per courier so a change only breaks one file. Start with the couriers our pilot sellers already use. |
| Shared refusal network is unfair or misused | A real customer is wrongly flagged; legal and trust damage. | Keyed hashes only, 2–3 shop minimum, fading old data, opt-in, dispute path, and the flag only adds risk points; the seller always decides. |
| Privacy law arrives or changes | We may need to change how we store data. | Store less from the start (retention rules, no shared names/addresses), privacy page, deletion on request. |
| AI cost grows or the AI API is down | Higher costs or slower capture. | The rules parser already works with no AI key and is the automatic fallback in `parseChat`. Rate limit parsing (N3). Use a small model by default. |
| Sellers do not pay | No revenue. | Show real "Rs saved" every month; keep a useful free plan; test pricing in the pilot before building complex billing. |
| Bigger players copy the idea | Lower growth. | Focus on what is hard to copy: Roman Urdu reading quality, the shared refusal network, and close courier partnerships. |
| Small team, limited time (we are students) | Roadmap slips. | Do the "Now" list first, ship one courier and one payment provider before adding more, and cut scope before cutting quality. |
| Fake or abusive customer links | Spam on `/c/[token]`. | Tokens are already 144-bit random (`src/lib/tokens.ts`); add rate limits (N3) and link expiry (N9). |
