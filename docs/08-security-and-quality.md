# 08 · Security and quality

This page explains how Pakka protects shops, staff and customers, how we checked the code, and what
is still missing. Every point below is taken from the code. File paths are given so you can check.

---

## 1. Who can reach what

```mermaid
flowchart TD
  V["Visitor"] --> L["/ landing, /login, /signup"]
  V -- "opens /app" --> P["src/proxy.ts: cookie present?"]
  P -- "no cookie" --> L
  P -- "cookie present" --> R["requireUser: verify JWT, re-read user and shop from DB"]
  R -- "invalid or user removed" --> RL["/login?reauth=1"]
  R -- "valid" --> A["/app pages and server actions"]
  A --> C["can user action? src/lib/permissions.ts"]
  C -- "no" --> E["Friendly error, nothing written"]
  C -- "yes" --> W["DB write scoped to user.shop.id"]
  K["Customer with link"] --> T["/c/token: token lookup only"]
  T --> O["One order, 3 actions while status is new or awaiting"]
```

There are three kinds of people:

| Person | How they get in | What they can touch |
| --- | --- | --- |
| **Owner** | Email + password | Everything in their own shop |
| **Staff** | Email + password, created by the owner | Create and edit orders, move statuses. No delete, no team changes, no revenue numbers. |
| **Customer** | The secret link `/c/[token]` sent on WhatsApp | Only that one order: confirm, fix address, cancel |

The role matrix is in `src/lib/permissions.ts`:

| Action | Owner | Staff |
| --- | --- | --- |
| `order.create` | yes | yes |
| `order.update` | yes | yes |
| `order.delete` | yes | no |
| `team.manage` | yes | no |
| `revenue.view` | yes | no |
| `order.export` | yes | no |

---

## 2. Threat-by-threat

| Threat | What we do | Where in the code |
| --- | --- | --- |
| **Someone opens `/app` without logging in** | `src/proxy.ts` redirects to `/login` when there is no `pakka_session` cookie. This is only a quick check. The real check is `requireUser()` on every page and action, which verifies the JWT signature and expiry and then loads the user and shop from the database. | `src/proxy.ts`, `src/lib/auth/session.ts` (`getCurrentUser`, `requireUser`) |
| **Forged or edited session cookie** | The cookie holds an HS256 JWT signed with `SESSION_SECRET`. `jwtVerify` only accepts `HS256`. The user id (`sub`) must also look like a UUID before any query runs. | `src/lib/auth/session.ts` (`readSessionToken`, `UUID_RE`) |
| **Session cookie stolen by a script or sent cross-site** | Cookie flags: `httpOnly: true` (JavaScript cannot read it), `secure` in production (HTTPS only), `sameSite: "lax"`, `path: "/"`, `maxAge` 30 days. | `src/lib/auth/session.ts` (`createSession`) |
| **Weak session secret in production** | `secretKey()` throws if `SESSION_SECRET` is missing or shorter than 32 characters when `NODE_ENV=production`. A fixed fallback secret is used **only** in development. | `src/lib/auth/session.ts` (`secretKey`, `DEV_FALLBACK_SECRET`) |
| **Removed staff member keeps using an old cookie** | The JWT is not trusted alone: `getCurrentUser()` reads the user row again on every request. When the owner removes a staff user, the row is deleted and the next request sends them to `/login?reauth=1`. | `src/lib/auth/session.ts`, `src/app/app/team/actions.ts` (`removeStaffAction`) |
| **Password database leak** | Passwords are hashed with bcrypt (`bcryptjs`, cost `10`). Plain passwords are never stored or logged. | `src/lib/auth/password.ts` (`hashPassword`) |
| **Finding out which emails have accounts by timing the login** | When the email does not exist, `verifyPassword()` still runs a bcrypt compare against a dummy hash, so a wrong email and a wrong password take about the same time. Both return the same message: "Email or password is incorrect." | `src/lib/auth/password.ts` (`getDummyHash`, `verifyPassword`), `src/app/(auth)/actions.ts` (`loginAction`) |
| **Staff calls a forbidden action directly** (for example, posts a delete request without the button) | Every capture, order and team server action calls `can(user, action)` on the server. Hidden or disabled buttons are only for a nicer UI. Staff get "Only the shop owner can delete orders." / "Only the shop owner can manage the team." | `src/app/app/orders/actions.ts`, `src/app/app/team/actions.ts`, `src/app/app/capture/actions.ts` |
| **Staff sees revenue numbers** | Pages pass `showRevenue={can(user, "revenue.view")}` to server components, so the cash numbers are not rendered for staff. | `src/app/app/page.tsx`, `src/app/app/customers/page.tsx`, `src/app/app/customers/[id]/page.tsx` |
| **One shop reads or changes another shop's data** | Every query and update filters by `user.shop.id`, which comes from the database, never from the form or URL. Example: `where(and(eq(orders.id, orderId), eq(orders.shopId, user.shop.id)))`. The CSV export filters by `orders.shopId` too. | `src/app/app/orders/actions.ts`, `src/lib/orders.ts` (`getOrder`, `getCustomer`, `rescoreOpenOrders`), `src/app/api/export/orders/route.ts` |
| **Guessing other orders' ids in URLs** | Order and customer ids are UUIDs and are checked with `isUuid()` first. Even with a valid id, the query is scoped to the user's shop, so another shop's id gives "not found". | `src/app/app/orders/[id]/page.tsx`, `src/lib/orders.ts` |
| **Guessing a customer confirm link** | The token is `randomBytes(18).toString("base64url")`: 144 random bits, 24 characters. `getOrderByToken()` rejects anything not matching `^[A-Za-z0-9_-]{16,64}$` before querying. | `src/lib/tokens.ts` (`newConfirmToken`), `src/lib/orders.ts` (`getOrderByToken`) |
| **Public page trusts ids from the form** | Customer actions read only the `token` from the form. The order id and shop id come from the token lookup, never from the request. Every update repeats the check `orders.id + orders.shopId + orders.confirmToken = token + status in (new, awaiting)`. | `src/app/c/[token]/actions.ts` (`readToken`, `openOrderWhere`) |
| **Customer changes an order after it shipped** | Customer actions work only while status is `new` or `awaiting` (`customerCanAct`). After that the page is read-only, and the server re-checks status inside the transaction. | `src/lib/status.ts`, `src/app/c/[token]/actions.ts` |
| **Public page shows up in Google** | The `/c` layout sets `robots: { index: false, follow: false }`. | `src/app/c/layout.tsx` |
| **CSV formula injection** (a customer name like `=HYPERLINK(...)` runs in Excel) | Every CSV cell is wrapped in quotes with `"` doubled. A value starting with `=`, `+`, `-`, `@`, tab or CR gets a leading `'`. The file starts with a UTF-8 BOM so Urdu names open correctly. The response has `Cache-Control: no-store`. | `src/app/api/export/orders/route.ts` (`cell`) |
| **CSV download without login** | The route calls `getCurrentUser()` and returns `401 Please log in` when there is no user, and `403` for staff (`can(user, "order.export")`). Only known statuses are accepted (`isOrderStatus`); anything else falls back to `confirmed`. | `src/app/api/export/orders/route.ts` |
| **Bad or huge input** | All input is parsed with Zod v4 schemas on the server. Examples: email is trimmed, lowercased, max 254; password 8–128; Pakistani mobile normalised to `03XXXXXXXXX`; address 10–300; item qty 1–99, price 1–1,000,000; max 30 items; delivery fee 0–5,000; notes max 1,000; raw chat max 10,000; order total max Rs 10,000,000 (`MAX_ORDER_TOTAL`) so it fits the integer columns. Errors go back to the form as field errors. | `src/lib/validation.ts`, `src/app/app/capture/actions.ts` (`chatTextSchema`) |
| **Bad AI output** | The Claude reply is parsed as JSON and then checked with a Zod schema (`aiSchema`). Bad values are replaced or the rules parser is used. The call has a 12-second timeout. The AI never writes to the database: the seller reviews and saves the draft. | `src/lib/parse-chat.ts` (`parseChatAI`, `parseChat`) |
| **SQL injection** | All queries go through Drizzle ORM, which sends values as parameters. The raw `sql` template pieces (for example in `getDashboardStats` and `rescoreOpenOrders`) only contain column references and values that Drizzle sends as parameters, never user text glued into the SQL string. | `src/lib/orders.ts`, all `actions.ts` files |
| **Fake messages through the URL** (`?notice=Your account is hacked`) | Notices use a fixed list of codes (`order_saved`, `order_deleted`, `staff_removed`) mapped to fixed text. The `ref` must match `^PK-\d{1,9}$`. Unknown codes show nothing. | `src/lib/notices.ts` (`resolveNotice`) |
| **Cross-site scripting** | React escapes all text. The only `dangerouslySetInnerHTML` uses are two fixed theme scripts written in our code (no user data). | `src/app/layout.tsx` (`themeInitScript` from `src/lib/theme.ts`), `src/app/c/layout.tsx` (`FORCE_LIGHT`) |
| **Race conditions** (customer confirms while staff edits the address, or two staff press a status button at the same moment) | Writes run in transactions. Rows are locked with `SELECT ... FOR UPDATE` before reading and updating (`lockOpenOrder` on the public page, the details edit, and `rescoreOpenOrders`). Status changes also have a guard `eq(orders.status, oldStatus)`, so a second click gets "was just changed by someone else". | `src/app/c/[token]/actions.ts`, `src/app/app/orders/actions.ts`, `src/lib/orders.ts` |
| **Two orders get the same code** (`PK-1042`) | There is a unique index `orders_shop_code_uq` on `(shop_id, code)`. On a unique clash the save is tried again, up to 3 attempts in total (`CODE_ATTEMPTS`). | `src/db/schema.ts`, `src/app/app/capture/actions.ts` |
| **Duplicate customers** | Unique index `customers_shop_phone_uq` on `(shop_id, phone)`, and an upsert (`onConflictDoUpdate`). | `src/db/schema.ts`, `src/app/app/capture/actions.ts` |
| **Double submit** (fast double click creates two orders or two events) | `SubmitButton` uses `useFormStatus()` and sets `disabled` while the action runs. The public confirm and cancel actions are idempotent: a repeat tap on a confirmed / cancelled order just shows the same result. | `src/components/ui/submit-button.tsx`, `src/app/c/[token]/actions.ts` |
| **Owner removes themself or another owner** | `removeStaffAction` refuses when `userId === user.id` or the target role is `owner`, and the delete also filters `role = staff`. | `src/app/app/team/actions.ts` |
| **Errors leak internals** | Server errors are logged with `console.error` and the user sees a short human message (for example "Couldn't save right now. Check your connection and try again."). No stack traces or SQL are sent to the browser; the error page shows only Next's short error reference (`digest`) when there is one. | All `actions.ts` files, `src/app/error.tsx` |
| **Secrets in the repo** | Secrets live only in env vars (`.env.local` locally, Vercel settings in production). `.gitignore` ignores `.env*`. Only `NEXT_PUBLIC_APP_URL` is exposed to the browser and it is not secret. `ANTHROPIC_API_KEY` is only read in `src/lib/parse-chat.ts`, which runs on the server. | `.gitignore`, `.env.example`, `src/lib/parse-chat.ts` |
| **Fake demo data shown as real** | All seed data is fictional, created by `scripts/seed.ts`. Demo passwords (`pakka1234`) are on purpose and belong to the demo shop only. | `scripts/seed.ts` |

---

## 3. Testing

### 3.1 Unit tests (`npm test`)

`npm test` runs `tsx --test scripts/test-lib.ts` with Node's built-in test runner. It tests the pure
business rules, with no database and no network (the AI call is mocked).

**Real result when this doc was written (run on 9 Dec 2026): 33 tests in 10 suites, 33 passed, 0 failed.**

| Suite | Tests | What it checks |
| --- | --- | --- |
| `normalisePhone` | 2 | Accepts `0321-4567890`, `+92 321 4567890`, `0092 ...`, `92-...`, `3214567890`; rejects landlines and junk |
| `scoreRisk` | 7 | Repeat customer with clean history is low, new customer +10, returns +40 each capped at 80, invalid phone + vague address + high value clamp to 100, link confirmation −30 never below 0, risk bands, trust badges |
| `permissions` | 3 | Owner can do everything; staff cannot delete, manage team or see revenue; anonymous can do nothing |
| `status machine` | 1 | Happy path allowed, skipping back blocked |
| `format` | 2 | PKR formatting and `wa.me` links |
| `validation` | 4 | Phone normalised and numbers coerced in the order form; bad orders return field paths; order total cap; signup lowercases email and needs 8+ char password |
| `resolveNotice` | 1 | Known codes map to fixed text; crafted text is ignored |
| `parseChatRules` | 10 | Roman Urdu example, list-style chats, city from area names, thousands separators, names without a cue, self-introductions, unit prices (`each`, `per piece`, `@`, `k`, `/-`), "bhej do" not read as a quantity, prices not glued to the next phone number, empty result for unrelated text |
| `parseChat AI path (fetch mocked)` | 2 | Uses validated AI JSON and fills gaps from rules; falls back to rules on HTTP error, bad JSON or network failure |
| `db module` | 1 | Importing `src/db` without a database URL is safe and only fails on first use |

### 3.2 Type check and lint

| Command | Result when this doc was written |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | Passed (exit code 0), no errors |
| `npm run lint` (`eslint`) | Passed (exit code 0), no warnings or errors printed |

TypeScript runs in strict mode (`tsconfig.json`).

### 3.3 Seed self-check

`npm run db:seed -- --dry-run` builds the demo data without writing it and prints a summary: orders
per status, high-risk orders, orders awaiting over 24 hours, Rs saved, RTO rate and how many seeded
chats the rules parser reads correctly ("Parser matched x/y seeded chats"). This is a quick way to
see the parser and risk rules working on realistic data.

### 3.4 Manual end-to-end checks

There is no automated browser test suite. End-to-end checking was done by hand, following the demo
path in `docs/DEMO.md` on the live site with the two demo accounts. Repeat this checklist after every
deploy:

1. Log in as owner → dashboard shows numbers, pipeline, "needs action" list.
2. **Paste a chat** → pick a sample → **Read chat** → fields and risk preview fill in → **Save order**.
3. On the order page → **Send on WhatsApp** → timeline shows `link_sent`, status stays *Awaiting* (new orders are
   saved as `awaiting`; an older `new` order would move to *Awaiting* here).
4. Open the customer link in a private window → **Haan, order pakka hai** → status becomes *Confirmed*,
   and the risk score is re-checked with the −30 "confirmed via link" credit.
5. Try **Address theek karein** and **Cancel order** on another awaiting order.
6. **Courier CSV** downloads confirmed orders and opens in Excel with Urdu names readable.
7. Log in as staff (second window) → **Delete order** is disabled, Team cannot add or remove anyone,
   revenue numbers are hidden.
8. Light/dark toggle works and is remembered; check at mobile width (390 px).

There is no saved log of these runs in the repo, so we cannot point to proof here. Treat the list
as the checklist to repeat.

---

## 4. Known gaps (honest list)

| Gap | Risk | Planned fix |
| --- | --- | --- |
| **No rate limiting on login, signup or the public token actions** | Password guessing on one account is only slowed by bcrypt cost 10 | Add a per-IP and per-email limit (for example a small table or Upstash Redis) and a short lockout |
| **No automated end-to-end tests** | A UI or flow can break without a failing test | Add Playwright tests for the demo path (login, capture, confirm link, CSV, staff limits) |
| **No database integration tests** | Shop scoping, locks and status guards are checked by reading code and by hand, not by tests | Run action tests against a throwaway Neon branch |
| **Sessions cannot be revoked one by one** | The JWT is valid for 30 days. Logout deletes the cookie on that browser only; a copied cookie still works until expiry (unless the user is deleted) | Store a session id or a `tokenVersion` on the user and check it in `getCurrentUser()` |
| **No password reset or email verification** | A user who forgets the password needs the owner (for staff) or a developer | Add a reset-by-email flow |
| **Staff can open `/app/team` by URL** | They see the member list (names, roles) in read-only mode, though the tab is hidden for them. They cannot add or remove anyone | Redirect staff away from the page if the list should be private |
| **No security headers set** | `next.config.ts` sets no Content-Security-Policy, HSTS or frame headers beyond Vercel/Next defaults | Add `headers()` in `next.config.ts` with a CSP that allows the two inline theme scripts by hash |
| **Customer link never expires** | Anyone with the link can see that order's name, phone and address forever, but can only act while it is new/awaiting | Add an expiry, or hide details after delivery |
| **No audit of `npm audit` in this doc** | Dependency advisories were not reviewed while writing this page | Run `npm audit` before each release and fix high/critical items |
| **One migration file only, no `lock_timeout`** | Future migrations could hang on a busy table | Set `lock_timeout` in migration SQL when adding big changes |
| **`.gitignore` matches `.env.example`** | The line `.env*` also ignores the example file, so a fresh clone may not get it | Add `!.env.example` to `.gitignore` |
