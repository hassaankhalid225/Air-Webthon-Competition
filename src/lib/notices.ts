/**
 * Post-redirect notices. Actions redirect with a short code (`?notice=order_saved&ref=PK-1042`)
 * and the page maps it to fixed copy, so a crafted link can never show attacker-written text
 * inside the app. Unknown codes and malformed refs render nothing.
 */

export type NoticeCode = "order_saved" | "order_deleted" | "staff_removed";

type NoticeDef = {
  tone: "success" | "error";
  /** Validates the optional ref param; when set and the ref fails it, nothing shows. */
  ref?: RegExp;
  text: (ref: string | null) => string;
};

const ORDER_CODE = /^PK-\d{1,9}$/;

const NOTICES: Record<NoticeCode, NoticeDef> = {
  order_saved: {
    tone: "success",
    ref: ORDER_CODE,
    text: (ref) => `Order ${ref} saved. Send the confirm link on WhatsApp next.`,
  },
  order_deleted: {
    tone: "success",
    ref: ORDER_CODE,
    text: (ref) => `Order ${ref} deleted.`,
  },
  staff_removed: {
    tone: "success",
    text: () => "Staff member removed. They can no longer log in to your shop.",
  },
};

/** Builds `path?notice=code[&ref=...]`. */
export function noticeHref(path: string, code: NoticeCode, ref?: string): string {
  const qs = new URLSearchParams({ notice: code });
  if (ref) qs.set("ref", ref);
  return `${path}?${qs.toString()}`;
}

/** Resolves URL params to fixed copy; null for anything unknown or malformed. */
export function resolveNotice(
  code: string | null,
  ref: string | null,
): { tone: "success" | "error"; message: string } | null {
  if (!code || !Object.prototype.hasOwnProperty.call(NOTICES, code)) return null;
  const def = NOTICES[code as NoticeCode];
  if (def.ref) {
    if (!ref || !def.ref.test(ref)) return null;
    return { tone: def.tone, message: def.text(ref) };
  }
  return { tone: def.tone, message: def.text(null) };
}
