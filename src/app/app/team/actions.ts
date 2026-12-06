"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { requireUser } from "@/lib/auth/session";
import { isUniqueViolation } from "@/lib/db-errors";
import { noticeHref } from "@/lib/notices";
import { isUuid } from "@/lib/orders";
import { can } from "@/lib/permissions";
import { fieldErrorsOf, formToObject, teamMemberSchema } from "@/lib/validation";

export type TeamActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  /** Set when a staff login was just created, so the form can show the credentials once. */
  added?: { name: string; email: string };
};

const GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment.";
const NOT_OWNER = "Only the shop owner can manage the team.";

/** Owner adds a staff login (name, email, temporary password) to their shop. */
export async function addStaffAction(_prev: TeamActionState, formData: FormData): Promise<TeamActionState> {
  const user = await requireUser();
  const parsed = teamMemberSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  if (!can(user, "team.manage")) return { ok: false, error: NOT_OWNER };

  const { name, email, password } = parsed.data;
  const emailTaken = {
    ok: false,
    error: "That email is already in use.",
    fieldErrors: { email: ["This email already has a Pakka login. Use a different one."] },
  } satisfies TeamActionState;

  try {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing[0]) return emailTaken;

    const passwordHash = await hashPassword(password);
    await db.insert(users).values({ shopId: user.shop.id, name, email, passwordHash, role: "staff" });
  } catch (err) {
    if (isUniqueViolation(err)) return emailTaken;
    console.error("[team] add staff failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: GENERIC_ERROR };
  }

  revalidatePath("/", "layout");
  // No redirect: the form stays mounted so the owner can still copy the temporary password.
  return { ok: true, added: { name, email } };
}

const removeSchema = z.object({
  userId: z.string().refine(isUuid, "Unknown team member"),
});

/** Owner removes a staff login. The owner and the signed-in user can never be removed. */
export async function removeStaffAction(formData: FormData): Promise<TeamActionState> {
  const user = await requireUser();
  const parsed = removeSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: "That team member could not be found." };
  if (!can(user, "team.manage")) return { ok: false, error: NOT_OWNER };

  const { userId } = parsed.data;
  if (userId === user.id) return { ok: false, error: "You can’t remove yourself." };

  try {
    const rows = await db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.shopId, user.shop.id)))
      .limit(1);
    const target = rows[0];
    if (!target) return { ok: false, error: "That team member was already removed." };
    if (target.role === "owner") return { ok: false, error: "The shop owner can’t be removed." };

    await db
      .delete(users)
      .where(and(eq(users.id, target.id), eq(users.shopId, user.shop.id), eq(users.role, "staff")));
  } catch (err) {
    console.error("[team] remove staff failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: GENERIC_ERROR };
  }

  revalidatePath("/", "layout");
  redirect(noticeHref("/app/team", "staff_removed"));
}
