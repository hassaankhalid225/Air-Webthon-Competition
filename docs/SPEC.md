# Pakka — product + build spec (single source of truth for all agents)

## Founder answers
- **Customer:** Pakistani social-commerce sellers (Instagram / Facebook / WhatsApp home businesses —
  clothes, cosmetics, bakery, handmade) doing 10–200 Cash-on-Delivery orders a week.
- **Pain:** orders arrive as messy WhatsApp/DM chats (Roman Urdu + English); sellers copy them by
  hand into notebooks/Excel, miss orders, and 20–30% of COD parcels are refused/fake ("RTO"), each
  costing ~Rs 250–400 courier fee + stock stuck for a week.
- **Why pay:** one avoided fake order per week (~Rs 350) already pays the Rs 999/month plan.
- **Better than now:** paste a chat → structured order in seconds; every order gets a customer
  confirmation link (pakka karo) before it ships; a risk score blocks repeat refusers.

## Roles
- `owner` — creates the shop at sign-up; everything, incl. team + delete orders + revenue numbers.
- `staff` — capture/edit orders, move statuses. Cannot delete orders or manage team.
- Customer (no login) — opens `/c/[token]` public page to confirm / cancel / fix address.

## Data model (Drizzle, Postgres) — `src/db/schema.ts`
- `shops`: id uuid pk, name text, slug text unique, whatsapp text, city text, createdAt.
- `users`: id uuid pk, shopId fk→shops, name, email unique (lowercased), passwordHash, role enum
  ('owner','staff'), createdAt.
- `customers`: id uuid pk, shopId fk, name, phone (normalised `03XXXXXXXXX`), city, address,
  createdAt; unique(shopId, phone).
- `orders`: id uuid pk, shopId fk, customerId fk, code text (e.g. `PK-1042`, unique per shop),
  status enum ('new','awaiting','confirmed','shipped','delivered','returned','cancelled'),
  items jsonb `{name, qty, price}[]`, subtotal int, deliveryFee int, total int (PKR, integers),
  city, address, notes text null, rawChat text null, source enum ('chat','manual'),
  riskScore int 0–100, riskReasons jsonb string[], confirmToken text unique,
  confirmedAt ts null, createdById fk→users, createdAt, updatedAt.
- `order_events`: id uuid pk, orderId fk (cascade), type text ('created','status','customer_confirmed',
  'customer_cancelled','address_updated','link_sent'), message text, actor text ('staff name' or
  'customer'), createdAt. Timeline on the order page.

## File map (who owns what)
- `src/db/schema.ts`, `src/db/index.ts` (postgres-js, `prepare:false`, url =
  `DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL`), `drizzle.config.ts`, `drizzle/` migrations,
  `scripts/seed.ts` (tsx, `async function main()`).
- `src/lib/auth/session.ts` (jose HS256 cookie `pakka_session` `{sub}`; `getCurrentUser()` re-reads
  user+shop from DB; `requireUser()` redirects to `/login`), `src/lib/auth/password.ts` (bcryptjs).
- `src/lib/permissions.ts` — `can(user, action)`; actions: `order.create`, `order.update`,
  `order.delete`, `team.manage`, `revenue.view`.
- `src/lib/parse-chat.ts` — `parseChat(text): Promise<ParsedOrder>`; uses Anthropic Messages API via
  `fetch` (model `claude-haiku-5-5`) when `ANTHROPIC_API_KEY` exists, otherwise a strong heuristic
  parser (PK phone regex 03xx/+923xx, city list, "Rs/rs/PKR/-/=" prices, qty words "2x", "do",
  address cues "house/h#/street/gali/mohalla/sector/block"). Returns
  `{customerName, phone, city, address, items[], notes, confidence: 0–1, engine: 'ai'|'rules'}`.
- `src/lib/risk.ts` — `scoreRisk({phone, address, city, total, history})` → `{score, reasons[]}`.
  Rules: previous returned/refused orders for same phone (+40 each, cap), address < 15 chars or no
  house/street cue (+20), total > 8000 (+10), new customer (+10), invalid phone (+30), customer
  confirmed via link (−30). Bands: 0–29 low, 30–59 medium, 60+ high.
- `src/lib/format.ts` — `formatPKR`, `formatDate`, `waLink(phone, text)` (`https://wa.me/92...`).
- `src/lib/validation.ts` — shared Zod v4 schemas (order form, signup, login, team member).
- Server actions in `src/app/**/actions.ts`, pattern: `requireUser → zod parse → can() → write →
  insert order_event → revalidatePath("/", "layout")`. Return `{ok:false, error, fieldErrors}` on
  failure; never throw to an error page for expected cases.

## Routes
- `/` landing (public, light by default, signature hero = animated chat→order transformation).
- `/login`, `/signup` (creates shop + owner, lands signed in on `/app`). Login page has quick-fill
  demo buttons: owner `owner@pakka.demo` / staff `staff@pakka.demo`, password `pakka1234`.
- `/app` dashboard: KPIs (orders this week, confirmed %, RTO rate, cash collected, **Rs saved** =
  blocked/cancelled-before-ship high-risk orders × Rs 350), status pipeline counts, "needs action"
  list (unconfirmed > 24h, high risk), recent activity.
- `/app/capture` — paste chat → parse → editable draft → save (creates customer if new, order with
  risk, status `awaiting`, event). **Wow feature.**
- `/app/orders` — board/list by status with filters (status, risk band, search by name/phone/code);
  `/app/orders/[id]` detail: items, customer, risk breakdown, timeline, actions (send WhatsApp
  confirm link = opens wa.me with prefilled message incl. `/c/[token]` URL and logs `link_sent`,
  advance status, cancel, delete (owner, confirm dialog)).
- `/app/customers` — list with order count, returned count, trust badge; `/app/customers/[id]`.
- `/app/team` — owner adds staff (name, email, temp password), removes staff.
- `/c/[token]` — public customer page (Urdu/English): shop name, items, total, address; buttons
  "Haan, pakka order" (confirm), "Address theek karein" (edit), "Cancel". Updates status + event.

## Status machine
new → awaiting (link sent / saved) → confirmed (customer or staff) → shipped → delivered | returned.
cancelled reachable from new/awaiting/confirmed. Counters exclude cancelled where relevant.

## Design direction
Adjectives: **trustworthy, quick, warm**. Light default. Paper background `#F7F5F0`-ish warm off-white,
ink `#14161A`, one accent **WhatsApp-adjacent but ours: deep emerald `#0E7C5A`**, risk colours only
for status (amber/red, muted). Type: Geist Sans + Geist Mono (mono uppercase eyebrows). Pill buttons,
hairline borders, generous radius 14px cards, no gradients-everywhere, no emoji confetti. Urdu touches
in copy ("Pakka?", "Order pakka ho gaya"). Full-width app shell: left sidebar (desktop) / bottom nav
(mobile 390). Theme toggle (light default, remembered in localStorage, pre-paint script, never follows
OS).

## Quality bar
Every button works; loading/empty/error/success; `useFormStatus` pending lock; confirm dialog for
destructive; server re-checks permissions; mobile 390 works; `npx tsc --noEmit && npx eslint src`
clean. No AI attribution anywhere. Agents never run git commit/push.
