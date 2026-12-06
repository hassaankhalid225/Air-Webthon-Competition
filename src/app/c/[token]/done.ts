/** Outcome shown on /c/[token] after an action redirects back with ?done=. */
export type PublicDone = "confirmed" | "address" | "cancelled" | "locked";

const DONE_VALUES: readonly PublicDone[] = ["confirmed", "address", "cancelled", "locked"];

export function parseDone(value: string | string[] | undefined): PublicDone | null {
  const v = Array.isArray(value) ? value[0] : value;
  return DONE_VALUES.includes(v as PublicDone) ? (v as PublicDone) : null;
}
