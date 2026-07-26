import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form";
import { getOptionalIdentity } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Choose a new password",
};

export default async function UpdatePasswordPage() {
  const identity = await getOptionalIdentity();
  if (!identity) redirect("/forgot-password");

  return (
    <AuthShell
      description="Create a strong new password for your Charto Designer account."
      eyebrow="Secure recovery"
      title="Choose a new password."
    >
      <UpdatePasswordForm />
    </AuthShell>
  );
}
