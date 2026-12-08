# 03 · Architecture

This page explains how Pakka is built: the tools we picked, how the folders are laid out, what
happens on every request, and how login, roles and page refresh work.

Everything here was read from the code. Where `docs/SPEC.md` (our first plan) and the code
disagree, the code is the truth.

- Live app: https://air-webthon-competition.vercel.app
- Repo: https://github.com/hassaankhalid225/Pakka-COD-Orders

---

## 1. Tech stack

Versions come from `package.json`. A `^` means "this version or a newer minor/patch"; the exact
installed version is locked in `package-lock.json`.

### Runtime dependencies

| Package | Version | What we use it for | Why we chose it |
|---|---|---|---|
| `next` | `16.5.0` | App Router, Server Components, Server Actions, one route handler, `proxy.ts` | One project for UI and backend. Server Actions remove the need for a separate API for forms. Deploys to Vercel with zero setup. |
| `react`, `react-dom` | `19.3.1` | UI, `useActionState`, `useFormStatus`, `Suspense` | Needed by Next 16. `useActionState` gives every form a pending, error and success state with very little code. |
| `drizzle-orm` | `^0.45.4` | Typed SQL queries, transactions, row locks (`.for("update")`) | Close to plain SQL, so the team can read every query. Types come straight from `src/db/schema.ts`. |
| `postgres` | `^4.2.0` | Postgres driver used by the app at runtime (`src/db/index.ts`) | Works with Drizzle and supports real transactions and `SELECT ... FOR UPDATE`, which our status changes need. |
| `@neondatabase/serverless` | `^1.2.2` | HTTPS driver used only by `scripts/migrate.ts` and `scripts/seed.ts` | Migrations and seeding work over HTTPS, so they still run on a network that blocks port 5432. |
| `zod` | `^4.6.7` | Validation of every form and action input (`src/lib/validation.ts`) | One schema per input, shared by the form errors and the server check. |
| `bcryptjs` | `^3.0.3` | Password hashing (`src/lib/auth/password.ts`) | Pure JavaScript, no native build step on Vercel. |
| `jose` | `^6.3.0` | Signing and checking the session JWT (`src/lib/auth/session.ts`) | Small, standard, works in every Next runtime. No auth vendor needed. |
| `lucide-react` | `^1.88.0` | Icons | One icon set for the whole app. |
| `geist` | `^1.9.2` | Geist Sans and Geist Mono fonts (`src/app/layout.tsx`) | Clean font pair, loaded by Next with no layout shift. |

### Dev dependencies

| Package | Version | What we use it for |
|---|---|---|
| `tailwindcss`, `@tailwindcss/turbopack` | `4.3.3` | Styling. `next.config.ts` adds the Turbopack CSS loader; `src/app/globals.css` starts with `@import "tailwindcss"`. |
| `drizzle-kit` | `^0.31.11` | Generates SQL migrations into `drizzle/` (`npm run db:generate`, config in `drizzle.config.ts`). |
| `typescript` | `^5` | `strict: true` in `tsconfig.json`; `@/*` maps to `src/*`. |
| `eslint`, `eslint-config-next` | `^10`, `16.5.0` | Linting (`npm run lint`). |
| `tsx` | `^4.23.15` | Runs the TypeScript scripts: migrate, seed and unit tests (`npm test` runs `scripts/test-lib.ts`). |
| `dotenv` | `^18.0.10` | Loads `.env.local` in scripts and `drizzle.config.ts`. |

### Things we did **not** add (on purpose)

- **No Anthropic SDK.** `src/lib/parse-chat.ts` calls `https://api.anthropic.com/v1/messages`
  with plain `fetch`. One small call did not need a whole SDK.
- **No auth library.** The session and password helpers are about 145 lines of our own code in
  `src/lib/auth/` (section 5).
- **No state library, no UI kit, no chart library.** Server Components load the data; the
  sparkline and pipeline bar are our own components in `src/components/dashboard/`.

### Environment variables read by the code

| Name | Used in | Notes |
|---|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`, `STORAGE_URL`) | `src/db/index.ts`, scripts, `drizzle.config.ts` | Read in that order of preference. |
| `SESSION_SECRET` | `src/lib/auth/session.ts` | Must be at least 32 characters. In production the app throws if it is missing or shorter. In development a fixed fallback is used when it is not set. |
| `ANTHROPIC_API_KEY` | `src/lib/parse-chat.ts` | Optional. Without it the rules parser is used. |
| `ANTHROPIC_MODEL` | `src/lib/parse-chat.ts` | Optional. Default is `claude-haiku-5-5`. |
| `NEXT_PUBLIC_APP_URL` | `src/lib/request-url.ts`, `src/lib/format.ts` | Optional. Forces the base URL used in customer links. |
| `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL` | `src/lib/format.ts` | Set by Vercel. Fallback for the link base URL. |

---

## 2. Folder structure

The real tree of `src/`, two levels deep.

```text
src/
├── proxy.ts                  Next 16 "proxy" (old name: middleware). Cookie-based redirects only.
├── app/                      All routes (App Router)
│   ├── layout.tsx            Root HTML, fonts, theme script that runs before paint
│   ├── page.tsx              Public landing page "/"
│   ├── globals.css           Tailwind import and design tokens (light/dark via data-theme)
│   ├── error.tsx             Friendly error page with a retry button
│   ├── not-found.tsx         404 page
│   ├── favicon.ico
│   ├── (auth)/               /login and /signup, plus loginAction and signupAction
│   ├── app/                  The signed-in seller area (/app/...), its pages and server actions
│   ├── c/                    Public customer page /c/[token] and its server actions
│   └── api/                  Route handler: GET /api/export/orders (courier CSV)
├── components/
│   ├── auth/                 Login form, signup form, the story panel beside them
│   ├── brand/                Logo and wordmark
│   ├── capture/              Paste-a-chat workspace: chat box, draft form, item rows, risk preview
│   ├── customers/            Customer list, avatar, trust badge, order history
│   ├── dashboard/            KPI cards, "Rs saved" card, pipeline bar, sparkline, needs-action, activity
│   ├── landing/              Sections of the public landing page (hero, problem, pricing, ...)
│   ├── orders/               Order list, filters, detail cards, status buttons, RefreshOnFocus
│   ├── public/               Customer page parts: receipt, confirm/cancel/address buttons, light theme lock
│   ├── shell/                App shell: sidebar / bottom nav, user panel
│   ├── team/                 Member list, add-staff form, remove button, permissions table
│   └── ui/                   Shared building blocks: Button, Card, Field, ConfirmDialog, SubmitButton, ...
├── db/
│   ├── index.ts              Lazy Drizzle client over postgres-js (one pool reused)
│   └── schema.ts             Tables, enums, relations and types
└── lib/
    ├── auth/                 password.ts (bcrypt) and session.ts (JWT cookie, getCurrentUser, requireUser)
    ├── permissions.ts        Role matrix and can()
    ├── orders.ts             All shop-scoped read helpers, risk lookup, order codes, re-scoring
    ├── risk.ts               Pure risk scorer and customer trust badge
    ├── parse-chat.ts         Chat -> order: Claude API with a rules parser fallback
    ├── status.ts             Order status list, labels and allowed transitions
    ├── validation.ts         Zod schemas for every form
    ├── dashboard-extra.ts    Orders per day (Pakistan time) for the sparkline
    ├── phone.ts              Pakistani mobile number normalising and formatting
    ├── format.ts             PKR / date formatting, wa.me links, confirm message text
    ├── request-url.ts        Works out the site origin for customer links
    ├── tokens.ts             Random confirm token for /c/[token]
    ├── notices.ts            Fixed success messages shown after a redirect
    ├── db-errors.ts          Detects Postgres unique-violation errors (23505)
    └── theme.ts              Light/dark theme storage key and helpers
```

Outside `src/`:

| Path | Purpose |
|---|---|
| `drizzle/0000_init.sql` | The one SQL migration (tables, enums, indexes, checks). |
| `scripts/migrate.ts` | Applies `drizzle/` migrations over HTTPS (`npm run db:migrate`). |
| `scripts/seed.ts` | Deletes and recreates the demo shop `zaras-closet` with fictional data (`npm run db:seed`, `--dry-run` supported). |
| `scripts/test-lib.ts` | Unit tests for the pure helpers (`npm test`). |
| `next.config.ts` | `cacheComponents: false` and the Tailwind Turbopack loader. |

---

## 3. Request flow

Every signed-in request goes through the same layers.

```mermaid
flowchart LR
  B["Browser"] --> P["src/proxy.ts<br/>cookie present?"]
  P -- "no cookie on /app" --> L["redirect /login"]
  P -- "ok" --> R["Server Component page<br/>or Server Action"]
  R --> U["requireUser()<br/>verify JWT + re-read user"]
  U -- "invalid / user gone" --> RL["redirect /login?reauth=1"]
  U --> V["zod schema<br/>(actions only)"]
  V --> C["can(user, action)"]
  C --> D["Drizzle query<br/>WHERE shop_id = user.shop.id"]
  D --> N[("Neon Postgres")]
  D --> E["insert order_events<br/>(writes only)"]
  E --> RV["revalidatePath('/', 'layout')"]
```

Step by step:

1. **Proxy** (`src/proxy.ts`). Runs only on `/app`, `/app/:path*`, `/login`, `/signup`. It
   only checks if the `pakka_session` cookie **exists**. No cookie on `/app/...` → redirect to
   `/login`. Cookie present on `/login` or `/signup` → redirect to `/app`, unless the URL has
   `?reauth` (this stops a redirect loop when the cookie is stale). The proxy is a convenience,
   not security.
2. **Page or action.** `src/app/app/layout.tsx` calls `requireUser()` for every `/app` page,
   and every page and every data action calls it again. React `cache()` makes sure the user is read from
   the database only **once per request** even when called many times.
3. **Validation.** Server actions parse their input with a zod schema from
   `src/lib/validation.ts` (or a small local schema). Bad input returns field errors; nothing is
   thrown.
4. **Permission.** `can(user, action)` from `src/lib/permissions.ts`. A "no" returns a friendly
   message, never an error page.
5. **Database.** Drizzle query through `db` from `src/db/index.ts`. Every query has
   `shop_id = user.shop.id` in its `WHERE`. Multi-step writes run in `db.transaction(...)`, and
   status updates include the old status in the `WHERE` so two people clicking at the same
   moment cannot skip a step.
6. **Event log.** Every order change inserts one row in `order_events` (the order timeline and
   the dashboard activity feed read from it).
7. **Refresh.** `revalidatePath("/", "layout")`, then either `redirect(...)` or a returned
   `{ ok, message }` that the form shows.

### Database connection (`src/db/index.ts`)

- `db` is a lazy `Proxy`: importing the file does not connect. The first query creates the
  client.
- One `postgres` pool is stored on `globalThis.__pakkaDb`, so hot reloads and warm Vercel
  functions reuse it.
- Pool settings: `prepare: false` (needed for Neon's pooled connection), `max: 5` in production
  (3 in development), `idle_timeout: 20`, `connect_timeout: 15` seconds.

---

## 4. The main flow: capture → save → customer confirms → dashboard

### Flowchart

```mermaid
flowchart TD
  A["Seller pastes chat<br/>/app/capture"] --> B["parseChatAction(text)"]
  B --> C{"ANTHROPIC_API_KEY set?"}
  C -- "yes" --> D["Claude API<br/>12 s timeout"]
  C -- "no" --> E["parseChatRules(text)"]
  D -- "fails or times out" --> E
  D --> F["Draft form<br/>(nothing saved yet)"]
  E --> F
  F --> G["lookupCustomerAction(phone)<br/>returning customer?"]
  F --> H["createOrderAction(form)"]
  H --> I["Transaction:<br/>assessRisk, upsert customer,<br/>next PK- code, insert order,<br/>event 'created'"]
  I --> J["Order page /app/orders/[id]<br/>status: awaiting"]
  J --> K["Send on WhatsApp<br/>markLinkSentAction + wa.me link"]
  K --> L["Customer opens /c/[token]"]
  L --> M{"Customer choice"}
  M -- "Haan, order pakka hai" --> N["confirmOrderAction<br/>status confirmed, risk -30"]
  M -- "Address theek karein" --> O["updateAddressAction<br/>risk re-scored"]
  M -- "Cancel order" --> P["cancelOrderAction<br/>status cancelled"]
  O --> L
  N --> Q["revalidatePath"]
  P --> Q
  Q --> R["Seller tab refreshes<br/>RefreshOnFocus"]
  R --> S["Dashboard KPIs,<br/>pipeline, activity"]
```

### Sequence diagram

```mermaid
sequenceDiagram
  autonumber
  actor Seller
  participant App as Next.js server
  participant AI as Claude API
  participant DB as Neon Postgres
  actor Customer

  Seller->>App: parseChatAction(chat text)
  App->>App: requireUser, zod (12 to 10,000 chars), can order.create
  alt ANTHROPIC_API_KEY is set
    App->>AI: POST /v1/messages (first 6,000 chars)
    AI-->>App: JSON order
  else no key, error or timeout
    App->>App: parseChatRules(text)
  end
  App-->>Seller: draft (name, phone, city, address, items)
  Seller->>App: createOrderAction(form)
  App->>DB: BEGIN, assessRisk, upsert customer, nextOrderCode
  App->>DB: insert order (status awaiting), insert event created, COMMIT
  App-->>Seller: redirect to /app/orders/id with notice
  Seller->>App: markLinkSentAction(orderId)
  App->>DB: insert event link_sent
  Seller->>Customer: WhatsApp message with /c/token link
  Customer->>App: open /c/token
  App->>DB: getOrderByToken(token)
  App-->>Customer: receipt and buttons
  Customer->>App: confirmOrderAction(token)
  App->>DB: lock row, assessRisk with confirmedViaLink, set confirmed
  App->>DB: insert event customer_confirmed
  App->>App: revalidatePath('/', 'layout')
  App-->>Customer: redirect /c/token?done=confirmed
  Seller->>App: tab focus or 15 s poll, router.refresh()
  App->>DB: getDashboardStats / getOrder
  App-->>Seller: order shows Confirmed, KPIs updated
```

Key facts behind the diagrams:

- `parseChat()` always runs the rules parser first. If the AI answer is good, empty AI fields
  are filled from the rules result (`src/lib/parse-chat.ts`).
- AI call settings: `max_tokens: 800`, chat cut to 6,000 characters, 12-second abort timer.
  Any failure (no key, HTTP error, bad JSON, timeout) quietly falls back to the rules parser.
- `createOrderAction` makes up to **3 attempts** (`CODE_ATTEMPTS`), so up to 2 retries, if two
  orders get the same `PK-` code at the same moment (the unique index `orders_shop_code_uq` catches it).
- Order codes start at `PK-1001` for each shop (`nextOrderCode` in `src/lib/orders.ts`).
- The confirm token is 18 random bytes in base64url (`src/lib/tokens.ts`), so 24 characters.
  `getOrderByToken` rejects anything that does not match `^[A-Za-z0-9_-]{16,64}$` before
  touching the database.

---

## 5. Authentication design (`src/lib/auth/*`)

We wrote our own small auth. No vendor, no email step.

| Part | How it works | File |
|---|---|---|
| Password hash | `bcryptjs` with cost **10**. | `src/lib/auth/password.ts` |
| Unknown email | `verifyPassword` still runs a bcrypt compare against a dummy hash, so a wrong email takes the same time as a wrong password. | `src/lib/auth/password.ts` |
| Session token | JWT signed with **HS256** using `SESSION_SECRET` via `jose`. Payload is empty; the user id is the `sub` claim. | `src/lib/auth/session.ts` |
| Cookie | Name **`pakka_session`**. `httpOnly`, `sameSite: "lax"`, `path: "/"`, `secure` in production. | `createSession()` |
| Expiry | **30 days** (`MAX_AGE_SECONDS = 60 * 60 * 24 * 30`) for both the JWT and the cookie. | `src/lib/auth/session.ts` |
| Reading the user | `getCurrentUser()` verifies the JWT, checks the id is a UUID, then **reads the user and shop from the database** on every request (wrapped in React `cache()`, so once per request). | `src/lib/auth/session.ts` |
| Guard | `requireUser()` calls `getCurrentUser()`; if null it redirects to `/login?reauth=1`. | `src/lib/auth/session.ts` |
| Logout | `logoutAction` deletes the cookie and redirects to `/login`. | `src/app/app/actions.ts` |
| Signup | Creates the shop (with a unique slug) and the owner user in one transaction, then signs in and redirects to `/app`. | `src/app/(auth)/actions.ts` |

Why re-read the user every time? The role and the shop always come from the database, never
from the token. If the owner removes a staff member, that person's next request finds no user,
and they are sent to login straight away, even though their cookie has not expired.

Proxy and pages work together:

| Situation | What happens |
|---|---|
| No cookie, visit `/app/...` | Proxy redirects to `/login`. |
| Cookie, visit `/login` or `/signup` | Proxy redirects to `/app`. |
| Cookie is expired, bad, or the user was removed | Page calls `requireUser()` → `/login?reauth=1`. The proxy lets `?reauth` through, so there is no loop. The login page calls `getCurrentUser()` (null) and shows the form. |
| Signed in and opens `/login` directly | The login page itself also redirects to `/app` (`src/app/(auth)/login/page.tsx`). |

---

## 6. Authorization: roles, `can()` and shop scoping

### The role matrix (`src/lib/permissions.ts`)

There are two roles (`user_role` enum in `src/db/schema.ts`): `owner` and `staff`.

| Action key | owner | staff | Where it is checked |
|---|---|---|---|
| `order.create` | yes | yes | `parseChatAction`, `lookupCustomerAction`, `createOrderAction`; capture page shows a notice if false |
| `order.update` | yes | yes | `changeStatusAction`, `markLinkSentAction`, `updateOrderDetailsAction`; order page hides status buttons if false |
| `order.delete` | yes | **no** | `deleteOrderAction`; delete button is disabled with a reason for staff |
| `team.manage` | yes | **no** | `addStaffAction`, `removeStaffAction`; team page is read-only for staff |
| `revenue.view` | yes | **no** | Dashboard "Cash collected · 30d" card, customer "Total spent" (pages only, no action) |

`can(user, action)` returns `false` when there is no user. The UI uses the same function to hide
or disable buttons, but **the server action always checks again**. Hiding a button is not
security.

### Shop scoping (multi-tenant)

Each shop's data is separate. This is done in code, in every query:

- Every read helper in `src/lib/orders.ts` and `src/app/app/orders/queries.ts` takes `shopId`
  and adds `eq(orders.shopId, shopId)` (or `customers.shopId`, `users.shopId`).
- Every write adds `eq(orders.shopId, user.shop.id)` to its `WHERE`, so a guessed order id from
  another shop matches zero rows and the user sees "This order no longer exists."
- Customers are unique per shop by phone (`customers_shop_phone_uq` on `shop_id, phone`). The
  same buyer in two shops is two different rows, so one shop never sees another shop's history.
- `shop_id` is always taken from `user.shop.id` (read from the database), never from the form.

### The public customer page

`/c/[token]` has **no login**. The token is the only key. Its actions
(`src/app/c/[token]/actions.ts`) look up the order by token and then lock the row with a `WHERE`
on id, shop id, token **and** an open status (`new` or `awaiting`). A customer can only act while
`customerCanAct(status)` is true (`src/lib/status.ts`).

---

## 7. Caching and refresh

| Mechanism | Where | What it does |
|---|---|---|
| `revalidatePath("/", "layout")` | After every successful write in the capture, orders, team and `/c/[token]` action files (the login, signup and logout actions redirect instead) | Marks every page under `/` as stale so the next visit or `router.refresh()` shows new data. Simple and safe for an app of this size. |
| `RefreshOnFocus` | `src/components/orders/refresh-on-focus.tsx` | Client component that calls `router.refresh()` when the tab gets focus or becomes visible again. At most once every **3 seconds** (`MIN_GAP_MS`). |
| Polling | `RefreshOnFocus pollMs={15_000}` in `src/components/orders/order-detail-view.tsx` | On an order page with status `new` or `awaiting`, it also refreshes every **15 seconds** while the tab is visible. This is how the seller sees the customer's tap appear without reloading. |
| Dashboard refresh | `<RefreshOnFocus />` in `src/app/app/page.tsx` | Focus/visibility refresh only (no interval). |
| React `cache()` | `getCurrentUser`, `loadOrder` on the order page, `loadCustomer` on the customer page, `loadOrder` in `/c/[token]` | One database read per request, shared by `generateMetadata` and the page. |
| CSV | `src/app/api/export/orders/route.ts` | `export const dynamic = "force-dynamic"` and `Cache-Control: no-store`. |

There is no realtime push (no WebSocket). The seller sees a customer's action on the next focus,
the next 15-second poll on an open order page, or the next navigation.

---

## 8. Rendering choices

- **Every app page is dynamic.** Each page reads cookies (through `requireUser()`) or the URL
  token, so Next renders it on each request. Nothing user-specific is cached or pre-built.
- **`cacheComponents: false`** in `next.config.ts`. We kept the classic Next.js caching model
  (no `"use cache"` directives) so the behaviour is simple and predictable on the day.
- **Server Components by default.** Pages load data on the server and pass plain props down.
  Only interactive parts are client components (forms, dialogs, theme toggle, `RefreshOnFocus`,
  the capture workspace, the landing hero animation).
- **Streaming with `Suspense`.** The dashboard (`src/app/app/page.tsx`) shows the header at once
  and streams the KPI body with `DashboardSkeleton` as the fallback.
- **Route-level states.** `loading.tsx` files under `/app`, `/app/capture`, `/app/orders`,
  `/app/orders/[id]`, `/app/customers`, `/app/customers/[id]`, `/app/team` and `/c/[token]`;
  `error.tsx` at the root, in `/app/orders` and in `/c/[token]`; `not-found.tsx` at the root,
  in `/app/orders/[id]`, `/app/customers/[id]` and `/c/[token]`.
- **Theme.** Light by default. A tiny inline script in `src/app/layout.tsx` (`themeInitScript`
  from `src/lib/theme.ts`) applies the saved theme (`localStorage` key `pakka-theme`) before the
  first paint. `/c/[token]` is always forced to light (`src/app/c/layout.tsx`), and it is marked
  `noindex` with `referrer: no-referrer` so the token does not leak.

---

## 9. Known limits (true today, from the code)

These are honest notes for the demo and for future work. They are not hidden bugs.

| Limit | Detail |
|---|---|
| CSV export is not role-gated | `GET /api/export/orders` checks that a user is signed in, but does not call `can()`. Staff can download it too. It is still scoped to the user's own shop. |
| No rate limiting | Login, signup and the public `/c/[token]` actions have no request limit. |
| No server-side session revoke | Logout deletes the cookie. A copied JWT stays valid until its 30-day expiry, unless that user is deleted (then `getCurrentUser()` returns null). |
| No realtime | Updates arrive by focus refresh and a 15-second poll, not by push. |
| Broad revalidation | `revalidatePath("/", "layout")` refreshes every page after any write. Fine at our size; a bigger app would use narrower paths or tags. |
| WhatsApp is a link, not an API | "Send on WhatsApp" opens a `wa.me` link with a ready message; the seller still presses Send in WhatsApp. |
