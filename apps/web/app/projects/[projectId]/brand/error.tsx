"use client";

import { Button, ErrorState } from "@/components/ui/charto";

import styles from "./page.module.css";

export default function BrandPackError({ reset }: { reset: () => void }) {
  return (
    <main className={styles.brandPage}>
      <ErrorState
        action={
          <Button onClick={reset} variant="secondary">
            Try again
          </Button>
        }
        description="The saved project identity remains safe. Try reopening it."
        title="We could not open this Brand Pack"
      />
    </main>
  );
}
