import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { ResetRequestForm } from "@/features/auth/components/reset-request-form";
import { getOptionalIdentity } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Request a secure Charto Designer password reset link.",
};

export default async function ForgotPasswordPage() {
  const identity = await getOptionalIdentity();
  if (identity) redirect("/workspace");

  return (
    <AuthShell
      description="Enter your account email. We will send a secure, time-limited recovery link."
      eyebrow="Password recovery"
      title="Let’s get you back in."
    >
      <ResetRequestForm />
    </AuthShell>
  );
}
