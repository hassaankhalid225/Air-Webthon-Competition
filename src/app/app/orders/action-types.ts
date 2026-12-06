/** Result shape every order server action returns (never thrown for expected failures). */
export type OrderActionResult =
  | { ok: true; message: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
      /** Submitted values, so a form can keep what the seller typed after an error. */
      values?: Record<string, string>;
    };

export type OrderActionState = OrderActionResult | null;
