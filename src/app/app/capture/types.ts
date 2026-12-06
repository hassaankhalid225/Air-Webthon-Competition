import type { ParsedOrder } from "@/lib/parse-chat";

export type { ParsedOrder };

export type FieldErrors = Record<string, string[]>;

export type ParseChatResult =
  | { ok: true; parsed: ParsedOrder }
  | { ok: false; error: string };

export type CustomerLookup =
  | { ok: true; found: false; phone: string | null }
  | {
      ok: true;
      found: true;
      phone: string;
      name: string;
      city: string;
      address: string;
      previousOrders: number;
      returned: number;
      delivered: number;
    }
  | { ok: false; error: string };

export type CreateOrderState = {
  ok: boolean;
  error?: string;
  fieldErrors?: FieldErrors;
};
