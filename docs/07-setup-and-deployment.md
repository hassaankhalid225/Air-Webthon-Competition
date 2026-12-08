# 07 · Setup and deployment

This guide shows how to run Pakka on your own computer and how to put it live on Vercel with a
Neon Postgres database. Every npm script, variable and file name here comes from the code in this
repo. The Vercel and Neon dashboard steps follow the team's deployment notes; they are not part of
the code.

Live site: **https://air-webthon-competition.vercel.app**
Repo: **https://github.com/hassaankhalid225/Pakka-COD-Orders**

---

## 1. What you need

| Tool | Why | Notes |
| --- | --- | --- |
| **Node.js 20 or newer** | Runs Next.js 16, the scripts and the tests | `@types/node` is `^20` in `package.json`. The team machine used Node 24. |
| **npm** | Package manager | The repo has a `package-lock.json`, so use npm (not pnpm or yarn). |
| **A Postgres database** | Stores shops, users, customers, orders, events | A free **Neon** project works. The migrate and seed scripts talk to Neon over HTTPS. |
| **Git** | Clone the repo | |
| **A Vercel account** (for deploying) | Hosting | Only needed to put the site live. |
| **Anthropic API key** (optional) | Turns on the AI chat reader | Without it the built-in rules parser is used and everything still works. |

---

## 2. Run it locally

```bash
git clone https://github.com/hassaankhalid225/Pakka-COD-Orders.git
cd Pakka-COD-Orders
npm install
cp .env.example .env.local      # then fill in the values (see section 3)
npm run db:migrate              # create the tables
npm run db:seed                 # demo shop "Zara's Closet" + two demo logins
npm run build
npm run start                   # http://localhost:3000
```

Then open `http://localhost:3000/login` and use a demo account:

| Role | Email | Password |
| --- | --- | --- |
| Owner | `owner@pakka.demo` | `pakka1234` |
| Staff | `staff@pakka.demo` | `pakka1234` |

These are fictional demo logins created by `scripts/seed.ts`. They are not secrets.

> **Note about `.env.example`.** `.gitignore` has the line `.env*`, which also matches
> `.env.example`. If the file is missing in your clone, create `.env.local` by hand with the
> variable names in the next section.

```mermaid
flowchart TD
  A["git clone"] --> B["npm install"]
  B --> C["Create .env.local from .env.example"]
  C --> D["npm run db:migrate"]
  D --> E["npm run db:seed"]
  E --> F["npm run build"]
  F --> G["npm run start"]
  G --> H["Open localhost:3000/login"]
```

---

## 3. Environment variables

Names and purposes come from `.env.example`. **Never put real values in a file that is committed.**
Locally they go in `.env.local`. On Vercel they go in *Project → Settings → Environment Variables*.

| Variable | Required? | What it does | Where the code reads it |
| --- | --- | --- | --- |
| `DATABASE_URL` | **Yes** | Postgres connection string. | `src/db/index.ts` (`getDatabaseUrl()`), `scripts/migrate.ts`, `scripts/seed.ts`, `drizzle.config.ts` |
| `POSTGRES_URL` | Fallback | Used only if `DATABASE_URL` is not set. | Same files. Order is `DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL`. |
| `STORAGE_URL` | Fallback | Used only if both of the above are not set. | Same files. |
| `SESSION_SECRET` | **Yes in production** | Signs the login session (HS256 JWT). Must be **32 or more characters**. `.env.example` suggests `openssl rand -base64 48`. | `src/lib/auth/session.ts` (`secretKey()`) |
| `ANTHROPIC_API_KEY` | No | Turns on the Claude chat reader. When empty, the rules parser is used. | `src/lib/parse-chat.ts` (`parseChat()`) |
| `ANTHROPIC_MODEL` | No (commented out) | Overrides the Claude model name. Default in code is `claude-haiku-5-5`. | `src/lib/parse-chat.ts` (`parseChatAI()`) |
| `NEXT_PUBLIC_APP_URL` | No | Base URL for customer confirm links (no trailing slash). When empty, the link uses the host of the current request. | `src/lib/request-url.ts` (`requestBaseUrl()`), `src/lib/format.ts` (`appBaseUrl()`) |

How the code behaves when a value is missing:

- **No database URL:** `src/db/index.ts` creates the database client lazily. Importing it is safe, but the
  first query throws `Database is not configured: set DATABASE_URL (or POSTGRES_URL / STORAGE_URL).`
  The migrate and seed scripts stop with `Set DATABASE_URL (or POSTGRES_URL / STORAGE_URL) in .env.local first.`
- **No `SESSION_SECRET` (or shorter than 32 characters):** in development a fixed fallback secret is
  used so you can work. In production (`NODE_ENV=production`) `secretKey()` throws
  `SESSION_SECRET must be set (at least 32 characters) in production.` Reading a session then fails
  quietly (you are treated as logged out), and creating one fails, so nobody can log in or sign up.
  Note: `npm run start` runs in production mode, so you need a real `SESSION_SECRET` locally too
  when you use build + start.
- **No `ANTHROPIC_API_KEY`:** the rules parser runs. If the key is set but the call fails, returns bad
  JSON or takes longer than 12 seconds (`AbortController` timer in `parseChatAI()`), the rules parser
  is used instead.
- **No `NEXT_PUBLIC_APP_URL`:** customer links use `x-forwarded-host` / `host` from the request. Only if
  there is no usable host does it fall back to `appBaseUrl()`; in production it logs a warning if that
  would point at localhost.

Important: `NEXT_PUBLIC_*` values are put into the browser bundle. Only the app URL uses this prefix.
Do not add a secret with this prefix.

---

## 4. npm scripts

From `package.json`:

| Script | Command | What it does |
| --- | --- | --- |
| `npm run dev` | `next dev` | Starts the development server with hot reload on port 3000. (On some Windows machines this crashes, see Troubleshooting.) |
| `npm run build` | `next build` | Makes the production build. Run this before every push, because Vercel deploys `main` straight to production. |
| `npm run start` | `next start` | Serves the production build. Runs with `NODE_ENV=production`, so `SESSION_SECRET` must be set. |
| `npm run lint` | `eslint` | Lints the project with `eslint-config-next`. |
| `npm run typecheck` | `tsc --noEmit` | TypeScript type check, no output files. |
| `npm test` | `tsx --test scripts/test-lib.ts` | Runs the unit tests with Node's built-in test runner (see `docs/08-security-and-quality.md`). |
| `npm run db:generate` | `drizzle-kit generate` | Reads `src/db/schema.ts` and writes a new SQL migration into `drizzle/`. Run it after you change the schema. Settings are in `drizzle.config.ts`. |
| `npm run db:migrate` | `tsx scripts/migrate.ts` | Applies the SQL files in `drizzle/` to the database. Uses the Neon **HTTPS** driver (`@neondatabase/serverless` + `drizzle-orm/neon-http`), so it works when port 5432 is blocked. Prints the database name and how long it took. |
| `npm run db:seed` | `tsx scripts/seed.ts` | Deletes the demo shop (slug `zaras-closet`) and the two demo users, then creates them again with realistic, fictional orders, customers and events. Other shops are not touched. Also uses HTTPS. |
| `npm run db:seed -- --dry-run` | | Builds the demo data and prints a summary (order counts, high-risk orders, RTO rate, parser match count) without writing anything. |

The seed is **deterministic**: it uses a fixed random seed (`mulberry32(20261206)` in
`scripts/seed.ts`), so the same data is created each time, with dates relative to "now".

---

## 5. Database: migrate first, then seed

There is one migration today: `drizzle/0000_init.sql` (listed in `drizzle/meta/_journal.json`).
It creates the tables `shops`, `users`, `customers`, `orders`, `order_events` with their indexes and
unique keys.

Order that always works:

1. `npm run db:migrate` (creates or updates tables).
2. `npm run db:seed` (fills the demo shop). Seed needs the tables, so it must come after migrate.

When you change the schema later:

1. Edit `src/db/schema.ts`.
2. `npm run db:generate` (writes a new `drizzle/000X_*.sql`).
3. Read the SQL file to check it does what you expect.
4. `npm run db:migrate` against the **live** database.
5. Only then push the code that uses the new columns.

---

## 6. Connecting Neon through Vercel

You can use any Postgres, but the project was set up with Neon from the Vercel dashboard.

**Option A: Vercel dashboard**

1. Open the Vercel project → **Storage** → **Create / Connect Database** → choose **Neon**.
2. Set the environment variable **prefix to `DATABASE`**, so Vercel creates `DATABASE_URL`.
3. Do **not** tick "create database branch" for preview deployments (keeps one database for the demo).
4. Connect it to the Production environment (and Preview / Development if you want).

**Option B: Vercel CLI**

```bash
vercel link                      # link this folder to the Vercel project
vercel integration add neon      # add the Neon integration from the terminal
vercel env pull .env.local       # copy the env vars into .env.local for local scripts
```

If the integration names the variable `POSTGRES_URL` or `STORAGE_URL` instead, the app still works,
because every place that reads the URL falls back in the order `DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL`.

Connection details from `src/db/index.ts`:

- Driver: `postgres` (postgres-js) with `prepare: false`, which is needed for Neon's pooled connection.
- Pool size: `max: 5` in production, `3` in development. `idle_timeout: 20`, `connect_timeout: 15` seconds.
- One pool is reused across hot reloads and warm serverless calls (stored on `globalThis.__pakkaDb`).

---

## 7. Deploying on Vercel

```mermaid
flowchart LR
  A["Code change"] --> B{"Schema changed?"}
  B -- "yes" --> C["npm run db:generate"]
  C --> D["npm run db:migrate on the live DB"]
  D --> E["npm run build locally"]
  B -- "no" --> E
  E --> F["git push to main"]
  F --> G["Vercel builds and deploys to production"]
  G --> H["Open the live URL and run the demo path"]
```

Rules we follow:

1. **One branch, `main`.** In Vercel → *Settings → Environments → Production → Branch Tracking*, set it
   to `main` and auto-assign the production domain. Then every push to `main` goes live on its own.
2. **Add every env var before the first deploy**: `DATABASE_URL` (from Neon) and `SESSION_SECRET`.
   Add `ANTHROPIC_API_KEY` and `NEXT_PUBLIC_APP_URL` if you want them.
3. **Changing an env var needs a redeploy.** Vercel reads env vars at build/start time. After you
   change one, redeploy the latest deployment (Deployments → ⋯ → Redeploy) or push a new commit.
4. **Migrate before you push schema changes.** If new code that expects a new column goes live
   before the migration, every query on that table fails and pages show 500 errors.
5. **Build locally before every push** (`npm run build`, or at least `npm run typecheck` and
   `npm run lint`). A broken build means no new deployment.
6. **After every deploy:** open the live URL, log in as the demo owner, and click through the demo path
   in `docs/DEMO.md`.
7. **Reset demo data** before a demo with `npm run db:seed` (only the demo shop is reset).

Framework settings: Vercel detects Next.js. No custom `vercel.json` is used. `next.config.ts` only sets
`cacheComponents: false` and a Turbopack loader for Tailwind CSS (`@tailwindcss/turbopack`).

---

## 8. Troubleshooting

| What you see | Likely cause | Fix |
| --- | --- | --- |
| **500 error on every page** that loads data (`/app/*`, `/c/[token]`), and login shows "Something went wrong on our side" | `DATABASE_URL` (and both fallbacks) is missing, so the first query throws | Add `DATABASE_URL` in Vercel → Environment Variables, then **redeploy**. The function logs show `Database is not configured`. |
| Login always shows "Something went wrong on our side" but the database is fine | `SESSION_SECRET` is missing or shorter than 32 characters in production. `createSession()` throws, and `loginAction` turns that into the generic message | Add a `SESSION_SECRET` of 32+ characters, then **redeploy**. The logs show `[auth] login failed: SESSION_SECRET must be set ...`. |
| 500 errors right after a push | New code expects tables or columns that the live database does not have yet | Run `npm run db:migrate` against the live database. Next time, migrate before you push. |
| Login says "Email or password is incorrect." for the demo accounts | The database was not seeded, or it was seeded into a different database than the one the site uses | Run `npm run db:seed` with the same `DATABASE_URL` that Vercel uses (use `vercel env pull .env.local`). |
| Login seems to work but you land back on `/login` | Session cookie not kept. In production the cookie is `Secure`, so it is only sent over HTTPS | Use the `https://` URL. Locally, `npm run start` is production mode, so use `http://localhost` (browsers allow `Secure` cookies on localhost) and make sure `SESSION_SECRET` is set. |
| `/login?reauth=1` after you were logged in | The session token expired (30 days) or the user was removed by the owner | Log in again. This is expected behaviour from `requireUser()` in `src/lib/auth/session.ts`. |
| **Windows:** `next dev` stops with a worker crash, exit code **`0xC0000142`** | The dev server's worker process fails to start on some Windows setups (this happened on a team machine) | Use the production server instead: `npm run build` then `npm run start`. The toolkit's `.claude/launch.json` has a `pakka-prod` entry that runs `npm run start -- -p 3200`. Remember `SESSION_SECRET` is required in this mode. |
| `npm run db:migrate` hangs or times out on campus Wi-Fi | Outbound **port 5432** is blocked by the network | Nothing to change: `scripts/migrate.ts` and `scripts/seed.ts` already use the Neon **HTTPS** driver. If you use another tool (for example `drizzle-kit push`), it needs port 5432, so switch to the scripts or use a phone hotspot. |
| Customer link opens `localhost` on the customer's phone | `NEXT_PUBLIC_APP_URL` is set to a localhost URL on Vercel, or no request host was available | Remove `NEXT_PUBLIC_APP_URL` (the request host is used) or set it to the live URL without a trailing slash, then redeploy. |
| Capture page shows the "Smart rules" badge even though you added an API key | `ANTHROPIC_API_KEY` was added without a redeploy, or the AI call failed or timed out (12 s) | Redeploy after adding the key. Check logs for `[parse-chat] AI request failed with HTTP ...` or `AI parse unavailable`. The rules result still fills the draft, so the user is never blocked. |
| Urdu names look broken in Excel | Old Excel without BOM support | The CSV from `src/app/api/export/orders/route.ts` already starts with a UTF-8 BOM. Open it with *Data → From Text/CSV* and choose UTF-8 if needed. |
