import { LoadingState } from "@/components/ui/charto";

import styles from "./project.module.css";

export default function ProjectLoading() {
  return (
    <main className={styles.projectState}>
      <LoadingState
        label="Confirming access and restoring the latest project checkpoint"
        lines={4}
      />
    </main>
  );
}
