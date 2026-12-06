import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  // Already signed in: go straight to the dashboard.
  if (await getCurrentUser()) redirect("/app");
  return <LoginForm />;
}
