import { LoadingState } from "@/components/ui/charto";
import styles from "./workspace.module.css";

export default function WorkspaceLoading() {
  return (
    <main className={styles.workspacePage}>
      <LoadingState label="Opening My Co-Workspace" lines={4} />
    </main>
  );
}
