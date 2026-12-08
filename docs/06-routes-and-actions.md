# 06 · Routes, server actions and route handlers

A complete list of every page, every server action and the one route handler in Pakka. Found by
searching for `"use server"` and `route.ts` files under `src/app/`, and read from the code.

Short words used below:

- **Any role** = signed in as `owner` or `staff`.
- **`requireUser()`** = verify the session and re-read the user from the database; redirect to
  `/login?reauth=1` if that fails (`src/lib/auth/session.ts`).
- **Proxy** = `src/proxy.ts`. It only checks if the `pakka_session` cookie exists.
- **Event** = one row inserted into `order_events` (the order timeline).

---

## 1. Pages

| Path | File | Login? | Roles | What it shows |
|---|---|---|---|---|
| `/` | `src/app/page.tsx` | No | Everyone | Landing page: hero, audience strip, problem, how it works, features, pricing, closing call to action, footer. |
| `/login` | `src/app/(auth)/login/page.tsx` | No | Signed-out | Login form (`LoginForm`). Proxy sends a user with a cookie to `/app` unless `?reauth` is present; the page also redirects to `/app` if `getCurrentUser()` finds a user. |
| `/signup` | `src/app/(auth)/signup/page.tsx` | No | Signed-out | "Create your shop" form: your name, email, password, shop name, city. Same redirects as `/login`. |
| `/app` | `src/app/app/page.tsx` | Yes | Any role | Dashboard: greeting in Pakistan time, KPIs from `getDashboardStats()` (orders this week vs last week, confirmed %, RTO rate over 30 days, "Rs saved"), 14-day sparkline from `getDailyOrderCounts()`, status pipeline, "needs action" list (max 8), recent activity (last 10 events). "Cash collected · 30d" is shown only to owners (`revenue.view`). Refreshes on tab focus. |
| `/app/capture` | `src/app/app/capture/page.tsx` | Yes | Any role (`order.create`) | Paste-a-chat workspace. `?mode=manual` opens the manual form. `?customer=<uuid>` fills the form with that customer's saved name, phone, city and address. |
| `/app/orders` | `src/app/app/orders/page.tsx` | Yes | Any role | Order list with counts. Filters from the URL: `?status=active` (default: new, awaiting, confirmed, shipped), `all`, or one status; `?risk=low\|medium\|high`; `?q=` (customer name, phone, order code or city, max 80 chars). Shows at most 100 rows. "Courier CSV" button links to `/api/export/orders?status=confirmed` (disabled when there are no confirmed orders). |
| `/app/orders/[id]` | `src/app/app/orders/[id]/page.tsx` | Yes | Any role | One order: header, status buttons (if `order.update`), pakka link card with "Send on WhatsApp", customer card with editable delivery details, risk card with reasons, items and totals, timeline, raw chat, delete (owner only). Invalid id or another shop's id → `not-found`. Polls every 15 s while status is `new` or `awaiting`. |
| `/app/customers` | `src/app/app/customers/page.tsx` | Yes | Any role | Customer list with order, delivered and returned counts and a trust badge (`trusted`, `new`, `watch`, `risky`). Search `?q=` (name, phone or city, max 80 chars). "Total spent" only for owners. |
| `/app/customers/[id]` | `src/app/app/customers/[id]/page.tsx` | Yes | Any role | One customer: trust panel with advice, stats, full order history, saved address, WhatsApp chat link, "New order" (opens `/app/capture?mode=manual&customer=<id>`). Owners see "Total spent"; staff see "Delivery rate" instead. |
| `/app/team` | `src/app/app/team/page.tsx` | Yes | Any role can view; owner manages | Members list, permissions table, and (owner only) the "Add a staff member" form and remove buttons. Staff see a read-only notice. The sidebar hides the Team link for staff (`ownerOnly` in `src/components/shell/app-nav.tsx`), but the page itself still opens read-only. |
| `/c/[token]` | `src/app/c/[token]/page.tsx` | No | The customer (anyone with the link) | Public order receipt in Roman Urdu and English: items, total, address. While status is `new` or `awaiting`: buttons "Haan, order pakka hai", "Address theek karein" and "Cancel order". Otherwise a read-only status panel. `?done=confirmed\|address\|cancelled\|locked` shows the result of the last action. Always light theme, `noindex`, `referrer: no-referrer`. Unknown token → `not-found`. |

All `/app/*` pages sit inside `src/app/app/layout.tsx`, which calls `requireUser()` and wraps the
page in `AppShell` (sidebar on desktop, bottom nav on mobile, logout button).

Special files: `loading.tsx` in every `/app` segment and in `/c/[token]`; `error.tsx` at the root,
`/app/orders` and `/c/[token]`; `not-found.tsx` at the root, `/app/orders/[id]`,
`/app/customers/[id]` and `/c/[token]`.

---

## 2. Server actions

There are **15** server actions in **6** files. They return a result object (or redirect) for
expected problems (bad input, no permission, order gone) instead of throwing. Except
`logoutAction`, which cannot fail in a normal way, they also catch unexpected errors, log them
with `console.error` and return a friendly message.

### 2.1 Auth — `src/app/(auth)/actions.ts`

| Function | Input (schema) | Permission | DB writes | Events | Result |
|---|---|---|---|---|---|
| `loginAction(prev, formData)` | `loginSchema`: `email` (trimmed, lowercased, valid, max 254), `password` (1–128) | None (public) | None. Reads `users` by email; `verifyPassword` (bcrypt). | — | Wrong email or password → `{ error: "Email or password is incorrect." }`. Success → sets the `pakka_session` cookie and `redirect("/app")`. |
| `signupAction(prev, formData)` | `signupSchema`: `name` (2–80), `email`, `password` (8–128), `shopName` (2–80), `city` (2–60) | None (public) | One transaction: insert `shops` (with a unique slug from the shop name, e.g. `my-shop`, `my-shop-2`), insert `users` with role `owner`. | — | Email already used → field error on `email`. Success → cookie set and `redirect("/app")`. |

### 2.2 Logout — `src/app/app/actions.ts`

| Function | Input | Permission | DB writes | Events | Result |
|---|---|---|---|---|---|
| `logoutAction()` | None | None | None. Deletes the cookie. | — | `redirect("/login")` |

### 2.3 Capture — `src/app/app/capture/actions.ts`

| Function | Input (schema) | Permission | DB writes | Events | Result |
|---|---|---|---|---|---|
| `parseChatAction(text)` | `chatTextSchema`: string, trimmed, 12–10,000 chars | `requireUser()` + `order.create` | **None.** Calls `parseChat()`: Claude API if `ANTHROPIC_API_KEY` is set, otherwise (or on failure) `parseChatRules()`. | — | `{ ok: true, parsed }` with `customerName`, `phone`, `city`, `address`, `items`, `notes`, `confidence`, `engine: "ai" \| "rules"`; or `{ ok: false, error }`. |
| `lookupCustomerAction(phone)` | Raw string, cut to 40 chars, then `normalisePhone()` to `03XXXXXXXXX` | `requireUser()` + `order.create` | **None.** Reads `getPhoneHistory()` and the customer row, scoped to the shop. | — | `{ ok: true, found: false }` or `{ ok: true, found: true, name, city, address, previousOrders, returned, delivered }`. Used by the draft form to show "returning customer". |
| `createOrderAction(prev, formData)` | `orderFormSchema`: `customerName` (2–80), `phone` (valid Pakistani mobile), `city` (2–60), `address` (10–300), `items` (1–30 items; name 1–120, qty 1–99, price 1–1,000,000), `deliveryFee` (0–5,000, default 0), `notes` (max 1,000), `rawChat` (max 10,000). Total must be ≤ Rs 10,000,000 (`MAX_ORDER_TOTAL`). | `requireUser()` + `order.create` | One transaction: `assessRisk()`; upsert `customers` on `(shop_id, phone)` (updates name, city, address); `nextOrderCode()` (`PK-1001`, `PK-1002`, ...); insert `orders` with status **`awaiting`**, `source` `chat` if raw chat was sent else `manual`, risk score and reasons, new `confirm_token`, `created_by_id`. Makes up to 3 attempts (`CODE_ATTEMPTS`) on a code clash. | `created` — "Captured from chat by {name} · {code}, Rs {total}" or "Entered manually by ...". Actor: user name. | `revalidatePath("/", "layout")` then `redirect("/app/orders/{id}?notice=order_saved&ref={code}")`. On error the draft stays on screen. |

### 2.4 Orders — `src/app/app/orders/actions.ts`

All four take `orderId` validated as a UUID (`orderIdSchema`) and only touch rows where
`orders.shop_id = user.shop.id`.

| Function | Input (schema) | Permission | DB writes | Events | Result |
|---|---|---|---|---|---|
| `changeStatusAction(prev, formData)` | `changeStatusSchema`: `orderId`, `to` (one of the 7 statuses) | `requireUser()` + `order.update` | Transaction: checks `canTransition(from, to)`; updates `status` (and sets `confirmed_at` the first time it becomes `confirmed`) with the old status in the `WHERE`. If the new status is `returned` or `delivered`, calls `rescoreOpenOrders()` to re-score this customer's other open orders. | `status` — "Marked {status} by {name}". Actor: user name. | `{ ok: true, message }` or `{ ok: false, error }` (e.g. "can't move from X to Y", "was just changed by someone else"). Same status twice → ok, "already ...". `revalidatePath` on success. |
| `markLinkSentAction(prev, formData)` | `orderOnlySchema`: `orderId` | `requireUser()` + `order.update` | Only allowed while status is `new` or `awaiting`. If `new`, moves it to `awaiting`. | `link_sent` — "Confirmation link sent on WhatsApp by {name}". | `{ ok: true, message: "Link logged for {code}..." }`. The browser opens the `wa.me` link itself in the same click (`src/components/orders/confirm-link-card.tsx`). `revalidatePath` on success. |
| `updateOrderDetailsAction(prev, formData)` | `detailsSchema` = `addressUpdateSchema` (`city` 2–60, `address` 10–300) + `orderId` + `notes` (max 1,000) | `requireUser()` + `order.update` | Transaction with `SELECT ... FOR UPDATE` on the order. Nothing changed → "Nothing changed." Address change allowed only for `new`, `awaiting`, `confirmed` (`addressEditable`); it re-runs `assessRisk()` (keeping the −30 if the customer had confirmed) and saves the new score. A notes-only change does **not** re-score. | `address_updated` — "Address / Notes / Address and notes updated by {name}". | `{ ok: true, message }` (includes "Risk re-checked: N/100" when re-scored). On error returns `values` so the form keeps the typed text. `revalidatePath` on success. |
| `deleteOrderAction(prev, formData)` | `orderOnlySchema`: `orderId` | `requireUser()` + **`order.delete` (owner only)** | Deletes the `orders` row. Its `order_events` are removed by `ON DELETE CASCADE`. The customer row stays. | None (the timeline is deleted with the order). | `redirect("/app/orders?notice=order_deleted&ref={code}")`. Staff get "Only the shop owner can delete orders." The UI asks for confirmation first. |

Allowed status moves (`NEXT_STATUSES` in `src/lib/status.ts`):

```mermaid
stateDiagram-v2
  [*] --> new
  new --> awaiting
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

Note: `createOrderAction` saves new orders straight as `awaiting`, so `new` is only reachable
from seed data today.

### 2.5 Team — `src/app/app/team/actions.ts`

| Function | Input (schema) | Permission | DB writes | Events | Result |
|---|---|---|---|---|---|
| `addStaffAction(prev, formData)` | `teamMemberSchema`: `name` (2–80), `email`, `password` (8–128, a temporary password the owner shares) | `requireUser()` + **`team.manage` (owner only)** | Insert `users` with role `staff` and `shop_id = user.shop.id`; password hashed with bcrypt. | — | `{ ok: true, added: { name, email } }` (no redirect, so the owner can still copy the password). Email taken → field error. `revalidatePath` on success. |
| `removeStaffAction(formData)` | `removeSchema`: `userId` (UUID) | `requireUser()` + **`team.manage`** | Deletes the `users` row only if it is in this shop **and** has role `staff`. Cannot remove yourself or the owner. Orders they created keep working (`created_by_id` becomes null by `ON DELETE SET NULL`). | — | `redirect("/app/team?notice=staff_removed")`. The removed person is logged out on their next request because `getCurrentUser()` re-reads the user. |

### 2.6 Public customer page — `src/app/c/[token]/actions.ts`

No login. Each action reads `token` from the form, loads the order with `getOrderByToken()`
(rejects tokens not matching `^[A-Za-z0-9_-]{16,64}$`), and only changes the row when it still
matches id + shop + token + status `new` or `awaiting` (`openOrderWhere`). If someone else
changed the order first, the customer is sent to `?done=locked` (or to the matching success state).

| Function | Input (schema) | Permission | DB writes | Events | Result |
|---|---|---|---|---|---|
| `confirmOrderAction(prev, formData)` | `token` | Valid token, `customerCanAct(status)` | Transaction: lock the row (`lockOpenOrder`), `assessRisk()` with `confirmedViaLink: true` (−30), set status `confirmed`, `confirmed_at`, new risk score and reasons. | `customer_confirmed` — "Customer confirmed {code} from the pakka link". Actor: `customer`. | `redirect("/c/{token}?done=confirmed")`. Tapping again on a confirmed order just shows the success state. Bad token → `{ ok: false, error }` in Roman Urdu and English. |
| `updateAddressAction(prev, formData)` | `token` + `addressUpdateSchema` (`city` 2–60, `address` 10–300) | Valid token, `customerCanAct(status)` | Transaction: lock the row, `assessRisk()` with the new address, update the order's `city`, `address`, risk; also update the saved address on `customers`. | `address_updated` — `Customer corrected the delivery address to "{address}, {city}"`. Actor: `customer`. | `redirect("/c/{token}?done=address")`. No change → same redirect without writing. On a validation error returns field errors and `values`. |
| `cancelOrderAction(prev, formData)` | `token` | Valid token, `customerCanAct(status)` | Set status `cancelled` (guarded by `openOrderWhere`). | `customer_cancelled` — "Customer cancelled {code} from the pakka link". Actor: `customer`. | `redirect("/c/{token}?done=cancelled")`. The UI asks for confirmation first. Repeat taps are a no-op. |

All three call `revalidatePath("/", "layout")` after the transaction, so the seller's pages
show the change on their next refresh.

---

## 3. Route handler

| Method + path | File | Login? | Permission | Input | What it does | Response |
|---|---|---|---|---|---|---|
| `GET /api/export/orders` | `src/app/api/export/orders/route.ts` | Yes (`getCurrentUser()`; no user → `401 "Please log in"`) | Owner only: `can(user, "order.export")`, otherwise `403 "Only the shop owner can download the courier sheet"`. Scoped to `user.shop.id`. | `?status=` comma list of statuses, filtered by `isOrderStatus`. Default and fallback: `confirmed`. | Reads orders + customer name and phone, oldest first, and builds a courier CSV. Columns: Order Ref, Consignee Name, Consignee Phone, Destination City, Consignee Address, Items (`2 x Lawn suit; ...`), Pieces, COD Amount (PKR), Special Instructions. Cells that start with `=`, `+`, `-`, `@`, a tab or a carriage return are prefixed with `'` so spreadsheets do not run them as formulas. No DB writes, no events. | `text/csv; charset=utf-8` with a UTF-8 BOM (so Excel shows Urdu names), `Content-Disposition: attachment; filename="{shop-slug}-{statuses}-orders-{YYYY-MM-DD}.csv"`, `Cache-Control: no-store`. `dynamic = "force-dynamic"`. |

---

## 4. Event types written (`order_events.type`)

| Type | Written by | Actor |
|---|---|---|
| `created` | `createOrderAction` | Seller's name |
| `status` | `changeStatusAction` | Seller's name |
| `link_sent` | `markLinkSentAction` | Seller's name |
| `address_updated` | `updateOrderDetailsAction`, `updateAddressAction` | Seller's name, or `customer` |
| `customer_confirmed` | `confirmOrderAction` | `customer` |
| `customer_cancelled` | `cancelOrderAction` | `customer` |

These rows feed the order timeline, the dashboard "recent activity" feed, the "settled at" time
used for the 30-day RTO rate, and the check "did the customer confirm by link?" used when risk is
re-scored.

---

## 5. Post-redirect notices (`src/lib/notices.ts`)

Actions that redirect add `?notice=<code>`, plus `&ref=<order code>` for the two order notices. The page maps the code to fixed
text, so a crafted link cannot show made-up text inside the app.

| Code | Set by | Message |
|---|---|---|
| `order_saved` | `createOrderAction` | "Order PK-xxxx saved. Send the confirm link on WhatsApp next." |
| `order_deleted` | `deleteOrderAction` | "Order PK-xxxx deleted." |
| `staff_removed` | `removeStaffAction` | "Staff member removed. They can no longer log in to your shop." |

For `order_saved` and `order_deleted`, `ref` must match `^PK-\d{1,9}$`, otherwise nothing is shown.
