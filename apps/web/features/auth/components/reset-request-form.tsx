"use client";

import Link from "next/link";
import { useActionState } from "react";

import styles from "@/app/(auth)/auth.module.css";
import { Button, TextInput } from "@/components/ui/charto";
import { resetPasswordAction } from "@/features/auth/actions";
import { initialAuthActionState } from "@/features/auth/types";

export function ResetRequestForm() {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    initialAuthActionState,
  );

  return (
    <form action={formAction} className={styles.authForm}>
      <TextInput
        autoComplete="email"
        error={state.fieldErrors?.email}
        hint="We will send a time-limited recovery link."
        label="Email address"
        name="email"
        placeholder="you@company.com"
        required
        type="email"
      />
      {state.message && (
        <p
          aria-live="polite"
          className={
            state.status === "success" ? styles.formSuccess : styles.formError
          }
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      )}
      <Button className={styles.submitButton} loading={pending} type="submit">
        Send secure reset link
      </Button>
      <Link className={styles.backLink} href="/login">
        ← Back to sign in
      </Link>
    </form>
  );
}
