"use client";

import { Button, ErrorState } from "@/components/ui/charto";

import styles from "./workspace.module.css";

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className={styles.workspaceState}>
      <ErrorState
        action={
          <Button onClick={reset} variant="secondary">
            Try again
          </Button>
        }
        description="Your projects are still safe. The workspace could not be loaded right now."
        title="We could not open My Co-Workspace"
      />
    </main>
  );
}
