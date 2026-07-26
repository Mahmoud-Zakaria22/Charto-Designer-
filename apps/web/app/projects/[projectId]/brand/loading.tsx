import { LoadingState } from "@/components/ui/charto";

import styles from "./page.module.css";

export default function BrandPackLoading() {
  return (
    <main className={styles.brandPage}>
      <LoadingState label="Opening the latest project Brand Pack" lines={5} />
    </main>
  );
}
