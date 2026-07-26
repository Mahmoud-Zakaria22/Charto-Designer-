import { redirect } from "next/navigation";

import { BrandLogo, Button } from "@/components/ui/charto";
import { signOutAction } from "@/features/auth/actions";
import { getOptionalIdentity } from "@/lib/auth/session";

import styles from "./workspace.module.css";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const identity = await getOptionalIdentity();
  if (!identity) redirect("/login?next=/workspace");

  return (
    <main className={styles.workspacePage}>
      <header className={styles.workspaceHeader}>
        <BrandLogo size="md" />
        <form action={signOutAction}>
          <Button type="submit" variant="ghost">
            Sign out
          </Button>
        </form>
      </header>
      <section
        aria-labelledby="workspace-title"
        className={styles.workspaceCard}
      >
        <span className="charto-eyebrow">Secure workspace handoff</span>
        <h1 id="workspace-title">My Co-Workspace</h1>
        <p>
          Authentication is complete and this route is protected. Projects,
          folders, and recent work belong to the next approved phase.
        </p>
        <span className={styles.workspaceIdentity}>
          Signed in as {identity.email ?? identity.userId}
        </span>
      </section>
    </main>
  );
}
