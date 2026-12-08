# Pakka: features guide (screen by screen)

This guide walks through every screen of Pakka, what each button does, and what the seller, the staff
member and the customer see. Every rule here comes from the code. File paths are given so you can check
any claim yourself.

- Live app: https://air-webthon-competition.vercel.app
- Code: https://github.com/hassaankhalid225/Pakka-COD-Orders

> Where `docs/SPEC.md` (the plan from the morning of 6 Dec) and the code disagree, this guide follows
> the code.

---

## Contents

1. [Map of the app](#1-map-of-the-app)
2. [Landing page `/`](#2-landing-page-)
3. [Sign up and log in](#3-sign-up-and-log-in)
4. [The app shell (sidebar and phone tab bar)](#4-the-app-shell)
5. [Dashboard `/app`](#5-dashboard-app)
6. [Paste a chat `/app/capture`](#6-paste-a-chat-appcapture)
7. [Orders list `/app/orders`](#7-orders-list-apporders)
8. [Order detail `/app/orders/[id]`](#8-order-detail-appordersid)
9. [Customer page `/c/[token]` (public)](#9-customer-page-ctoken)
10. [Customers `/app/customers`](#10-customers-appcustomers)
11. [Team `/app/team`](#11-team-appteam)
12. [Courier CSV export](#12-courier-csv-export)
13. [Order status machine](#13-order-status-machine)
14. [Risk score rules](#14-risk-score-rules)
15. [Permissions: owner vs staff vs customer](#15-permissions)
16. [Loading, empty and error states (all screens)](#16-loading-empty-and-error-states)
17. [Limits you should know about](#17-limits-you-should-know-about)

---

## 1. Map of the app

```mermaid
flowchart LR
    L["/ Landing"] --> S["/signup"]
    L --> LI["/login"]
    S --> D["/app Dashboard"]
    LI --> D
    D --> CAP["/app/capture Paste a chat"]
    D --> O["/app/orders Orders"]
    D --> CU["/app/customers Customers"]
    D --> T["/app/team Team"]
    CAP -->|Save order| OD["/app/orders/id Order detail"]
    O --> OD
    O -->|Courier CSV| CSV["/api/export/orders"]
    CU --> CD["/app/customers/id Customer"]
    CD -->|New order| CAP
    OD -->|Send on WhatsApp| WA["WhatsApp message"]
    WA --> C["/c/token Customer page"]
```

| Route | Who can open it | Source |
| --- | --- | --- |
| `/` | Everyone | `src/app/page.tsx` |
| `/signup`, `/login` | Signed-out visitors (signed-in users are sent to `/app`) | `src/app/(auth)/` , `src/proxy.ts` |
| `/app`, `/app/*` | Signed-in owner or staff | `src/app/app/layout.tsx` (`requireUser()`) |
| `/c/[token]` | Anyone with the link (the customer). No login. | `src/app/c/[token]/page.tsx` |
| `/api/export/orders` | Signed-in owner only (`order.export`) | `src/app/api/export/orders/route.ts` |

**How "signed in" works.** `src/proxy.ts` only checks if the `pakka_session` cookie exists and redirects
early. The real check is `requireUser()` in `src/lib/auth/session.ts`: it verifies the signed JWT and
reads the user again from the database on every request. A stale cookie (expired, or the staff member
was removed) goes to `/login?reauth=1`.

**Theme.** Every visitor starts in light mode. The moon/sun button switches to dark mode and remembers
it in `localStorage` under the key `pakka-theme` (`src/lib/theme.ts`, `src/components/ui/theme-toggle.tsx`).
The public customer page `/c/[token]` is always forced to light mode (`src/app/c/layout.tsx`).

---

## 2. Landing page `/`

File: `src/app/page.tsx`. It is made of these sections, top to bottom (all in `src/components/landing/`):

| Section | File | What it shows |
| --- | --- | --- |
| Top bar | `site-nav.tsx` | Logo, links to *How it works*, *Features*, *Pricing*, a *Demo* link (goes to `/login`), theme toggle, **Log in**, **Start free**. |
| Hero | `hero.tsx`, `hero-visual.tsx` | Headline "Every COD order, pakka before it ships." Buttons **Start free** (`/signup`), **See how it works** (`#how`) and **Try the demo shop** (`/login`). On the right, an animated story: a WhatsApp-style chat is read, details are marked, an order card PK-1042 fills in, and a "Pakka" stamp lands. A **Replay** button restarts the animation. With "reduce motion" turned on, only the end state is shown. |
| Audience strip | `audience-strip.tsx` | Kinds of sellers: lawn and pret, cosmetics, home bakers, jewellery, kids wear, perfumes. |
| Problem | `problem.tsx` | "The COD tax": an example week for a home seller (60 orders, about 15 refused, Rs 250 to 400 courier fee lost each). It is labelled *Illustrative* and the caption says the numbers are not Pakka users. |
| How it works | `how-it-works.tsx` | Three steps: Paste the chat, Send the confirm link, Ship only pakka orders. |
| Features | `features.tsx` | Six features: chat to order, one-tap confirmation, risk score, customer book, owner and staff roles, "Rs saved". |
| Pricing | `pricing.tsx` | Free (Rs 0, 50 orders a month), Pro (Rs 999 a month), Business (Rs 2,499 a month). Every button goes to `/signup`. |
| Closing + footer | `closing.tsx` | "Register band. Orders pakka." call to action, footer links and team credit. |

> **Note:** the pricing plans are a business model shown on the landing page (see
> [01-product-overview.md](./01-product-overview.md) for the numbers behind them). Billing, plan limits
> and the 50-order cap are **not built**. Every account can use every feature today. See
> [section 17](#17-limits-you-should-know-about).

**States:** the landing page is static content, so it has no loading or empty state. Unknown URLs show
the global not-found page (`src/app/not-found.tsx`).

---

## 3. Sign up and log in

Layout: `src/app/(auth)/layout.tsx`. On wide screens the left half shows a "seller's register" story
(`src/components/auth/auth-story.tsx`, labelled *Sample register*). The right half holds the form, a
**Back to home** link and the theme toggle.

### 3.1 Sign up `/signup`

Form: `src/components/auth/signup-form.tsx`. Action: `signupAction` in `src/app/(auth)/actions.ts`.

| Field | Rule (from `signupSchema` in `src/lib/validation.ts`) |
| --- | --- |
| Shop name | 2 to 80 characters |
| City | 2 to 60 characters |
| Your name | 2 to 80 characters |
| Email | Valid email, stored in lower case, must not already exist |
| Password | 8 to 128 characters |

What happens on **Create shop**:

1. The input is checked on the server.
2. If the email already exists you see "This email is already registered. Try logging in."
3. The password is hashed with bcrypt (`src/lib/auth/password.ts`).
4. In one database transaction a new row in `shops` is created (with a unique URL slug made from the shop
   name) and a new row in `users` with role **owner**.
5. A session cookie is set and you land on the dashboard `/app`, already signed in. There is no email
   confirmation step.

The form keeps what you typed if the server sends back an error. The button shows "Creating your shop…"
and is disabled while it runs.

### 3.2 Log in `/login`

Form: `src/components/auth/login-form.tsx`. Action: `loginAction`.

- **Demo accounts box** ("Judging? Use a demo account"). Two buttons fill the form for you:

  | Button | Email | Password | Role |
  | --- | --- | --- | --- |
  | Owner | `owner@pakka.demo` | `pakka1234` | owner (Zara Ahmed, shop "Zara's Closet", Lahore) |
  | Staff | `staff@pakka.demo` | `pakka1234` | staff (Bilal Khan) |

  These accounts and their sample orders are created by `npm run db:seed` (`scripts/seed.ts`). All demo
  people and phone numbers are fictional.
- Wrong email or password shows one message: "Email or password is incorrect." (it does not say which
  one is wrong).
- On success you go to `/app`.
- The button shows "Logging in…" while it runs.

**Log out** is in the user panel of the app shell (`logoutAction` in `src/app/app/actions.ts`). It deletes
the cookie and sends you to `/login`.

---

## 4. The app shell

Files: `src/components/shell/app-shell.tsx`, `app-nav.tsx`, `user-panel.tsx`.

- **Desktop:** a left sidebar with a green **Paste a chat** button on top, then Dashboard, Orders,
  Customers and Team. The user panel shows your name and a role chip (`owner` or `staff`).
- **Phone:** a bottom tab bar with Home, Orders, a raised round **Paste** button in the middle, Customers
  and Team.
- **Team is hidden for staff** in both menus (`ownerOnly: true` in `app-nav.tsx`). Staff can still open
  `/app/team` by typing the URL, but it is read-only (see [section 11](#11-team-appteam)).

---

## 5. Dashboard `/app`

Files: `src/app/app/page.tsx`, `src/components/dashboard/dashboard-view.tsx`.
Data: `getDashboardStats()` in `src/lib/orders.ts` and `getDailyOrderCounts()` in `src/lib/dashboard-extra.ts`.
All numbers are for **your shop only** (every query filters by `shopId`).

**Header:** a greeting in Pakistan time ("Subah bakhair" before 12:00, "Salaam" before 17:00, otherwise
"Shaam bakhair"), your first name, the shop name and city, and a **Paste a chat** button.

### 5.1 The KPI tiles and how each number is calculated

"This week" means the **last 7 days** from now, not Monday to Sunday. "30d" means the last 30 days.

| Tile | Formula in the code | Shown to |
| --- | --- | --- |
| **Rs saved by Pakka** (big dark card) | `blockedRiskyOrders × RTO_COST_PKR`. `blockedRiskyOrders` = all-time count of orders with status `cancelled` **and** `risk_score >= 60`. `RTO_COST_PKR = 350` (`src/lib/risk.ts`). | Owner and staff |
| **Orders this week** | Orders created in the last 7 days, not cancelled. | Owner and staff |
| ↳ week change | Compared with orders created 7 to 14 days ago (not cancelled). Shows `+N%` / `−N%`, "Same as last week", or "None in the week before". | |
| ↳ sparkline | Orders per day for the last 14 days, by Pakistan calendar day (`Asia/Karachi`), cancelled left out. The older 7 bars are grey, the newer 7 are green. | |
| **Confirmed** | Of orders created in the last 7 days: count with status `confirmed`, `shipped`, `delivered` or `returned`, divided by the "Orders this week" count, rounded to a whole %. Shows "—" when there are no orders this week. | Owner and staff |
| **RTO rate · 30d** | `returned30 / (delivered30 + returned30)`, shown with one decimal. An order counts in the 30 days by its **settle time**: the time of its latest `status` event, or `updated_at` if it has none. Shows "No deliveries yet" when nothing was delivered or returned in 30 days. | Owner and staff |
| ↳ colour of the RTO bar | Green under 20%, amber 20% to 30%, red above 30%. The shaded band marks "typical COD 20–30%" (`TYPICAL_RTO` in `dashboard-view.tsx`). | |
| **Cash collected · 30d** | Sum of `total` of orders with status `delivered` whose settle time is in the last 30 days. | **Owner only** (`revenue.view`) |

For staff the "Cash collected" tile is not rendered and "Orders this week" takes the full row.

The Rs saved card also draws one small crossed box per blocked order (up to 28, then "+N"), and has a link
**Review high-risk orders** that opens `/app/orders?risk=high`.

### 5.2 Order pipeline

File: `src/components/dashboard/pipeline-bar.tsx`.

- A line "N open orders moving through the pipeline". Open = `new` + `awaiting` + `confirmed` + `shipped`
  (`ACTIVE_STATUSES` in `src/lib/status.ts`).
- A stacked colour bar of all statuses except cancelled.
- Seven boxes, one per status, with its count. Each box links to `/app/orders?status=<status>`.

### 5.3 Needs action

File: `src/components/dashboard/needs-action-list.tsx`. Up to **8** orders, highest risk first, then
oldest first. An order is listed when **either**:

- its status is `new` or `awaiting` and it was created **more than 24 hours ago** (shown with an amber
  "Waiting 26h" / "Waiting 3d" badge), **or**
- its status is `new`, `awaiting` or `confirmed` and its risk score is **60 or more** (shown with a red
  risk badge).

Each row links to the order and has two quick buttons:

- **WhatsApp** opens `wa.me` with a ready Roman Urdu nudge. For a `confirmed` order the text asks the
  customer to confirm their full address and number again; for others it says the order is not
  confirmed yet.
- **Call** opens `tel:` with the customer's number.

### 5.4 Recent activity

File: `src/components/dashboard/activity-feed.tsx`. The latest **10** events from `order_events` across
the shop: order created, status changed, customer confirmed, customer cancelled, details updated, link
sent. Each shows who did it ("Customer" for the public page), the order code (a link) and the relative
time ("5m ago").

### 5.5 States on the dashboard

| State | What you see |
| --- | --- |
| Loading | Route skeleton (`src/app/app/loading.tsx`) and then a matching skeleton inside a Suspense boundary (`dashboard-skeleton.tsx`). |
| Shop has no orders at all | KPI tiles still show (with zeros), and the pipeline + lists are replaced by a **First run** card "Your first order is one paste away." with three steps and a **Paste your first chat** button (`first-run.tsx`). |
| Nothing needs action | "Sab pakka hai — nothing waiting" with a **Paste a chat** button. |
| No activity | "No activity yet" with an **Open orders** button. |
| Error | Global error page "Thora sa masla ho gaya." with **Try again** (`src/app/error.tsx`). |
| Fresh data | `RefreshOnFocus` re-loads the page data when you come back to the tab (at most once every 3 seconds). |

---

## 6. Paste a chat `/app/capture`

Files: `src/app/app/capture/page.tsx`, `src/components/capture/capture-workspace.tsx`,
`chat-composer.tsx`, `order-draft-form.tsx`. Server actions: `src/app/app/capture/actions.ts`.

This is a two-step screen. The header shows "Capture · step 1 of 2" and then "step 2 of 2".

### 6.1 Step 1: paste the chat

1. Paste the whole WhatsApp / Instagram thread into the big box. Limits: at least 12 characters, at most
   10,000 (a live counter shows `N / 10,000`).
2. Or click **Paste** (reads your clipboard, if the browser allows it).
3. Or pick a **sample chat** (`src/components/capture/samples.ts`):

   | Chip | What it shows |
   | --- | --- |
   | Hira · Lahore · 1 suit | A complete order: name, number, full address, price, a note "shaam 5 ke baad call karein". |
   | Sana · Karachi · 2 items | Two bakery items with separate prices, `+92` number, a delivery note. |
   | Messy · Islamabad · no price | A rambling chat with no prices. Shows how the draft flags missing prices. |

4. Click **Read chat** (or press Ctrl+Enter / Cmd+Enter). The button says "Reading chat…" while it runs.
   **Read chat** is disabled until the text is 12+ characters.
5. **Type it manually** skips the chat and opens an empty order form.

Nothing is saved in step 1. `parseChatAction` only reads the chat and returns a draft.

### 6.2 How the chat is read (the engine)

`parseChat()` in `src/lib/parse-chat.ts`:

```mermaid
flowchart TD
    A["Chat text"] --> R["Rules parser (parseChatRules) always runs"]
    R --> K{"ANTHROPIC_API_KEY set?"}
    K -->|"No"| OUT1["Use rules result. Badge: Smart rules"]
    K -->|"Yes"| AI["Call Claude Messages API. Timeout 12 s, max_tokens 800"]
    AI -->|"fails, times out or bad JSON"| OUT1
    AI -->|"ok"| M["Use AI result. Empty AI fields are filled from the rules result"]
    M --> OUT2["Badge: AI"]
```

- **AI path:** model from `ANTHROPIC_MODEL`, default `claude-haiku-5-5`. Only the first 6,000 characters
  are sent. The answer must be JSON and is checked with a zod schema. The key is read only on the server.
- **Rules path:** a Roman Urdu + English parser. It knows 45 Pakistani cities and their short forms
  (`lhr`, `khi`, `isb`, `pindi` …), well-known areas that imply a city (G-11 means Islamabad, DHA /
  Gulberg / Johar Town mean Lahore, Clifton / Gulshan mean Karachi …), address words (house, gali,
  mohalla, sector, block, phase …), product words (suit, lawn, dupatta, abaya, cake …), number words
  (ek, do, teen …) and phone formats (`03xx`, `+92`, `0092`).
- **Confidence (rules):** name +0.20, phone +0.25, city +0.15, address of 10+ characters +0.20, at least
  one item +0.10, every item has a price +0.10.

### 6.3 Step 2: check the draft, then save

On desktop the chat sits on the left and the form on the right. On a phone the form comes first.

**Chat panel** (`chat-transcript.tsx`, `read-summary.tsx`, `highlight.ts`):

- **Engine badge:** "AI" (green, sparkle icon) or "Smart rules" (grey, list icon).
- "Found N of M details", plus a confidence bar and a line of advice:
  80%+ "Strong read, just glance over it", 50%+ "Check the highlighted gaps", lower "Thin chat, fill in
  the missing bits".
- The parts of the chat that were used (name, phone, address, city, item, price) are **highlighted** in
  the chat, so you can see where each value came from.
- **Edit chat** goes back to step 1. Your draft is kept. Reading the exact same text again returns you
  to the same draft; changing the chat starts a fresh draft.

**Draft form** (`order-draft-form.tsx`):

| Section | Fields and rules (`orderFormSchema` in `src/lib/validation.ts`) |
| --- | --- |
| Customer | **Customer name** 2–80 chars. **Phone (WhatsApp)**: must be a valid Pakistani mobile; any format is accepted and stored as `03XXXXXXXXX` (`src/lib/phone.ts`). |
| | **City** 2–60 chars, with suggestions for 16 big cities (free text still allowed). **Delivery address** 10–300 chars. |
| Items | 1 to 30 rows. Each row: name 1–120 chars, quantity 1–99, price Rs 1 to 1,000,000. Add and remove rows. |
| Delivery | **Delivery fee** Rs 0–5,000, default **Rs 200** (`DEFAULT_DELIVERY_FEE` in `draft.ts`). **Notes** optional, up to 1,000 chars. |
| Total | Items subtotal + delivery fee. The whole order may not go above Rs 10,000,000 (`MAX_ORDER_TOTAL`). |

Each field label gets a small tag: **From chat**, **Edited**, **Not in chat** or **Added by you**.
Fields filled from the chat pulse once when the draft appears.

**Returning customer** (`returning-customer.tsx`): as soon as the phone is a valid number, Pakka checks
it against your shop's customers (`lookupCustomerAction`, after a 350 ms pause in typing). You see one of:

- "Checking this number in your customers…"
- "New customer for your shop. Pehla order!"
- "Returning customer — N orders, M returned", with their saved name and city. Green if they never
  returned a parcel, red if they did. If their saved address or city is different from the draft, a
  **Use saved address** button copies it in.
- "Couldn't check this number's history right now." with **Retry**.

**Live risk preview** (`risk-preview.tsx`): shows items, delivery and **Total (COD)**, and warns "N items
have no price yet". Below it, the risk badge and the list of reasons, worked out in the browser with the
same `scoreRisk()` function the server uses. It waits until a phone or address is entered, so an empty
form is not shown as high risk. The final score is calculated again on the server when you save.

**Save order** (`createOrderAction`):

1. The form is checked in the browser first; errors appear next to each field and the first bad field
   gets focus. The server checks everything again.
2. In one transaction: the risk is scored with the real history of that phone, the customer is created
   or updated (one customer per phone per shop), the next order code is given (`PK-1001`, `PK-1002`, …
   from `nextOrderCode()`), the order is saved with status **`awaiting`**, a new secret confirm token
   is made (`newConfirmToken()`, 18 random bytes, base64url), and a `created` event is logged
   ("Captured from chat by …" or "Entered manually by …").
3. If two orders get the same code at the same moment, it retries up to 3 times.
4. You land on the new order's page with the message "Order PK-xxxx saved. Send the confirm link on
   WhatsApp next."

The original chat is saved with the order (`raw_chat`) and the source is set to `chat`; a manual order
gets source `manual`.

**Start from a customer:** the **New order** button on a customer page opens
`/app/capture?mode=manual&customer=<id>` with name, phone, city and address already filled.

### 6.4 States on Paste a chat

| State | What you see |
| --- | --- |
| Loading the page | Skeleton (`src/app/app/capture/loading.tsx`). |
| Reading the chat | Spinner and "Reading chat…", text box disabled. |
| Chat too short / too long | Under 12 characters, Read chat stays disabled. The box cuts any typed or pasted text at 10,000 characters. The server checks both limits again and returns "Paste a bit more of the chat…" or "That chat is too long…". |
| Reading failed | Red banner with **Try again** and **Type it manually**. A dropped connection shows "Connection dropped while reading the chat…". |
| Save failed | Red banner "We couldn't save this order. Your draft is still here, please try again." The draft is never lost. |
| Role cannot create orders | Read chat, Type it manually and Save order are disabled with the tooltip "Your role can't create orders". (Today both owner and staff can create orders, so this only matters if the roles change.) |

---

## 7. Orders list `/app/orders`

Files: `src/app/app/orders/page.tsx`, `queries.ts`, `src/components/orders/orders-filter-bar.tsx`,
`orders-list.tsx`.

**Header:** "N active · N waiting for pakka (new + awaiting) · N on the road (shipped)", a
**Courier CSV (n)** button (see [section 12](#12-courier-csv-export)) and **Paste a chat**.

### 7.1 Status tabs

Each tab shows its count. The URL keeps the filter, so you can share or bookmark it.

| Tab | URL value | Shows |
| --- | --- | --- |
| All active (default) | none | `new`, `awaiting`, `confirmed`, `shipped` |
| New | `?status=new` | |
| Awaiting | `?status=awaiting` | |
| Pakka | `?status=confirmed` | |
| Shipped | `?status=shipped` | |
| Delivered | `?status=delivered` | |
| Returned | `?status=returned` | |
| Cancelled | `?status=cancelled` | |
| All | `?status=all` | every status |

Unknown values in the URL fall back to the default (`parseOrdersFilters`).

### 7.2 Search and risk filter

- **Search box** ("Name, phone or PK-1042", up to 80 characters) matches the customer name, the order
  code, the city, or the phone number. For phone search, at least 3 digits are needed and `92…` is
  turned into `0…` so `+92 321…` also finds `0321…` (`listOrders()` in `src/lib/orders.ts`).
- **Risk filter:** Any risk, Low (0–29), Medium (30–59), High (60+). Changing it submits at once.
- **Clear** removes search and risk filter but keeps the status tab.

### 7.3 The list

- **Phone and tablet:** one card per order: code, time ago, customer name, city, phone, item summary
  ("2× Lawn suit, 1× Dupatta +2 more"), total, status badge and risk badge.
- **Desktop:** a table with Order, Customer, Items, Total, Status and Risk. The whole row is clickable.
- Newest first, at most **100** orders. If 100 are shown, a line says to search for older ones.
- An open order (`new` or `awaiting`) older than 24 hours gets an amber **Unconfirmed 26h** badge
  (`isStaleUnconfirmed()` in `order-helpers.ts`).

Status badge names (`src/components/ui/badge.tsx`): New, Awaiting confirm, Pakka ✓, Shipped, Delivered,
Returned (RTO), Cancelled (struck through).

### 7.4 States on the orders list

| State | What you see |
| --- | --- |
| Loading | Skeleton (`src/app/app/orders/loading.tsx`). |
| Shop has no orders | "Abhi tak koi order nahi" with **Paste your first chat**. |
| Filter finds nothing | "No matching orders", with **Clear filters** or **See all orders**. |
| Error | "Orders load nahi ho sake" with **Try again** and **Back to dashboard** (`src/app/app/orders/error.tsx`). |
| After delete | Green message "Order PK-xxxx deleted." |

---

## 8. Order detail `/app/orders/[id]`

Files: `src/app/app/orders/[id]/page.tsx`, `src/components/orders/order-detail-view.tsx`.
Server actions: `src/app/app/orders/actions.ts`.

**Header** (`order-header.tsx`): **All orders** back link, the order code, status badge, risk badge,
customer name, when it was placed, "from a pasted chat" or "entered manually", who created it, and the
**Cash on delivery** total.

**Auto refresh:** while the order is `new` or `awaiting`, the page refreshes every **15 seconds** and when
you come back to the tab, so the customer's tap on their link shows up by itself (`refresh-on-focus.tsx`).

### 8.1 Next step card (status actions)

File: `src/components/orders/status-actions.tsx`. Shown only to users who may update orders (owner and
staff). It shows a title and a tip for the current status, then one button per allowed next status from
`NEXT_STATUSES` (`src/lib/status.ts`). The most common forward step is the green primary button.

| Current status | Card title | Buttons |
| --- | --- | --- |
| new | Send the pakka link | Mark awaiting, **Mark pakka**, Cancel order |
| awaiting | Waiting for the customer | **Mark pakka**, Cancel order |
| confirmed | Pack and hand to courier | **Mark shipped**, Cancel order |
| shipped | On the road | **Mark delivered**, Mark returned (RTO) |
| delivered | Delivered, cash collected | none |
| returned | Parcel came back (RTO) | none |
| cancelled | Order cancelled | none |

- **Cancel order** and **Mark returned (RTO)** open a confirm dialog first ("You can't undo this."). The
  RTO dialog says it adds +40 risk to this phone number's future orders.
- The server (`changeStatusAction`) checks permission, checks the move is allowed with `canTransition()`,
  and only updates if the status has not changed in the meantime. If two people tap at once, the second
  gets "PK-xxxx was just changed by someone else. Refresh and try again."
- Moving to `confirmed` sets `confirmed_at` (only the first time).
- Every move logs a `status` event "Marked … by <name>".
- Moving to **delivered** or **returned** re-scores the same customer's other open orders
  (`rescoreOpenOrders()`), because their history just changed.
- Buttons lock while saving, so a double tap cannot run twice.

### 8.2 Pakka link card (WhatsApp confirmation link)

File: `src/components/orders/confirm-link-card.tsx`.

- Shows the **Customer link** `https://<site>/c/<token>` in a read-only box with a **Copy** button (falls
  back to selecting the text if the clipboard is blocked).
- **Send on WhatsApp** (only while the order is `new` or `awaiting`) opens `wa.me/92XXXXXXXXXX` with a
  ready message in Roman Urdu (`confirmMessage()` in `src/lib/format.ts`):

  ```text
  Assalam o alaikum <name>!
  <shop> se aap ka order <PK-code> (Rs <total>, Cash on Delivery) tayyar hai.
  Please is link par order pakka karein ya address theek karein:
  <link>
  Shukriya!
  ```

  At the same moment `markLinkSentAction` logs a `link_sent` event. If the order was `new`, it moves to
  `awaiting`. The card then shows "Last sent 3m ago by Bilal Khan". If the phone is not valid, WhatsApp
  opens without a number and asks you to pick the chat.
- **Preview customer page** opens the customer's page in a new tab.
- After confirmation the title changes to "<name> confirmed" (customer used the link) or "Confirmed by
  your team" (staff pressed Mark pakka), with the time. For closed orders it says "Link closed".

### 8.3 Customer card and delivery details

Files: `customer-card.tsx`, `delivery-details.tsx`.

- Customer name, phone (tap to call) and a trust badge. On this card the badge is worked out from the
  customer's **other** orders in this shop (this order is left out):

  | Badge | Rule (`customerTrust()` in `src/lib/risk.ts`) |
  | --- | --- |
  | Repeat refuser (red) | 2 or more returned |
  | Returned once (amber) | exactly 1 returned |
  | Trusted buyer (green) | 0 returned and 2 or more delivered |
  | New customer (grey) | everything else |

- Three small numbers: Earlier orders (not cancelled), Delivered, Returned.
- **Full customer history** link to `/app/customers/<id>`.
- **Deliver to:** address, city and notes.
- **Edit address & notes** (owner and staff). Rules:
  - Address 10–300 chars, city 2–60 chars, notes up to 1,000 chars.
  - Address and city can only change while the order is `new`, `awaiting` or `confirmed`. After that the
    button says **Edit notes** and the address fields are read-only.
  - Changing the address **re-scores the risk** and the message says "Address saved. Risk re-checked:
    N/100." Changing only notes does not touch the risk score.
  - An `address_updated` event is logged ("Address and notes updated by …").
  - "Nothing changed." if you save without changes.
  - Notes are only seen by your team, never by the customer.

### 8.4 Risk card

File: `src/components/orders/risk-card.tsx`. Title "Fake-order risk". Shows the score out of 100, a bar
with three zones (0–29 green, 30–59 amber, 60–100 red) and a marker, and the list of reasons with their
points (for example "Address is too short to deliver reliably  +20"). With no reasons it says "No risk
signals. Looks like a clean order." The full rules are in [section 14](#14-risk-score-rules).

### 8.5 Items, timeline, original chat

- **Items card** (`order-items-card.tsx`): each item with quantity and price, subtotal, delivery fee,
  total.
- **Timeline** (`order-timeline.tsx`): every event for this order, newest first, with icon, message, who
  did it and when. Event types: Order created, Status changed, Customer confirmed, Customer cancelled,
  Details updated, Link sent. Empty: "No activity recorded yet."
- **Original chat** (`raw-chat.tsx`): only for orders made from a chat. Collapsed by default; click
  **Show** to read the pasted chat.

### 8.6 Delete order

File: `src/components/orders/delete-order.tsx`. Action: `deleteOrderAction`.

- **Owner:** **Delete order** opens a dialog "Delete PK-xxxx? … permanently deleted. The customer's link
  will stop working. This can't be undone." The order and its events are removed (events cascade). The
  customer record stays. You go back to the orders list with "Order PK-xxxx deleted."
- **Staff:** the button is shown disabled with the tooltip "Only the shop owner can delete orders" and the
  text suggests "Use Cancel order instead". The server refuses a forged request too.

### 8.7 States on order detail

| State | What you see |
| --- | --- |
| Loading | Skeleton (`src/app/app/orders/[id]/loading.tsx`). |
| Order not found, deleted, from another shop, or a bad id | "Order nahi mila" with **Back to orders** (`not-found.tsx`). |
| Action failed | A red message inside the card that was used, e.g. "Couldn't save right now. Check your connection and try again." |
| Action worked | A green message inside the card, e.g. "PK-1042 marked shipped." |
| Error loading | Orders error page "Orders load nahi ho sake" (`src/app/app/orders/error.tsx`). |

---

## 9. Customer page `/c/[token]`

Files: `src/app/c/[token]/page.tsx`, `src/components/public/order-actions.tsx`,
`order-status-panel.tsx`, `order-receipt.tsx`. Actions: `src/app/c/[token]/actions.ts`.

This is the page the customer opens from WhatsApp. **No app and no login.** The token in the URL is the
only key. It must be 16–64 URL-safe characters (`getOrderByToken()`), and it is made from 18 random bytes,
so it cannot be guessed. The page is always light mode, is hidden from search engines
(`robots: noindex`) and sends no referrer.

The page only shows what the customer needs: shop name, order code, items, subtotal, delivery fee,
total, their name, a **masked** phone (for example `0321-•••••90`, `maskPhone()` in
`src/components/public/order-receipt.tsx`), address and city. It never shows risk score, notes or the
chat.

### 9.1 While the order is open (`new` or `awaiting`)

The customer sees "Assalam o alaikum, <name>!", the receipt ("due" in cash), the delivery address, and a
box **"Kya ye order pakka hai?"** with three actions:

| Button | What happens (server) |
| --- | --- |
| **Haan, order pakka hai** | `confirmOrderAction`: locks the order row, re-scores risk **with −30** for confirming via link, sets status `confirmed` and `confirmed_at`, logs `customer_confirmed` (actor "customer"). The page then shows a "Pakka" stamp, "Pakka! Shukriya, <name>." and three next steps. Tapping again on a confirmed order just shows the success state. |
| **Address theek karein** | Opens a small form: City (2–60 chars) and Full address (10–300 chars). `updateAddressAction` updates the order **and** the customer's saved address, re-scores risk, logs `address_updated` with the new address. The page shows "Address update ho gaya. Now please confirm your order below." If nothing changed, it just shows that message. |
| **Cancel order** | Opens a dialog "Order cancel karein?". `cancelOrderAction` sets status `cancelled` and logs `customer_cancelled`. The page shows "Order cancelled. Koi baat nahi." |

On phones, when the big confirm button scrolls out of view, a sticky bottom bar shows the total and a
**Haan, pakka** button.

**Message the shop on WhatsApp** appears only if the shop has a WhatsApp number saved (`shops.whatsapp`).

### 9.2 When the order is no longer open

The customer can only look. The page shows a status panel:

| Status | Panel |
| --- | --- |
| confirmed | "Confirmed — packing soon" + a 4-step progress bar (Placed, Pakka, On the way, Delivered) |
| shipped | "Your parcel is on its way" + progress bar |
| delivered | "Delivered" + progress bar; receipt shows "Paid on delivery" |
| cancelled | "This order was cancelled" (total struck through) + message-the-shop button |
| returned | "This parcel was returned" + message-the-shop button |

If the shop changed the order while the customer was looking (for example staff cancelled it), the
customer's tap does nothing harmful: they see "<shop> already updated this order, so it can't be changed
from this link anymore." (`?done=locked`). All three actions lock the row and only change orders that are
still `new` or `awaiting`.

### 9.3 States on the customer page

| State | What you see |
| --- | --- |
| Loading | Skeleton (`src/app/c/[token]/loading.tsx`). |
| Wrong or deleted link | "Ye link nahi mila." It says no order was confirmed or cancelled (`not-found.tsx`). |
| Weak connection / server error | "Order load nahi ho saka." with **Try again** (`error.tsx`). |
| Link no longer valid during an action | "Ye link ab kaam nahi kar raha…" |
| Save failed | "Kuch masla ho gaya. We couldn't save that — please try again in a moment." The address form keeps what was typed. |
| Field errors | Shown under City or Full address. |
| Button pending | "Pakka kar rahe hain…", "Saving…", "Cancelling…"; buttons are locked. |

---

## 10. Customers `/app/customers`

Files: `src/app/app/customers/page.tsx`, `src/components/customers/customer-list.tsx`, `trust.tsx`.
Data: `listCustomers()` in `src/lib/orders.ts`.

A customer is created automatically the first time an order is saved for a phone number. There is one
customer per phone number per shop (unique index `customers_shop_phone_uq`).

**Header line:** "N buyers · N to double-check before shipping" (customers with a Watch or Risky badge).

**Search:** name, city, or at least 3 digits of the phone.

**List:** newest last order first. Phone: cards. Desktop: a table with Customer, City, Orders, Returned,
**Total spent** (owner only), Trust and Last order.

### 10.1 Trust badges

Counts here use **all** of the customer's orders in your shop (cancelled orders are not counted in
"Orders").

| Badge | Rule (`customerTrust()` in `src/lib/risk.ts`) | Advice shown on the customer page (`trustExplanation()`) |
| --- | --- | --- |
| **Risky** (red) | 2 or more returned parcels | Ask for advance payment, at least the delivery charge (JazzCash / Easypaisa). |
| **Watch** (amber) | exactly 1 returned parcel | Send the pakka link and wait, or call once before dispatch. |
| **Trusted** (green) | 0 returned and 2 or more delivered | Safe for COD, ship as usual. |
| **New** (grey) | anything else | With 1 delivery: "one more and they're trusted". With 0: send the link and ship only after they confirm. |

Rules are checked in that order, so returns always win over deliveries.

### 10.2 Customer detail `/app/customers/[id]`

File: `src/app/app/customers/[id]/page.tsx`.

- Name, trust badge, phone, city, "customer since".
- **WhatsApp** button (opens a chat with a greeting from your shop) and **New order** (opens Paste a
  chat in manual mode with their details filled in).
- A coloured trust panel with the headline and advice from the table above.
- Four numbers: Orders, Delivered, Returned, and **Total spent** (sum of delivered order totals) for the
  owner. Staff see **Delivery rate** instead (delivered ÷ (delivered + returned)).
- **Order history:** up to 100 orders, including cancelled ones.
- **Delivery details:** the saved address (from their latest order or their own address fix) and the
  last order date. The owner also sees the delivery rate here.

### 10.3 States on customers

| State | What you see |
| --- | --- |
| Loading | Skeletons (`customers/loading.tsx`, `customers/[id]/loading.tsx`). |
| No customers yet | "No customers yet" with **Capture your first order**. |
| Search finds nothing | "No customer matches "…"" with **Show all customers**. |
| Customer has no orders | "No orders on record" with **Paste a chat**. |
| Customer not found | "Customer not found" with **Back to customers**. |
| Error | Global error page. |

---

## 11. Team `/app/team`

Files: `src/app/app/team/page.tsx`, `src/components/team/*`. Actions: `src/app/app/team/actions.ts`.

### 11.1 For the owner

- **People with access:** everyone with a login to the shop, with role chip and "(you)". A **Remove**
  button appears only next to staff members.
- **Add a staff member** form: Name (2–80), Email (must be unused), Temporary password (8+ chars). A
  **Generate** link makes a readable password like `pakka-7k3m-q9tx` (no look-alike letters such as 0/o
  or 1/l). An eye button shows or hides it.
- After **Add staff member**: a one-time card shows the email and password with **Share on WhatsApp**,
  **Copy details** and **Add another**. The password is stored only as a bcrypt hash, so this is the
  only time it can be seen.
- **Remove** opens a dialog "Remove <name>? … will be signed out and can't log in to your shop again.
  Orders they created stay as they are." Because every request re-reads the user from the database, a
  removed staff member is locked out on their next click.
- The server refuses to remove the owner or yourself.
- **Who can do what:** a table built directly from `can()` in `src/lib/permissions.ts`, so it always
  matches what the server enforces.

### 11.2 For staff

The Team menu item is hidden. If staff open `/app/team` directly they see the member list and the
permissions table, with the note "You're signed in as staff, so this list is read-only." No add form and
no remove buttons. The server also refuses (`Only the shop owner can manage the team.`).

### 11.3 States on team

| State | What you see |
| --- | --- |
| Loading | Skeleton (`team/loading.tsx`). |
| No staff yet | "Abhi sirf aap hain" with **Add your first staff member** (owner). |
| Form errors | Under each field; "That email is already in use." for a taken email. |
| After remove | "Staff member removed. They can no longer log in to your shop." |

---

## 12. Courier CSV export

Route: `src/app/api/export/orders/route.ts`. Button: on the Orders page header.

- The button **Courier CSV (n)** appears when there are confirmed orders; `n` is the number of `confirmed`
  orders. With none, it is greyed out with the tooltip "No pakka orders to export yet".
- **Owner only** (`order.export` in `src/lib/permissions.ts`). Staff see the button greyed out with the
  tooltip "Only the shop owner can download the courier sheet", and the route answers `403` if staff
  open the URL directly. The sheet holds every customer's phone and address in bulk.
- **Default status is `confirmed` (Pakka) only**, so unconfirmed COD parcels never reach the courier
  sheet. The route also accepts `?status=confirmed,shipped` (comma list), but the app has no button for
  that today.
- File name: `<shop-slug>-<statuses>-orders-<YYYY-MM-DD>.csv`, oldest order first.
- Columns:

  | Column | Value |
  | --- | --- |
  | Order Ref | Order code, e.g. `PK-1042` |
  | Consignee Name | Customer name |
  | Consignee Phone | Phone as `0321-4567890` |
  | Destination City | Order city |
  | Consignee Address | Order address |
  | Items | `2 x Lawn suit; 1 x Dupatta` |
  | Pieces | Total quantity of all items |
  | COD Amount (PKR) | Order total |
  | Special Instructions | Order notes |

- Safety: every cell is quoted, and cells that start with `=`, `+`, `-`, `@` are prefixed with `'` so a
  spreadsheet cannot run them as formulas. The file starts with a UTF-8 BOM so Excel shows Urdu names
  correctly.
- Signed-out request: `401 Please log in`. Owner and staff can both download it.
- The headers are written to suit bulk upload sheets (TCS, Leopards, PostEx are named in the tooltip).
  Exact column names may still need a small change for each courier's template.

---

## 13. Order status machine

From `NEXT_STATUSES` in `src/lib/status.ts`. Staff and owner move orders with the buttons in
[section 8.1](#81-next-step-card-status-actions). The customer can only act while the order is `new` or
`awaiting` (`customerCanAct()`).

```mermaid
stateDiagram-v2
    state "New" as NEW
    state "Awaiting confirmation" as AWAITING
    state "Confirmed (Pakka)" as CONFIRMED
    state "Shipped" as SHIPPED
    state "Delivered" as DELIVERED
    state "Returned (RTO)" as RETURNED
    state "Cancelled" as CANCELLED

    [*] --> AWAITING: Save order on Paste a chat
    [*] --> NEW: seeded demo data
    NEW --> AWAITING: Mark awaiting or Send on WhatsApp
    NEW --> CONFIRMED: Mark pakka or customer confirms
    NEW --> CANCELLED: Cancel order or customer cancels
    AWAITING --> CONFIRMED: Mark pakka or customer confirms
    AWAITING --> CANCELLED: Cancel order or customer cancels
    CONFIRMED --> SHIPPED: Mark shipped
    CONFIRMED --> CANCELLED: Cancel order
    SHIPPED --> DELIVERED: Mark delivered
    SHIPPED --> RETURNED: Mark returned
    DELIVERED --> [*]
    RETURNED --> [*]
    CANCELLED --> [*]
```

| Status | Label (`STATUS_LABEL` in `src/lib/status.ts`) | Badge (`STATUS_BADGE_LABEL` in `src/components/ui/badge.tsx`) | Can the customer act? | Address editable by staff? |
| --- | --- | --- | --- | --- |
| `new` | New | "New", grey | Yes | Yes |
| `awaiting` | Awaiting confirmation | "Awaiting confirm", amber | Yes | Yes |
| `confirmed` | Confirmed | "Pakka" with a tick, green | No (read-only) | Yes |
| `shipped` | Shipped | "Shipped", blue | No | No (notes only) |
| `delivered` | Delivered | "Delivered", green | No | No (notes only) |
| `returned` | Returned | "Returned (RTO)", red | No | No (notes only) |
| `cancelled` | Cancelled | "Cancelled", grey, struck through | No | No (notes only) |

Address editing follows `addressEditable()` in `src/components/orders/order-helpers.ts`.

`delivered`, `returned` and `cancelled` are final: there is no way back.

> Note: an order saved from **Paste a chat** (from a chat or typed manually) starts directly at
> `awaiting`, not `new` (`createOrderAction`). `new` is the database default for `orders.status` and is
> used by the seeded demo data (`scripts/seed.ts`); **Send on WhatsApp** or **Mark awaiting** moves
> those orders to `awaiting`.

---

## 14. Risk score rules

`scoreRisk()` in `src/lib/risk.ts`. The score is clamped to 0–100.

| Signal | Points |
| --- | --- |
| Phone missing or not a valid Pakistani mobile | +30 |
| Earlier orders from this phone that were **returned** | +40 each, at most +80 |
| Address shorter than 15 characters | +20 |
| Address 15+ characters but no house / street / block words or numbers | +20 |
| Order total above Rs 8,000 (`HIGH_VALUE_THRESHOLD`) | +10 |
| No earlier (non-cancelled) orders from this phone | +10 |
| Customer confirmed via the pakka link | −30 |

| Band | Score |
| --- | --- |
| Low | 0–29 |
| Medium | 30–59 |
| High | 60–100 |

**When the score is calculated:**

1. Live in the browser while you fill the draft (preview only).
2. On **Save order** (with real history from the database).
3. When the customer **confirms** (with −30) or **fixes the address** on their page.
4. When staff **change the address** on the order page.
5. For a customer's other open orders (`new`, `awaiting`, `confirmed`) when one of their orders is marked
   **delivered** or **returned**.

A notes-only edit never changes the score, so the "Rs saved" number for cancelled orders stays stable.

---

## 15. Permissions

The role matrix is in one place: `can(user, action)` in `src/lib/permissions.ts`. Every server action
for signed-in users (capture, orders, team) calls it, so hiding a button is only for convenience; a
forged request is still refused. The public `/c/[token]` actions do not use `can()`; they are guarded
by the token and `customerCanAct()` instead.

| Action (`Action` in `permissions.ts`) | Owner | Staff | Customer (via `/c/[token]`) |
| --- | :---: | :---: | :---: |
| `order.create`: paste chats, save new orders | Yes | Yes | No |
| `order.update`: move statuses, send pakka link, edit address and notes | Yes | Yes | No |
| `order.delete`: delete an order | Yes | No | No |
| `revenue.view`: Cash collected tile, Total spent column and stat | Yes | No | No |
| `order.export`: download the courier CSV | Yes | No | No |
| `team.manage`: add and remove staff | Yes | No | No |

Actions that are **not** in `permissions.ts` but are controlled elsewhere:

| Action | Owner | Staff | Customer | Where it is enforced |
| --- | :---: | :---: | :---: | --- |
| See dashboard, orders, customers, Rs saved | Yes | Yes | No | `requireUser()` |
| See Team page | Yes | Read-only (menu hidden) | No | `src/app/app/team/page.tsx` |
| Confirm own order | No button | No button | Yes, while `new` / `awaiting` | `customerCanAct()` + token |
| Fix own delivery address | (staff edit it on the order page) | (same) | Yes, while `new` / `awaiting` | `updateAddressAction` |
| Cancel own order | (via Cancel order) | (via Cancel order) | Yes, while `new` / `awaiting` | `cancelOrderAction` |

Every query is also scoped to the user's own shop (`shopId`), so one shop can never see another shop's
orders or customers, even with a guessed id.

---

## 16. Loading, empty and error states

A summary of every state that exists in the code.

| Screen | Loading | Empty | Error / not found |
| --- | --- | --- | --- |
| Landing `/` | none (static) | none | global `not-found.tsx` for bad URLs |
| Sign up / Log in | Button pending text | none | Red banner + field errors |
| Dashboard | `app/loading.tsx` + `DashboardSkeleton` | First-run card; "Sab pakka hai"; "No activity yet"; "No deliveries yet" on RTO tile | Global `error.tsx` |
| Paste a chat | `capture/loading.tsx`; "Reading chat…" | Placeholder text and sample chips | Banner with Try again / Type it manually; save error keeps draft; lookup Retry |
| Orders list | `orders/loading.tsx` | "Abhi tak koi order nahi"; "No matching orders" | `orders/error.tsx` |
| Order detail | `orders/[id]/loading.tsx`; buttons show "Saving…" | "No activity recorded yet" on timeline | `orders/[id]/not-found.tsx`; inline action errors |
| Customer page `/c/[token]` | `c/[token]/loading.tsx`; button pending text | none | `c/[token]/not-found.tsx`; `c/[token]/error.tsx`; inline errors; "locked" message |
| Customers | `customers/loading.tsx`, `customers/[id]/loading.tsx` | "No customers yet"; search empty; "No orders on record" | `customers/[id]/not-found.tsx`; global error |
| Team | `team/loading.tsx`; "Adding…", "Removing…" | "Abhi sirf aap hain" | Banner + field errors |
| Courier CSV | Browser download | Button greyed out when no pakka orders | `401` when signed out, `403` for staff |

Shared building blocks: `EmptyState`, `Skeleton`, `NoticeBanner`, `SubmitButton` (uses `useFormStatus`
to lock itself while pending) and `ConfirmDialog` (native `<dialog>`), all in `src/components/ui/`.

Success messages after a redirect use fixed text codes, not text from the URL (`src/lib/notices.ts`):
`order_saved`, `order_deleted`, `staff_removed`. A crafted link cannot show made-up text inside the app.

---

## 17. Limits you should know about

These are true of the code as it is today. They are honest gaps, not bugs we are hiding. The plan to
close them is in [09-future-scope.md](./09-future-scope.md).

| Area | Today | Notes |
| --- | --- | --- |
| Pricing and plans | Shown on the landing page only | No billing, no plan field, no 50-order limit, no staff limit. |
| Shop WhatsApp number | Only set by the seed script | Sign-up does not ask for it and there is no settings screen, so the "Message <shop> on WhatsApp" button on the customer page only appears for the demo shop. |
| Sending WhatsApp | Opens `wa.me` with a ready message | The seller presses Send in WhatsApp. There is no WhatsApp Business API and no automatic reminders. |
| Courier | CSV download only | No direct booking or tracking through courier APIs. |
| Editing items or customer name/phone on an order | Not available | Only address, city and notes can be edited after saving. To change items, cancel and create a new order. |
| Orders list size | Latest 100 per view | Older orders are found with search. No pagination yet. |
| Password reset / change | Not available | Staff get a temporary password from the owner; there is no "forgot password" flow. |
| "Rs saved" cost per parcel | Fixed at Rs 350 | `RTO_COST_PKR` in `src/lib/risk.ts`; not set per shop. |
| Risk history | Per shop only | A refuser flagged by one shop is not flagged in another shop. |
