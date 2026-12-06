/**
 * Applies the SQL migrations in ./drizzle over HTTPS (Neon serverless driver),
 * so it works on networks where outbound port 5432 is blocked.
 *
 *   npm run db:migrate
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import path from "node:path";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.STORAGE_URL;
  if (!url) {
    throw new Error("Set DATABASE_URL (or POSTGRES_URL / STORAGE_URL) in .env.local first.");
  }

  const sql = neon(url);
  const db = drizzle({ client: sql });

  const ping = await sql`select current_database() as db, now() as now`;
  const first = ping[0] as { db?: string } | undefined;
  console.log(`Connected to database "${first?.db ?? "?"}". Applying migrations...`);

  const started = Date.now();
  await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
  console.log(`Migrations applied in ${Date.now() - started} ms.`);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Migration failed: ${message}`);
  if (err instanceof Error && err.cause) console.error("Cause:", err.cause);
  process.exit(1);
});
