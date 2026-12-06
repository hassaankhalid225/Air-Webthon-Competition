/**
 * Normalises a Pakistani mobile number to "03XXXXXXXXX".
 * Accepts 03xx-xxxxxxx, 3xxxxxxxxx, +92 3xx..., 0092 3xx..., with spaces/dashes/dots/brackets.
 * Returns null if it is not a valid PK mobile number.
 */
export function normalisePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  digits = digits.replace(/\+/g, "");

  if (digits.startsWith("0092")) digits = digits.slice(4);
  else if (digits.startsWith("92") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);

  if (/^3\d{9}$/.test(digits)) return `0${digits}`;
  return null;
}

export function isValidPhone(input: string | null | undefined): boolean {
  return normalisePhone(input) !== null;
}

/** "03214567890" -> "923214567890" (wa.me format). Returns null if invalid. */
export function toInternational(input: string | null | undefined): string | null {
  const local = normalisePhone(input);
  return local ? `92${local.slice(1)}` : null;
}

/** "03214567890" -> "0321-4567890" for display. Falls back to the input. */
export function formatPhone(input: string): string {
  const local = normalisePhone(input);
  return local ? `${local.slice(0, 4)}-${local.slice(4)}` : input;
}
