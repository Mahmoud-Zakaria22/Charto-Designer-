import Link from "next/link";
import type { ReactNode } from "react";

import styles from "@/app/(auth)/auth.module.css";
import { BrandLogo } from "@/components/ui/charto";

interface AuthShellProps {
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}

export function AuthShell({
  children,
  description,
  eyebrow,
  title,
}: AuthShellProps) {
  return (
    <main className={styles.authPage}>
      <Link
        aria-label="Back to Charto Designer home"
        className={styles.authBrand}
        href="/"
      >
        <BrandLogo size="md" />
      </Link>
      <section className={styles.authStory} aria-label="Charto product promise">
        <div className={styles.storyCopy}>
          <span className={styles.storyEyebrow}>
            <span aria-hidden="true">✦</span>
            Your data. Your brand. Your story.
          </span>
          <h2>Return to work that already feels presentation-ready.</h2>
          <p>
            Keep every chart clear, consistent, and ready for the room where
            decisions happen.
          </p>
        </div>
        <div aria-hidden="true" className={styles.authVisual}>
          <div className={styles.authOrbit} />
          <div className={styles.authDonut} />
          <div className={styles.authMetric}>
            <span>Brand fit</span>
            <strong>94%</strong>
          </div>
          <div className={styles.authBars}>
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className={styles.securityNote}>
          <span aria-hidden="true">⌾</span>
          <div>
            <strong>Secure by design</strong>
            <span>Managed sessions and server-verified access.</span>
          </div>
        </div>
      </section>
      <section aria-labelledby="auth-title" className={styles.authPanel}>
        <div className={styles.panelHeading}>
          <span>{eyebrow}</span>
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>
        </div>
        {children}
      </section>
      <p className={styles.authFooter}>
        © 2026 Charto Designer · Built for confident data stories
      </p>
    </main>
  );
}
