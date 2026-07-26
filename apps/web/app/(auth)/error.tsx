"use client";

import styles from "./auth.module.css";
import { Button, ErrorState } from "@/components/ui/charto";

interface AuthErrorProps {
  reset: () => void;
}

export default function AuthError({ reset }: AuthErrorProps) {
  return (
    <main className={styles.authLoading}>
      <ErrorState
        action={<Button onClick={reset}>Try again</Button>}
        description="The secure sign-in experience could not be loaded."
        title="Something interrupted sign in"
      />
    </main>
  );
}
