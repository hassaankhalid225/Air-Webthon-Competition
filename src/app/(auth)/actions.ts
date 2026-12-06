"use server";

import { eq, like } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { fieldErrorsOf, formToObject, loginSchema, signupSchema } from "@/lib/validation";

export type AuthState = { error?: string; fieldErrors?: Record<string, string[]> };

const GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment.";

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { error: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { email, password } = parsed.data;

  let userId: string | null = null;
  try {
    const rows = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    const user = rows[0];
    const ok = await verifyPassword(password, user?.passwordHash);
    if (!user || !ok) return { error: "Email or password is incorrect." };
    userId = user.id;
    await createSession(userId);
  } catch (err) {
    console.error("[auth] login failed:", err instanceof Error ? err.message : err);
    return { error: GENERIC_ERROR };
  }
  redirect("/app");
}

function slugify(input: string): string {
  const base = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "shop";
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = await db
    .select({ slug: shops.slug })
    .from(shops)
    .where(like(shops.slug, `${base}%`));
  const set = new Set(taken.map((t) => t.slug));
  if (!set.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!set.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const code = (err as { code?: unknown }).code;
  const causeCode = (err as { cause?: { code?: unknown } }).cause?.code;
  return code === "23505" || causeCode === "23505";
}

export async function signupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { error: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { name, email, password, shopName, city } = parsed.data;

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing[0]) {
      return {
        error: "An account with this email already exists.",
        fieldErrors: { email: ["This email is already registered. Try logging in."] },
      };
    }

    const passwordHash = await hashPassword(password);
    const slug = await uniqueSlug(shopName);

    const userId = await db.transaction(async (tx) => {
      const [shop] = await tx
        .insert(shops)
        .values({ name: shopName, slug, city })
        .returning({ id: shops.id });
      const [owner] = await tx
        .insert(users)
        .values({ shopId: shop.id, name, email, passwordHash, role: "owner" })
        .returning({ id: users.id });
      return owner.id;
    });

    await createSession(userId);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return {
        error: "That email or shop name was just taken. Please try again.",
        fieldErrors: { email: ["This email may already be registered."] },
      };
    }
    console.error("[auth] signup failed:", err instanceof Error ? err.message : err);
    return { error: GENERIC_ERROR };
  }
  redirect("/app");
}
