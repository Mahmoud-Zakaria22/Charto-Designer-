import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNextPath } from "@/lib/auth/routes";
import { getOptionalIdentity } from "@/lib/auth/session";

import styles from "../auth.module.css";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Securely sign in to your Charto Designer workspace.",
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const identity = await getOptionalIdentity();
  if (identity) redirect("/workspace");

  const params = await searchParams;
  const next = safeNextPath(
    typeof params.next === "string" ? params.next : undefined,
  );
  const resetComplete = params.reset === "complete";
  const configurationMissing =
    params.reason === "configuration" || params.error === "configuration";
  const callbackError =
    typeof params.error === "string" && !configurationMissing;

  return (
    <AuthShell
      description="Use your work email and password to continue to My Co-Workspace."
      eyebrow="Welcome back"
      title="Your charts are waiting."
    >
      {resetComplete && (
        <p className={styles.formSuccess} role="status">
          Password updated. Sign in with your new password.
        </p>
      )}
      {configurationMissing && (
        <p className={styles.formError} role="alert">
          Authentication is not configured for this environment.
        </p>
      )}
      {callbackError && (
        <p className={styles.formError} role="alert">
          That secure link is invalid or has expired. Please try again.
        </p>
      )}
      <LoginForm nextPath={next} />
    </AuthShell>
  );
}
