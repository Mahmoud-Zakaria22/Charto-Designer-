import Link from "next/link";

import styles from "@/app/(public)/landing.module.css";
import { BrandLogo } from "@/components/ui/charto";

export function SiteHeader() {
  return (
    <header className={styles.siteHeader}>
      <Link
        aria-label="Charto Designer home"
        className={styles.brandLink}
        href="/"
      >
        <BrandLogo size="md" />
      </Link>
      <nav aria-label="Primary navigation" className={styles.primaryNav}>
        <a href="#how-it-works">How it works</a>
        <a href="#brand-ready">Brand-ready</a>
        <a href="#presentation-ready">For presentations</a>
      </nav>
      <div className={styles.headerActions}>
        <Link className={styles.loginLink} href="/login">
          Log in
        </Link>
        <Link className={styles.launchLink} href="/login">
          Start creating
        </Link>
      </div>
    </header>
  );
}
