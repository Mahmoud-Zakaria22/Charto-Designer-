"use client";

import Link from "next/link";
import { useActionState } from "react";

import styles from "@/app/(auth)/auth.module.css";
import { Button, TextInput } from "@/components/ui/charto";
import { loginAction } from "@/features/auth/actions";
import { initialAuthActionState } from "@/features/auth/types";

interface LoginFormProps {
  nextPath: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialAuthActionState,
  );

  return (
    <form action={formAction} className={styles.authForm}>
      <input name="next" type="hidden" value={nextPath} />
      <TextInput
        autoComplete="email"
        error={state.fieldErrors?.email}
        label="Email address"
        name="email"
        placeholder="you@company.com"
        required
        type="email"
      />
      <div className={styles.passwordField}>
        <TextInput
          autoComplete="current-password"
          error={state.fieldErrors?.password}
          label="Password"
          name="password"
          placeholder="Enter your password"
          required
          type="password"
        />
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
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
        Sign in securely
      </Button>
      <p className={styles.formFootnote}>
        Your session is verified on the server before protected content loads.
      </p>
    </form>
  );
}
