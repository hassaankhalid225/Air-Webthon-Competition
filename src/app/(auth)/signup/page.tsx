import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create your shop" };

export default async function SignupPage() {
  // Already signed in: go straight to the dashboard.
  if (await getCurrentUser()) redirect("/app");
  return <SignupForm />;
}
