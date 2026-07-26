import styles from "./auth.module.css";
import { LoadingState } from "@/components/ui/charto";

export default function AuthLoading() {
  return (
    <main className={styles.authLoading}>
      <LoadingState label="Loading secure sign in" lines={4} />
    </main>
  );
}
