"use client";

import { useActionState } from "react";

import styles from "@/app/(auth)/auth.module.css";
import { Button, TextInput } from "@/components/ui/charto";
import { updatePasswordAction } from "@/features/auth/actions";
import { initialAuthActionState } from "@/features/auth/types";

export function UpdatePasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePasswordAction,
    initialAuthActionState,
  );

  return (
    <form action={formAction} className={styles.authForm}>
      <TextInput
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="Use 10+ characters with a number and special character."
        label="New password"
        name="password"
        required
        type="password"
      />
      <TextInput
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
        label="Confirm password"
        name="confirmPassword"
        required
        type="password"
      />
      {state.message && (
        <p aria-live="polite" className={styles.formError} role="alert">
          {state.message}
        </p>
      )}
      <Button className={styles.submitButton} loading={pending} type="submit">
        Update password
      </Button>
    </form>
  );
}
