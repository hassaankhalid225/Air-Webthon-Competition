import type { Role } from "../db/schema";

export type Action =
  | "order.create"
  | "order.update"
  | "order.delete"
  | "team.manage"
  | "revenue.view";

const MATRIX: Record<Action, readonly Role[]> = {
  "order.create": ["owner", "staff"],
  "order.update": ["owner", "staff"],
  "order.delete": ["owner"],
  "team.manage": ["owner"],
  "revenue.view": ["owner"],
};

export function can(user: { role: Role } | null | undefined, action: Action): boolean {
  if (!user) return false;
  return MATRIX[action].includes(user.role);
}
