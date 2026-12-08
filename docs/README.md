# Pakka docs

This folder explains **Pakka**: what it is, how the code works, how to run it, and where it can go next.

- Live app: https://air-webthon-competition.vercel.app
- Code: https://github.com/hassaankhalid225/Pakka-COD-Orders
- Quick start and demo accounts: the main [README](../README.md) in the repo root.

> The **code is the source of truth**. `SPEC.md` is the plan we wrote at the start of the hackathon. Where the plan and the code differ, the numbered docs follow the code.

---

## All documents

| # | Document | What it covers |
| --- | --- | --- |
| 00 | [README.md](./README.md) | This page. The list of all docs and the reading order. |
| 01 | [01-product-overview.md](./01-product-overview.md) | The problem (COD, chat orders, refused parcels), the customer, founder answers, the end-to-end flow, roles, pricing, business model, competitors, what makes Pakka original. |
| 02 | [02-features-guide.md](./02-features-guide.md) | Every screen, one by one: landing, sign up / log in, dashboard, paste a chat, orders, order detail, customer page `/c/[token]`, customers, team, courier CSV. Also the status machine, risk rules, permissions, loading / empty / error states and current limits. |
| 03 | [03-architecture.md](./03-architecture.md) | How the app is put together: tech stack, folder structure, request flow, auth design, roles and shop scoping, caching and refresh. |
| 04 | [04-database.md](./04-database.md) | Database enums, tables and columns, foreign keys, phone normalising, migrations and seed data (`src/db/schema.ts`, `drizzle/`, `scripts/seed.ts`). |
| 05 | [05-ai-parser-and-risk-engine.md](./05-ai-parser-and-risk-engine.md) | How a chat becomes an order (AI plus rules parser) and how the risk score is calculated. |
| 06 | [06-routes-and-actions.md](./06-routes-and-actions.md) | Every page, server action and route handler, the event types written to `order_events`, and the post-redirect notices. |
| 07 | [07-setup-and-deployment.md](./07-setup-and-deployment.md) | Running locally, environment variables, npm scripts, migrations, seed data, Neon and Vercel. |
| 08 | [08-security-and-quality.md](./08-security-and-quality.md) | Who can reach what, threat-by-threat security notes, testing, and known gaps. |
| 09 | [09-future-scope.md](./09-future-scope.md) | What is planned but not built yet, and the roadmap after the hackathon. |
| — | [SPEC.md](./SPEC.md) | The original product and build plan written on competition day. Kept for history. |
| — | [DEMO.md](./DEMO.md) | The live demo script, who speaks when, backup lines and likely judge questions. |

---

## Reading order for a new team member

1. **[01-product-overview.md](./01-product-overview.md)**: understand the seller's problem and why Pakka exists. Read this first, even if you only write code.
2. **Try the live app** with the demo accounts in the root [README](../README.md). Paste a sample chat, send a confirm link, open it, confirm it.
3. **[02-features-guide.md](./02-features-guide.md)**: match what you just clicked to the screens and files.
4. **[03-architecture.md](./03-architecture.md)** and **[04-database.md](./04-database.md)**: how the pieces fit and where the data lives.
5. **[05-ai-parser-and-risk-engine.md](./05-ai-parser-and-risk-engine.md)**: the two parts judges and users ask about most.
6. **[06-routes-and-actions.md](./06-routes-and-actions.md)** and **[08-security-and-quality.md](./08-security-and-quality.md)**: read before you change any server action or the public `/c/[token]` page.
7. **[07-setup-and-deployment.md](./07-setup-and-deployment.md)**: get it running on your machine and deploy it.
8. **[09-future-scope.md](./09-future-scope.md)**: what to build next.
9. **[DEMO.md](./DEMO.md)**: before any presentation. **[SPEC.md](./SPEC.md)**: only if you want to see the original plan.
