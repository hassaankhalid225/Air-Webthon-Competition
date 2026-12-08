# Pakka

**Paste a WhatsApp order chat, get a clean order in seconds, and let the customer confirm it ("pakka karo") before you ship, so fake Cash-on-Delivery orders stop eating your courier money.**

Live: **https://air-webthon-competition.vercel.app**

---

## Documentation

Full docs are in [`docs/`](./docs/README.md). Start with the index; it gives the reading order.

| Doc | What it covers |
| --- | --- |
| [Product overview](./docs/01-product-overview.md) | Problem, customer, business model, pricing |
| [Features guide](./docs/02-features-guide.md) | Every screen, status flow, permissions |
| [Architecture](./docs/03-architecture.md) | Stack, folder structure, request flow, auth |
| [Database](./docs/04-database.md) | Tables, ER diagram, migrations, seed |
| [AI parser and risk engine](./docs/05-ai-parser-and-risk-engine.md) | How a chat becomes an order, how risk is scored |
| [Routes and actions](./docs/06-routes-and-actions.md) | Every page, server action and API route |
| [Setup and deployment](./docs/07-setup-and-deployment.md) | Run locally, env vars, Neon, Vercel |
| [Security and quality](./docs/08-security-and-quality.md) | Security measures, tests, known gaps |
| [Future scope](./docs/09-future-scope.md) | Roadmap after the hackathon |
| [Demo script](./docs/DEMO.md) | 5–7 minute live demo and judge Q&A |

---

## Founder answers

| Question | Answer |
| --- | --- |
| **Who is the customer?** | Pakistani social-commerce sellers: Instagram, Facebook and WhatsApp home businesses (clothes, cosmetics, bakery, handmade) doing 10–200 Cash-on-Delivery orders a week. |
| **What is the pain?** | Orders arrive as messy chats in Roman Urdu + English. Sellers copy them by hand into notebooks or Excel and miss orders. 20–30% of COD parcels are refused or fake (RTO). Each one costs about Rs 250–400 in courier fees and keeps stock stuck for a week. |
| **Why would they pay?** | One avoided fake order a week saves about Rs 350. Three a month (Rs 1,050) already cover the Rs 999/month Pro plan. The dashboard shows the "Rs saved" number so the seller can see it. |
| **Why is it better than now?** | Paste a chat and the order is filled in within seconds, not typed by hand. Every order gets a customer confirmation link before it ships. A risk score flags repeat refusers and incomplete addresses, and confirmed orders export straight to a courier CSV. |

---

## Demo accounts

Both accounts belong to the same demo shop, **Zara's Closet** (Lahore), which has realistic, fictional orders. The login page has one-tap buttons that fill these in.

| Role | Email | Password | What they can do |
| --- | --- | --- | --- |
| Owner (Zara Ahmed) | `owner@pakka.demo` | `pakka1234` | Everything: capture, edit, status, **delete orders**, **team**, **revenue numbers** |
| Staff (Bilal Khan) | `staff@pakka.demo` | `pakka1234` | Capture and edit orders, move statuses. Cannot delete orders, manage the team, see revenue or download the courier CSV. |

You can also create your own shop at `/signup`. You become its owner and land on an empty dashboard.

---

## Features, and how to try each one

| Feature | Where | How to try it |
| --- | --- | --- |
| **Paste a chat, get an order** | `/app/capture` ("Paste a chat") | Log in as owner, click **Paste a chat**, pick a sample chip (e.g. "Hira · Lahore · 1 suit") or paste your own chat, then click **Read chat**. Name, phone, city, address, items and prices fill in, and the risk score shows live. Edit anything, then click **Save order**. |
| **Customer confirmation link** | Order page → "Pakka link" card | Open any order with status *New* or *Awaiting*. **Send on WhatsApp** opens `wa.me` with a ready Roman Urdu message and logs `link_sent` on the timeline. **Preview customer page** opens the link. |
| **Public customer page (no login)** | `/c/[token]` | On the customer page, tap **Haan, order pakka hai** (confirm), **Address theek karein** (fix the address) or **Cancel order**. The order status, risk score and timeline update in the seller's app. |
| **Risk score** | Capture page, order page "Risk" card, orders filter | Every order gets a 0–100 score with plain-language reasons (see the rules below). Filter `/app/orders` by risk band. |
| **Dashboard** | `/app` | Orders this week, % confirmed, RTO rate (30 days), cash collected (owner only), **Rs saved by Pakka**, status pipeline, a "needs action" list (unconfirmed for over 24h, high risk) and recent activity. |
| **Orders list and status flow** | `/app/orders`, `/app/orders/[id]` | Search by name, phone or code (e.g. `PK-1012`) and filter by status or risk. On an order, use **Next step** to move it: new → awaiting → confirmed → shipped → delivered or returned. Orders can be cancelled from new, awaiting or confirmed. |
| **Courier CSV** | `/app/orders` → **Courier CSV (n)** | Downloads `/api/export/orders?status=confirmed`: confirmed orders only, with the columns couriers use for bulk upload (consignee, phone, city, address, pieces, COD amount). `?status=confirmed,shipped` selects other statuses. |
| **Customers and trust** | `/app/customers`, `/app/customers/[id]` | Each customer shows order count, returned count and a trust badge (trusted / new / watch / risky). Repeat customers are recognised during capture. |
| **Team and permissions** | `/app/team` (owner only) | The owner adds staff (name, email, temporary password) or removes them. A permissions card shows the role matrix. Log in as staff: the Team tab is hidden and **Delete order** is disabled with "Only the shop owner can delete orders". |
| **Light / dark theme** | Sidebar toggle | Light by default, remembered per browser, never follows the OS setting. |

### Chat parser: AI with a rules fallback

`src/lib/parse-chat.ts` uses **Claude** (Anthropic Messages API) when `ANTHROPIC_API_KEY` is set. Otherwise, or if the call fails or times out, it uses our **rules engine**, a heuristic parser for Pakistani chats. It understands phone formats (`03xx`, `+92 3xx`), city and area names, prices written as `Rs`/`PKR`/`-`/`=`/`@`, quantity words (`2x`, `do`), and address cues (`house`, `h#`, `street`, `gali`, `mohalla`, `sector`, `block`). If the AI leaves a field empty, the rules result fills it. The capture screen shows which engine read the chat ("Read by AI" or "Read by smart rules"). The product works fully with no AI key.

### Risk rules (`src/lib/risk.ts`)

| Signal | Points |
| --- | --- |
| Phone missing or not a valid Pakistani mobile | +30 |
| Each earlier returned/refused order from the same phone in this shop | +40 each, capped at +80 |
| Address shorter than 15 characters, or without house/street/block details | +20 |
| COD total over Rs 8,000 | +10 |
| New customer (no earlier orders) | +10 |
| Customer confirmed via the pakka link | −30 |

Score is clamped to 0–100. Bands: **0–29 low, 30–59 medium, 60+ high**. **Rs saved** = high-risk orders (60+) cancelled before shipping × Rs 350, the average courier loss of one refused COD parcel.

---

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions, a route handler for CSV)
- **React 19**, **TypeScript**
- **Tailwind CSS v4**, Geist Sans / Geist Mono, lucide icons
- **Drizzle ORM** + **Neon Postgres** (postgres-js driver, `prepare: false` for the pooler)
- **Our own auth**: bcrypt password hashes (`bcryptjs`), HS256 JWT session cookie (`jose`), no auth vendor
- **Zod v4** validation shared by forms and server actions
- Deployed on **Vercel**

---

## Architecture

```mermaid
flowchart LR
  subgraph Seller["Seller (owner / staff), logged in"]
    A["/app dashboard<br/>/app/capture<br/>/app/orders<br/>/app/customers<br/>/app/team"]
  end
  subgraph Customer["Customer, no login"]
    C["/c/[token]<br/>confirm / fix address / cancel"]
  end

  A -- "Server Actions<br/>requireUser → zod → can() → write → order_event" --> S["Next.js 16 server<br/>(Vercel)"]
  C -- "Server Actions<br/>token lookup only" --> S
  A -- "GET /api/export/orders" --> S
  S -- "parse chat (optional)" --> AI["Claude API<br/>(only if ANTHROPIC_API_KEY)"]
  S -- "fallback / gap-fill" --> R["Rules parser + risk scorer<br/>(pure TypeScript)"]
  S -- "Drizzle ORM" --> DB[("Neon Postgres")]
  A -. "Send on WhatsApp (wa.me link)" .-> W["Customer's WhatsApp"]
  W -. "opens link" .-> C
```

In text form:

1. **Proxy** (`src/proxy.ts`) redirects `/app/*` to `/login` when there is no session cookie. It checks only that the cookie exists, so it is a convenience, not security.
2. **Every page and action** calls `requireUser()` / `getCurrentUser()`. These verify the JWT and **read the user and shop again from the database** on each request, so a removed staff member loses access straight away.
3. **Every write** follows the same pattern: `requireUser → zod parse → can(user, action) → DB write scoped to user.shop.id → insert order_event → revalidatePath`.
4. **Customers** reach only `/c/[token]`. The token is an unguessable random string and is the only key to that one order.

---

## Data model (`src/db/schema.ts`)

```
shops ──< users                 (role: owner | staff)
  │
  ├──< customers                (unique per shop + phone, phone stored as 03XXXXXXXXX)
  │        │
  └──< orders >─────────────────┘
           │   code PK-1042 (unique per shop), status, items jsonb {name, qty, price}[],
           │   subtotal / deliveryFee / total (integer PKR), city, address, notes, rawChat,
           │   source (chat | manual), riskScore 0–100, riskReasons jsonb,
           │   confirmToken (unique), confirmedAt, createdById → users
           │
           └──< order_events    (created, status, customer_confirmed, customer_cancelled,
                                 address_updated, link_sent) → order timeline
```

Order status machine: `new → awaiting → confirmed → shipped → delivered | returned`. `cancelled` can be reached from new, awaiting or confirmed.

---

## Security notes

- **Server-side permission checks.** `can(user, action)` in `src/lib/permissions.ts` is checked inside every server action (`order.create`, `order.update`, `order.delete`, `team.manage`, `revenue.view`). Hidden or disabled buttons are only UX. If a staff member posts a delete request directly, the server still refuses it.
- **Shop scoping.** Every query filters by the logged-in user's `shopId`, which is taken from the database and never from the request. One shop can never read or change another shop's orders, customers or CSV.
- **Token-only public page.** `/c/[token]` uses a 144-bit random token (`crypto.randomBytes(18)`, base64url). It shows one order and allows only three actions: confirm, fix address, cancel. These work only while the order is *new* or *awaiting*. After that the page is read-only, and the server re-checks the status on every action.
- **CSV formula-injection guard.** Every CSV cell is quoted. Values starting with `=`, `+`, `-`, `@`, tab or CR get a leading `'`, so a customer name like `=HYPERLINK(...)` cannot run in Excel. The file also starts with a UTF-8 BOM so Urdu names open correctly.
- **Auth.** Passwords are hashed with bcrypt. The session is an HS256 JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production) and expires after 30 days. Emails are stored lowercased.
- **Validation.** All inputs are parsed with shared Zod schemas. Expected failures return field errors to the form instead of crashing to an error page.
- **Secrets** live only in environment variables (`.env.local` locally, Vercel project settings in production) and are never committed.

---

## Local setup

Requirements: Node 20+, a Postgres database (a free Neon project works).

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (`POSTGRES_URL` / `STORAGE_URL` also work) |
| `SESSION_SECRET` | Random string of at least 32 characters, used to sign session JWTs (required in production) |
| `ANTHROPIC_API_KEY` | Optional. Turns on the AI chat parser. Without it, the rules engine is used. |
| `NEXT_PUBLIC_APP_URL` | Optional. Public base URL used in customer links. |

```bash
npm run db:migrate   # create tables (drizzle/0000_init.sql)
npm run db:seed      # demo shop "Zara's Closet" + owner/staff accounts (resets that shop only)
npm run build
npm run start        # http://localhost:3000
```

Checks:

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm test             # unit tests: phone, risk, permissions, status machine, validation, parser
```

---

## Project layout

```
src/
  app/
    page.tsx                 landing page
    (auth)/login, signup     auth pages + actions
    app/                     signed-in app: dashboard, capture, orders, customers, team
    c/[token]/               public customer confirmation page
    api/export/orders/       courier CSV route
  components/                UI by area (capture, orders, dashboard, public, team, ui)
  db/                        Drizzle schema + client
  lib/                       auth, permissions, parse-chat, risk, phone, format, validation
  proxy.ts                   optimistic route guard
scripts/                     migrate, seed, tests
docs/SPEC.md                 product + build spec
docs/DEMO.md                 live demo script
```

---

## Team

**University of Sargodha**

- Hassaan Khalid
- Usman Shoukat
- Yumna Aziz
- Hamna
