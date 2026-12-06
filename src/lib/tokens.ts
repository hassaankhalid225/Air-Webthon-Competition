import { randomBytes } from "node:crypto";

/** Unguessable URL-safe token for the public /c/[token] confirmation page. */
export function newConfirmToken(): string {
  return randomBytes(18).toString("base64url");
}
