# 04 · Database

Pakka stores everything in one **Postgres** database (Neon in production). The tables are defined once in TypeScript with **Drizzle ORM** in `src/db/schema.ts`, and the SQL that creates them is in `drizzle/0000_init.sql`.

> Where this file and `docs/SPEC.md` (the original plan) differ, the code is the truth and this file follows the code.

---

## 1. The big picture

- **One database, many shops.** Every row belongs to a shop, directly (`shop_id`) or through its order. The read helpers in `src/lib/orders.ts` take a `shopId` and filter by it, so one shop never sees another shop's data. The one exception is `getOrderByToken()` for the public customer page: there the secret token is the key.
- **5 tables:** `shops`, `users`, `customers`, `orders`, `order_events`.
- **3 enums:** `user_role`, `order_status`, `order_source`.
- **Money is stored as whole rupees** in `integer` columns (no paisa, no floats).
- **Phone numbers are stored in one format**, `03XXXXXXXXX`, so the same customer is always found again (see [section 5](#5-how-phone-numbers-are-normalised)).

```mermaid
erDiagram
    shops ||--o{ users : "has team"
    shops ||--o{ customers : "has"
    shops ||--o{ orders : "owns"
    customers ||--o{ orders : "places"
    users |o--o{ orders : "created by"
    orders ||--o{ order_events : "timeline"

    shops {
        uuid id PK
        text name
        text slug UK
        text whatsapp "nullable"
        text city
        timestamptz created_at
    }
    users {
        uuid id PK
        uuid shop_id FK
        text name
        text email UK
        text password_hash
        user_role role "owner or staff"
        timestamptz created_at
    }
    customers {
        uuid id PK
        uuid shop_id FK
        text name
        text phone "unique per shop"
        text city
        text address
        timestamptz created_at
    }
    orders {
        uuid id PK
        uuid shop_id FK
        uuid customer_id FK
        text code "unique per shop"
        order_status status
        jsonb items
        int subtotal
        int delivery_fee
        int total
        text city
        text address
        text notes "nullable"
        text raw_chat "nullable"
        order_source source
        int risk_score "0 to 100"
        jsonb risk_reasons
        text confirm_token UK
        timestamptz confirmed_at "nullable"
        uuid created_by_id FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    order_events {
        uuid id PK
        uuid order_id FK
        text type
        text message
        text actor
        timestamptz created_at
    }
```

---

## 2. Enums

| Enum (Postgres name) | Values | Used by |
| --- | --- | --- |
| `user_role` | `owner`, `staff` | `users.role` |
| `order_status` | `new`, `awaiting`, `confirmed`, `shipped`, `delivered`, `returned`, `cancelled` | `orders.status` |
| `order_source` | `chat`, `manual` | `orders.source` |

The allowed status moves are **not** enforced by the database. They live in `NEXT_STATUSES` in `src/lib/status.ts`:

```mermaid
stateDiagram-v2
    [*] --> new
    [*] --> awaiting : saved from Capture
    new --> awaiting : link sent
    new --> confirmed
    new --> cancelled
    awaiting --> confirmed
    awaiting --> cancelled
    confirmed --> shipped
    confirmed --> cancelled
    shipped --> delivered
    shipped --> returned
    delivered --> [*]
    returned --> [*]
    cancelled --> [*]
```

Note: `createOrderAction` in `src/app/app/capture/actions.ts` saves new orders straight as `awaiting`. The `new` status is still valid in the enum (and the seed uses it for "today" orders), and `markLinkSentAction` moves `new` to `awaiting`.

---

## 3. Tables, column by column

All `id` columns are `uuid` with default `gen_random_uuid()`. All `created_at` columns are `timestamp with time zone`, `NOT NULL`, default `now()`.

### 3.1 `shops`

One row per business. Created on sign-up (`src/app/(auth)/actions.ts`) together with its owner, inside one transaction.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key |
| `name` | `text` | no | | Shop name, 2 to 80 chars (`signupSchema`) |
| `slug` | `text` | no | | **Unique** (`shops_slug_unique`). Made by `uniqueSlug()`: slugified name, then `-2`, `-3`... if taken |
| `whatsapp` | `text` | yes | | Shop's WhatsApp number. When set, the public confirm page shows a "message the shop" link. Sign-up leaves it empty and there is no settings screen to fill it yet; only the seed script sets it |
| `city` | `text` | no | | Shop's home city |
| `created_at` | `timestamptz` | no | `now()` | |

### 3.2 `users`

Logins. Each user belongs to exactly one shop.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key |
| `shop_id` | `uuid` | no | | FK to `shops.id`, **ON DELETE CASCADE** |
| `name` | `text` | no | | |
| `email` | `text` | no | | **Unique across all shops** (`users_email_unique`). Trimmed and lowercased by `emailSchema` before saving |
| `password_hash` | `text` | no | | bcrypt hash (bcryptjs). The plain password is never stored |
| `role` | `user_role` | no | `'staff'` | Sign-up creates an `owner`; the Team page creates `staff` |
| `created_at` | `timestamptz` | no | `now()` | |

Index: `users_shop_idx` on `(shop_id)`.

What each role may do is in `src/lib/permissions.ts`: both roles can create and update orders; only `owner` can delete orders, manage the team and view revenue.

### 3.3 `customers`

The shop's buyers. A customer is identified by **shop + phone**.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key |
| `shop_id` | `uuid` | no | | FK to `shops.id`, **ON DELETE CASCADE** |
| `name` | `text` | no | | |
| `phone` | `text` | no | | Always normalised `03XXXXXXXXX` |
| `city` | `text` | no | | Last known city |
| `address` | `text` | no | | Last known address |
| `created_at` | `timestamptz` | no | `now()` | |

Unique index: `customers_shop_phone_uq` on `(shop_id, phone)`. The same phone can be a customer in two different shops, but only once per shop.

When an order is saved, `createOrderAction` does an **upsert**: `INSERT ... ON CONFLICT (shop_id, phone) DO UPDATE SET name, city, address`. So a returning customer is reused and their saved name and address are refreshed to the latest order. When a customer fixes their address on the public link, `updateAddressAction` (`src/app/c/[token]/actions.ts`) also updates the `customers` row.

There is no "delete customer" action in the app.

### 3.4 `orders`

The heart of the app.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key |
| `shop_id` | `uuid` | no | | FK to `shops.id`, **ON DELETE CASCADE** |
| `customer_id` | `uuid` | no | | FK to `customers.id`, **ON DELETE NO ACTION** (a customer with orders cannot be deleted) |
| `code` | `text` | no | | Human code like `PK-1042`. Unique per shop (see indexes) |
| `status` | `order_status` | no | `'new'` | |
| `items` | `jsonb` | no | | Array of `{ name: string, qty: number, price: number }` (TS type `OrderItem`) |
| `subtotal` | `integer` | no | | Sum of `qty × price`, in PKR |
| `delivery_fee` | `integer` | no | `0` | PKR. Form allows 0 to 5,000 |
| `total` | `integer` | no | | `subtotal + delivery_fee`. Form caps it at `MAX_ORDER_TOTAL` = Rs 10,000,000 |
| `city` | `text` | no | | Delivery city for **this** order |
| `address` | `text` | no | | Delivery address for **this** order (10 to 300 chars in the form) |
| `notes` | `text` | yes | | Size, colour, timing, etc. Max 1,000 chars |
| `raw_chat` | `text` | yes | | The pasted chat, kept for reference. Max 10,000 chars |
| `source` | `order_source` | no | `'manual'` | `chat` when `raw_chat` was sent with the form |
| `risk_score` | `integer` | no | `0` | 0 to 100, from `scoreRisk()` |
| `risk_reasons` | `jsonb` | no | `'[]'::jsonb` | Array of strings, one line per rule that fired |
| `confirm_token` | `text` | no | | **Unique** (`orders_confirm_token_unique`). Secret part of the public link `/c/[token]` |
| `confirmed_at` | `timestamptz` | yes | | Set when the customer or staff confirms |
| `created_by_id` | `uuid` | yes | | FK to `users.id`, **ON DELETE SET NULL** (removing a staff login keeps their orders) |
| `created_at` | `timestamptz` | no | `now()` | |
| `updated_at` | `timestamptz` | no | `now()` | Drizzle's `$onUpdate(() => new Date())` sets it on every Drizzle update. There is no database trigger |

Why `city` and `address` are copied onto the order: the courier needs the address **at the time of that order**. If the customer moves later, old orders stay correct.

`confirm_token` is made by `newConfirmToken()` in `src/lib/tokens.ts`: 18 random bytes from Node's `crypto.randomBytes`, encoded as base64url (24 characters). `getOrderByToken()` only accepts tokens matching `^[A-Za-z0-9_-]{16,64}$` before it even queries.

**Check constraints**

| Name | Rule |
| --- | --- |
| `orders_risk_score_range` | `risk_score BETWEEN 0 AND 100` |
| `orders_amounts_non_negative` | `subtotal >= 0 AND delivery_fee >= 0 AND total >= 0` |

**Indexes**

| Name | Columns | Kind | Used for |
| --- | --- | --- | --- |
| `orders_shop_code_uq` | `(shop_id, code)` | unique | Stops two orders getting the same `PK-` code in one shop |
| `orders_shop_status_idx` | `(shop_id, status)` | btree | Status filters, pipeline counts, CSV export |
| `orders_shop_created_idx` | `(shop_id, created_at)` | btree | Newest-first lists, weekly / 14-day dashboard counts |
| `orders_customer_idx` | `(customer_id)` | btree | Customer history and the customer-count subqueries |

### 3.5 `order_events`

The timeline shown on each order page and the "recent activity" list on the dashboard.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | no | `gen_random_uuid()` | Primary key |
| `order_id` | `uuid` | no | | FK to `orders.id`, **ON DELETE CASCADE** (deleting an order deletes its timeline) |
| `type` | `text` | no | | One of the event types below |
| `message` | `text` | no | | Human sentence shown in the timeline |
| `actor` | `text` | no | | The staff member's name, or the word `customer` |
| `created_at` | `timestamptz` | no | `now()` | |

Index: `order_events_order_created_idx` on `(order_id, created_at)`.

**Event types.** `type` is a plain `text` column. The list of allowed values is the TypeScript type `OrderEventType` in `src/db/schema.ts`, so the **database does not enforce it**; the app code does.

| `type` | Written by | Actor | Example message |
| --- | --- | --- | --- |
| `created` | `createOrderAction` (`src/app/app/capture/actions.ts`) | staff name | `Captured from chat by Zara Ahmed · PK-1078, Rs 3,650` |
| `link_sent` | `markLinkSentAction` (`src/app/app/orders/actions.ts`) | staff name | `Confirmation link sent on WhatsApp by ...` |
| `status` | `changeStatusAction` (`src/app/app/orders/actions.ts`) | staff name | `Marked shipped by ...` |
| `customer_confirmed` | `confirmOrderAction` (`src/app/c/[token]/actions.ts`) | `customer` | `Customer confirmed PK-1078 from the pakka link` |
| `customer_cancelled` | `cancelOrderAction` (`src/app/c/[token]/actions.ts`) | `customer` | `Customer cancelled PK-1078 from the pakka link` |
| `address_updated` | `updateOrderDetailsAction` (staff) and `updateAddressAction` (customer) | staff name or `customer` | `Address updated by ...`, `Notes updated by ...`, `Customer corrected the delivery address to "..."` |

Two things depend on these events, not only on the order row:

1. **The "confirmed via link" risk credit.** `rescoreOpenOrders` and `updateOrderDetailsAction` check whether a `customer_confirmed` event exists before re-scoring, so the −30 credit is not lost. (See `docs/05-ai-parser-and-risk-engine.md`.)
2. **The dashboard's "settled date"** for delivered and returned orders (section 7.2).

---

## 4. Foreign keys and delete behaviour

| From | To | ON DELETE | What it means |
| --- | --- | --- | --- |
| `users.shop_id` | `shops.id` | CASCADE | Delete a shop, its logins go too |
| `customers.shop_id` | `shops.id` | CASCADE | Delete a shop, its customers go too |
| `orders.shop_id` | `shops.id` | CASCADE | Delete a shop, its orders go too |
| `orders.customer_id` | `customers.id` | NO ACTION | Postgres refuses to delete a customer who still has orders |
| `orders.created_by_id` | `users.id` | SET NULL | Removing a staff login keeps the order; "created by" becomes empty |
| `order_events.order_id` | `orders.id` | CASCADE | Delete an order, its timeline goes too |

All foreign keys use `ON UPDATE NO ACTION` (ids never change).

In practice:

- **Delete an order** (owner only, `deleteOrderAction`): the order and its events are removed. The customer stays, so their history is kept for other orders.
- **Remove a staff member** (`removeStaffAction` in `src/app/app/team/actions.ts`): only `staff` rows can be deleted, never the owner or yourself. Their orders stay, with `created_by_id = NULL`.
- **Delete a whole shop:** there is no button for this in the app. The seed script uses it to reset the demo shop (section 8).

---

## 5. How phone numbers are normalised

All phone handling goes through `src/lib/phone.ts`. The rule: **store only `03XXXXXXXXX` (11 digits)**.

`normalisePhone(input)`:

1. Remove everything that is not a digit or `+` (spaces, dashes, dots, brackets).
2. Drop a leading `+`, then any other `+`.
3. Strip the country part:
   - starts with `0092` → remove those 4 digits;
   - else starts with `92` **and** is 12 digits long → remove `92`;
   - else starts with `0` **and** is 11 digits long → remove `0`.
4. What is left must be `3` followed by 9 digits (`/^3\d{9}$/`). If yes, return `0` + that. If not, return `null`.

So only **Pakistani mobile numbers** pass. Landlines are rejected.

Real output (run with `npx tsx`):

| Typed by customer | Stored as |
| --- | --- |
| `0321-4567890` | `03214567890` |
| `0321 4567890` | `03214567890` |
| `3214567890` | `03214567890` |
| `+92 321 4567890` | `03214567890` |
| `0092-321-4567890` | `03214567890` |
| `923214567890` | `03214567890` |
| `(0321) 456.7890` | `03214567890` |
| `0421-1234567` (Lahore landline) | `null` (rejected) |
| `0321-456789` (one digit short) | `null` (rejected) |

Helpers in the same file:

- `toInternational("0321-4567890")` → `923214567890` (the format `wa.me` links need).
- `formatPhone("03214567890")` → `0321-4567890` (for display and the courier CSV).
- `isValidPhone()` → `true` / `false`.

Where it is used: `phoneSchema` in `src/lib/validation.ts` normalises the phone before any order is saved, so the `customers_shop_phone_uq` index always compares like with like. The chat parser and the risk scorer use the same function.

---

## 6. Connecting to the database

`src/db/index.ts`:

- The URL is read as `DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL` (`getDatabaseUrl()`), because Vercel's Neon integration can name the variable differently.
- The app uses the **`postgres` (postgres-js) driver over TCP** with `prepare: false` (needed for Neon's connection pooler), `max` 5 connections in production and 3 in development, `idle_timeout: 20`, `connect_timeout: 15`.
- `db` is a **lazy proxy**: importing the module does not connect and does not read env. The connection is made on the first query. One client is kept on `globalThis.__pakkaDb`, so hot reloads and warm Vercel functions reuse it.
- If no URL is set, the first query throws `Database is not configured: set DATABASE_URL ...`.

The scripts (`migrate`, `seed`) use a different driver; see below.

---

## 7. Notable queries

All of these are in `src/lib/orders.ts` unless noted.

### 7.1 Customer counts: correlated subqueries

`listCustomers()` and `getCustomer()` need, for each customer, how many orders they placed, returned and received. They use **correlated subqueries** (a small `SELECT` that runs per customer row) instead of a `GROUP BY` join:

```sql
-- orderCountSql
(select count(*) from "orders"
 where "orders"."customer_id" = "customers"."id" and "orders"."status" <> 'cancelled')
```

| Field | Rule |
| --- | --- |
| `orderCount` | orders not `cancelled` |
| `returnedCount` | orders `returned` |
| `deliveredCount` | orders `delivered` |
| `totalSpent` | sum of `total` for `delivered` orders only |
| `lastOrderAt` | latest `created_at` of non-cancelled orders |

The list is sorted by `lastOrderAt desc nulls last`, then name. `orders_customer_idx` makes each subquery a quick index lookup. The subqueries do not filter by `shop_id`, but they do not need to: a customer row belongs to exactly one shop, and the outer query already filters customers by `shop_id`.

These counts feed `customerTrust()` (the trusted / new / watch / risky badge).

### 7.2 Dashboard numbers (`getDashboardStats`)

One query with Postgres `count(*) FILTER (WHERE ...)` computes all the KPI numbers in a single pass over the shop's orders. Time windows are counted back from "now": 7 days, 14 days, 30 days.

| KPI | Rule |
| --- | --- |
| Orders this week | created in the last 7 days, not `cancelled` |
| Orders last week | created 7 to 14 days ago, not `cancelled` |
| Confirmed % | this week's orders in `confirmed / shipped / delivered / returned`, divided by orders this week, rounded |
| RTO rate | `returned ÷ (delivered + returned)` for orders **settled** in the last 30 days, to 1 decimal. `null` if nothing settled |
| Cash collected | sum of `total` for orders delivered (settled) in the last 30 days |
| Blocked risky orders | all-time count of `cancelled` orders with `risk_score >= 60` |
| Rs saved | blocked risky orders × `RTO_COST_PKR` (Rs 350, from `src/lib/risk.ts`) |

**The settlement-date logic.** An order's `created_at` is not when it was delivered or returned. The dashboard wants "delivered in the last 30 days", so it uses:

```sql
coalesce(
  (select max(order_events.created_at) from order_events
   where order_events.order_id = orders.id and order_events.type = 'status'),
  orders.updated_at
)
```

Delivered and returned are final states, so the **latest `status` event** is the moment the order settled. If an order has no status event (for example an old or hand-made row), it falls back to `updated_at`.

Other dashboard reads, run in parallel with `Promise.all`:

- **Pipeline:** `count(*) ... GROUP BY status`, then missing statuses filled with 0.
- **Needs action:** orders that are (`new` or `awaiting` **and** created more than 24 hours ago) **or** (`new`, `awaiting` or `confirmed` **and** `risk_score >= 60`). Sorted by risk (highest first), then oldest first, max 8. Each row is labelled `high_risk` if score ≥ 60, else `unconfirmed`.
- **Recent activity:** the 10 newest `order_events` joined to their order.
- **Orders per day** (`getDailyOrderCounts` in `src/lib/dashboard-extra.ts`): groups by `to_char(created_at at time zone 'Asia/Karachi', 'YYYY-MM-DD')`, so days follow **Pakistan time**, not UTC. Last 14 days, cancelled excluded, empty days filled with 0.

### 7.3 Order codes (`nextOrderCode`)

```sql
coalesce(max((substring(code from '^PK-([0-9]+)$'))::int), 1000)
```

The next code is that number + 1, so the first order is `PK-1001`. Two people saving at the same moment could get the same number; the unique index `orders_shop_code_uq` rejects the second one, and `createOrderAction` tries again, up to 3 attempts in total (`CODE_ATTEMPTS = 3`). `isUniqueViolation()` in `src/lib/db-errors.ts` spots Postgres error `23505` even when Drizzle wraps it.

### 7.4 Phone history for risk (`getPhoneHistory`)

Finds the customer by `(shop_id, normalised phone)`, then counts their orders with `FILTER`:

- `previousOrders`: not `cancelled` (open orders count too);
- `returned`: `returned`;
- `delivered`: `delivered`.

It can exclude the current order (`excludeOrderId`) so an order is not counted in its own history. This feeds `assessRisk()`.

### 7.5 Re-scoring with row locks (`rescoreOpenOrders`)

When an order becomes `delivered` or `returned`, the customer's other open orders (`new`, `awaiting`, `confirmed`) are re-scored inside the same transaction. The select uses `FOR UPDATE OF orders` to lock those rows, and an `EXISTS` subquery on `order_events` to see if each one was confirmed via link. Every update also checks the status has not changed (`eq(orders.status, o.status)`).

Most writes use the same "guard on old status" idea: `changeStatusAction` updates `WHERE status = <old status>`, so two staff tapping at once cannot skip a step.

### 7.6 Search

`listOrders()` and `listCustomers()` search with `ILIKE`. User text is escaped by `escapeLike()` (`\`, `%`, `_`) so it cannot act as a wildcard. For phone search, non-digits are removed (at least 3 digits are needed). In `listOrders()` a leading `92` also becomes `0`, so typing `+92 321...` finds `0321...`; `listCustomers()` does not do this `92` step. Search text is cut to 80 characters. List limits: orders 100 by default, max 200; customers 200 by default, max 500.

### 7.7 Courier CSV (`src/app/api/export/orders/route.ts`)

Joins `orders` and `customers` for the logged-in user's shop, default status `confirmed` only (other statuses via `?status=confirmed,shipped`), oldest first. Each cell is quoted, and cells starting with `=`, `+`, `-`, `@`, tab or carriage return get a leading `'` so Excel does not run them as formulas.

---

## 8. Migrations

### 8.1 Making a migration: drizzle-kit

`drizzle.config.ts` points drizzle-kit at `./src/db/schema.ts` and writes SQL to `./drizzle` (`dialect: "postgresql"`, `strict: true`, `verbose: true`). It loads `.env.local` and then `.env` with `dotenv`.

```bash
npm run db:generate   # drizzle-kit generate -> new SQL file in drizzle/
```

There is one migration so far: `drizzle/0000_init.sql` (listed in `drizzle/meta/_journal.json`, with the full schema snapshot in `drizzle/meta/0000_snapshot.json`). It creates the 3 enums, the 5 tables, the 6 foreign keys and the 7 indexes described above.

### 8.2 Applying it: `scripts/migrate.ts` over HTTPS

```bash
npm run db:migrate    # tsx scripts/migrate.ts
```

The script:

1. Loads `.env.local`, then `.env`, and reads `DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL`.
2. Connects with `neon()` from `@neondatabase/serverless` and `drizzle-orm/neon-http`.
3. Runs `select current_database(), now()` as a ping and prints the database name.
4. Runs Drizzle's `migrate()` with the `drizzle` folder and prints how long it took.
5. On failure, prints the error message (and its cause) and exits with code 1.

**Why HTTPS and not a normal Postgres connection?** A normal connection uses TCP port **5432**. University and venue Wi-Fi often block that port. The Neon serverless driver sends SQL over **HTTPS (port 443)**, which is almost never blocked. So the team can migrate and seed the live database from any network. The running app on Vercel keeps using the TCP driver (section 6), which works fine from Vercel's servers.

Drizzle's migrator remembers which files it already applied (in its own bookkeeping table), so running `db:migrate` again does nothing if there is nothing new.

Honest gap: the script does not set a `lock_timeout`, so a migration that waits on a lock would wait until the connection gives up.

Rule we follow (from `.claude/rules/deployment.md` in the team toolkit): **migrate the live database first, then push code that needs the new schema.** Code-first pushes cause 500 errors on every page.

---

## 9. Seed data: `scripts/seed.ts`

```bash
npm run db:seed                # writes to the database in DATABASE_URL
npm run db:seed -- --dry-run   # builds everything and prints a summary; writes nothing
```

### 9.1 What it creates

All of it is **fictional sample data**.

| What | Details |
| --- | --- |
| 1 shop | **Zara's Closet**, slug `zaras-closet`, Lahore, WhatsApp `03214455667`, created 45 days ago |
| 2 users | Owner **Zara Ahmed** (`owner@pakka.demo`) and staff **Bilal Khan** (`staff@pakka.demo`), demo password `pakka1234`, bcrypt cost 10 |
| 26 customers | Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, with real-looking addresses |
| 77 orders | codes `PK-1001` to `PK-1077`, spread over the last ~26 days |
| 304 events | a believable timeline for each order |
| 13 products | lawn suits, chiffon, khaddar, kurti, shawls, jewellery, bags (Rs 650 to Rs 6,800) |

Output of `npx tsx scripts/seed.ts --dry-run` (run on 9 Dec 2026):

```text
Orders: 77 { delivered: 32, cancelled: 12, returned: 7, shipped: 8, confirmed: 6, awaiting: 8, new: 4 }
Events: 304
High risk: PK-1028(cancelled,70), PK-1044(cancelled,90), PK-1045(returned,90), PK-1047(cancelled,90),
           PK-1049(cancelled,60), PK-1052(cancelled,90), PK-1054(cancelled,90), PK-1062(awaiting,80),
           PK-1065(cancelled,60), PK-1070(awaiting,70), PK-1071(new,90)
Awaiting > 24h: 5
Blocked risky (cancelled, risk >= 60): 7 -> Rs saved 2450
RTO rate: 7/39 = 17.9%
Chat-sourced: 53
Parser matched 53/53 seeded chats.
```

(The "High risk" line is wrapped here for reading.)

How the story is built so the demo always has something to show:

- **Time buckets.** Orders are placed in 4 age buckets: 26 to 8 days ago (mostly delivered, some returned and cancelled), 8 to 3 days (in transit), 3 to 1 days (several still `awaiting` for more than 24 hours) and today (`new` / `awaiting`).
- **Repeat refusers.** Four customers are planned as bad buyers: Komal (2 returns), Uzma (3 returns), and Shazia and Rubina (1 return each, plus vague landmark-only addresses like `Qasim Bela wala area`).
- **Blocked orders.** After a refuser's returns, the script places some of their later orders into `cancelled` slots. Their risk at that point is ≥ 60, so they count as "blocked" and fill the **Rs saved** KPI.
- **Open risky orders.** Uzma, Komal and Shazia also get fresh `awaiting` / `new` orders, so the **Needs action** list is never empty.
- **Loyal regulars.** The rest are spread over the other customers, 55% of them going to 10 "loyal" ones, so some customers show as **trusted**.
- **Risk is real.** Each order's score is computed with the real `scoreRisk()`, using that customer's history **up to that moment** (cancelled orders not counted, same as the app).
- **Chats are real text.** 5 Roman-Urdu chat templates produce the `raw_chat` for chat-sourced orders, with phones typed in 4 styles (`0321-...`, `0321 ...`, `+92 321 ...`, plain).
- **Timelines.** Events follow the order's life: `created` → `link_sent` → `customer_confirmed` (about 72% of confirmed orders from non-refusers) or a staff "Marked Confirmed after phone call" → `Shipped via TCS / Leopards / M&P / Trax / PostEx` → delivered or returned (with a reason) or cancelled. Some customers add an `address_updated` event.
- **Delivery fee:** Rs 200 in Lahore, Rs 250 elsewhere.

### 9.2 Seeded random numbers (PRNG)

The script does not use `Math.random()`. It uses **mulberry32**, a tiny pseudo-random generator, with the fixed seed `20261206` (the competition date). Helpers `between`, `int`, `pick`, `chance` and `shuffle` all draw from it.

Result: **every run builds the same orders, customers, statuses, items, chats and risk scores.** The demo looks the same every time. What does change:

- **Dates** are relative to `Date.now()` ("3 days ago"), so the data always looks fresh. Event times are clamped to no later than 5 minutes ago.
- **Confirm tokens** come from `crypto.randomBytes`, so the `/c/...` links are new each run.

Careful: because all random draws share one sequence, adding or removing one `rand()` call anywhere changes everything after it.

### 9.3 Idempotent: safe to run again

Running the seed twice gives the same result, not double data:

1. `DELETE FROM shops WHERE slug = 'zaras-closet'`. The CASCADE foreign keys remove its users, customers, orders and (through orders) their events.
2. `DELETE FROM users WHERE email IN ('owner@pakka.demo', 'staff@pakka.demo')`, in case those emails were attached to another shop (emails are unique across all shops).
3. Insert shop → users → customers → orders (in chunks of 30) → events (in chunks of 100).

Only the demo shop is touched. Other shops that signed up on the live site are not affected.

The seed uses the Neon **HTTPS** driver like the migrate script, for the same port-5432 reason. The neon-http driver sends each statement on its own, so the seed is **not wrapped in one transaction**. If it fails halfway, run it again: step 1 cleans up the half-made shop.

### 9.4 Built-in parser check

`--dry-run` also runs `parseChatRules()` on every seeded chat and compares name, phone, city, item count and the first part of the address with the known truth. Current result: **53 of 53 matched**. This is a useful regression test, but it is **not** a real-world accuracy number, because the chats come from 5 templates the team wrote. See `docs/05-ai-parser-and-risk-engine.md` for honest accuracy notes.

---

## 10. Limitations and possible improvements

These are **not built**. They are ideas for later.

| Today | Possible improvement |
| --- | --- |
| `order_events.type` is free `text`; only TypeScript checks it | Make it a Postgres enum or add a `CHECK` constraint |
| Status moves are checked only in app code (`NEXT_STATUSES`) | Add a trigger or check so the database also refuses invalid jumps |
| `updated_at` is set by Drizzle, not the database | Add a `BEFORE UPDATE` trigger so raw SQL edits also update it |
| Customer counts use correlated subqueries per row | Fine for hundreds of customers; for thousands, keep counters on `customers` or use a materialised view |
| Dashboard windows are rolling "last 7 / 30 days from now"; only the per-day chart uses Pakistan calendar days | Offer calendar weeks and months in Pakistan time |
| Rs saved uses a fixed Rs 350 per blocked parcel | Let each shop set its own courier cost, or read real courier charges |
| `migrate.ts` has no `lock_timeout` | Set `SET lock_timeout = '5s'` before migrating |
| No soft delete; deleting an order removes its timeline | Add `deleted_at` and keep an audit trail |
| No row-level security; shop isolation is enforced by every query filtering on `shop_id` | Add Postgres RLS policies as a second safety net |
| One shop per user | A `memberships` table so one person can work for several shops |
