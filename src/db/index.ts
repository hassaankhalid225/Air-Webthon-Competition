import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

type DbGlobal = { __pakkaDb?: Database };
const globalForDb = globalThis as unknown as DbGlobal;

export function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.STORAGE_URL;
}

function createDb(): Database {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "Database is not configured: set DATABASE_URL (or POSTGRES_URL / STORAGE_URL).",
    );
  }
  const client = postgres(url, {
    prepare: false,
    max: process.env.NODE_ENV === "production" ? 5 : 3,
    idle_timeout: 20,
    connect_timeout: 15,
  });
  return drizzle({ client, schema });
}

/** Returns the shared Drizzle instance, creating it on first use. */
export function getDb(): Database {
  if (globalForDb.__pakkaDb) return globalForDb.__pakkaDb;
  const instance = createDb();
  // Reuse one pool across hot reloads in dev and across invocations in a warm lambda.
  globalForDb.__pakkaDb = instance;
  return instance;
}

/**
 * Lazy Drizzle handle. Importing this module never touches the network or env;
 * the client is created on first property access (i.e. the first query).
 */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const real = getDb();
    const value: unknown = Reflect.get(real, prop, real);
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(real) : value;
  },
});

export { schema };
