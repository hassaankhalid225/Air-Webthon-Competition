/**
 * Postgres unique violation (SQLSTATE 23505), whether raw from postgres-js or wrapped
 * by Drizzle / a transaction (the original error sits somewhere in the `cause` chain).
 */
export function isUniqueViolation(err: unknown): boolean {
  let current: unknown = err;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    if ((current as { code?: unknown }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
