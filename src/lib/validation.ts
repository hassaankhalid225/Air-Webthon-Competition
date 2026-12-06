import { z } from "zod";
import { normalisePhone } from "./phone";

const trimmed = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254));

export const passwordSchema = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long");

/** PK mobile, normalised to "03XXXXXXXXX". */
export const phoneSchema = z
  .string({ error: "Phone is required" })
  .trim()
  .transform((value, ctx) => {
    const n = normalisePhone(value);
    if (!n) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid Pakistani mobile, e.g. 0321-4567890",
      });
      return z.NEVER;
    }
    return n;
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Password is required" }).min(1, "Password is required").max(128),
});

export const signupSchema = z.object({
  name: trimmed("Your name", 2, 80),
  email: emailSchema,
  password: passwordSchema,
  shopName: trimmed("Shop name", 2, 80),
  city: trimmed("City", 2, 60),
});

const intIn = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min.toLocaleString("en-US")}`)
    .max(max, `${label} must be at most ${max.toLocaleString("en-US")}`);

export const orderItemSchema = z.object({
  name: trimmed("Item name", 1, 120),
  qty: intIn("Quantity", 1, 99),
  price: intIn("Price", 1, 1_000_000),
});

/** Highest order total (PKR) one order may carry; keeps totals well inside Postgres int4. */
export const MAX_ORDER_TOTAL = 10_000_000;

export const orderFormSchema = z.object({
  customerName: trimmed("Customer name", 2, 80),
  phone: phoneSchema,
  city: trimmed("City", 2, 60),
  address: trimmed("Address", 10, 300),
  items: z.array(orderItemSchema).min(1, "Add at least one item").max(30, "Too many items"),
  deliveryFee: intIn("Delivery fee", 0, 5000).default(0),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be at most 1000 characters")
    .optional()
    .transform((v) => (v ? v : undefined)),
  rawChat: z
    .string()
    .max(10_000)
    .optional()
    .transform((v) => (v && v.trim() ? v : undefined)),
  source: z.enum(["chat", "manual"]).default("manual"),
}).superRefine((data, ctx) => {
  const subtotal = data.items.reduce((sum, item) => sum + item.qty * item.price, 0);
  if (subtotal + data.deliveryFee > MAX_ORDER_TOTAL) {
    ctx.addIssue({
      code: "custom",
      path: ["items"],
      message: `Order total can be at most Rs ${MAX_ORDER_TOTAL.toLocaleString("en-US")}. Split a bulk order into smaller ones.`,
    });
  }
});

export type OrderFormInput = z.input<typeof orderFormSchema>;
export type OrderFormData = z.output<typeof orderFormSchema>;
export type OrderItemInput = z.output<typeof orderItemSchema>;

/** Customer fixing their own address from the public /c/[token] page. */
export const addressUpdateSchema = z.object({
  city: trimmed("City", 2, 60),
  address: trimmed("Address", 10, 300),
});

export const teamMemberSchema = z.object({
  name: trimmed("Name", 2, 80),
  email: emailSchema,
  password: passwordSchema,
});

export type LoginInput = z.output<typeof loginSchema>;
export type SignupInput = z.output<typeof signupSchema>;
export type TeamMemberInput = z.output<typeof teamMemberSchema>;

/** Field error map in the shape server actions return. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.map(String).join(".") : "_form";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** FormData -> plain object (string fields only). */
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string" && !(k in out)) out[k] = v;
  }
  return out;
}

/**
 * Reads an order form from FormData. Items can be sent either as a JSON string
 * field `items` or as repeated `itemName` / `itemQty` / `itemPrice` fields.
 */
export function orderFormFromFormData(formData: FormData): Record<string, unknown> {
  const base: Record<string, unknown> = formToObject(formData);
  let items: unknown = [];
  const rawItems = formData.get("items");
  if (typeof rawItems === "string" && rawItems.trim()) {
    try {
      items = JSON.parse(rawItems) as unknown;
    } catch {
      items = [];
    }
  } else {
    const names = formData.getAll("itemName").map(String);
    const qtys = formData.getAll("itemQty").map(String);
    const prices = formData.getAll("itemPrice").map(String);
    items = names
      .map((name, i) => ({ name, qty: qtys[i] ?? "1", price: prices[i] ?? "" }))
      .filter((it) => it.name.trim() !== "" || it.price.trim() !== "");
  }
  base.items = items;
  return base;
}
