import Link from "next/link";

import { HeroChartShowcase } from "@/components/marketing/hero-chart-showcase";
import { SiteHeader } from "@/components/marketing/site-header";
import { BrandLogo } from "@/components/ui/charto";

import styles from "./landing.module.css";

const benefits = [
  {
    icon: "↗",
    title: "Animated charts",
    description: "Motion that makes numbers feel clear.",
  },
  {
    icon: "◆",
    title: "Brand-ready visuals",
    description: "Colors and polish stay consistent.",
  },
  {
    icon: "▣",
    title: "Built for presentations",
    description: "Export clean visuals for slides.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section aria-labelledby="hero-title" className={styles.hero}>
          <div className={styles.heroAura} />
          <div className={styles.heroCopy}>
            <div className={styles.badge}>
              <span aria-hidden="true" />
              Charto Designer
            </div>
            <h1 id="hero-title">
              Design less.
              <br />
              <span>Impress more.</span>
            </h1>
            <p className={styles.lead}>
              Create animated, <strong>presentation-ready</strong> charts in
              seconds, beautifully branded and built to tell your story.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryCta} href="/login">
                <span>Start creating</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a className={styles.secondaryCta} href="#how-it-works">
                <span aria-hidden="true">▶</span>
                See how it works
              </a>
            </div>
            <div className={styles.benefitGrid}>
              {benefits.map((benefit) => (
                <article className={styles.benefitCard} key={benefit.title}>
                  <span aria-hidden="true" className={styles.benefitIcon}>
                    {benefit.icon}
                  </span>
                  <div>
                    <h2>{benefit.title}</h2>
                    <p>{benefit.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <div className={styles.heroVisual}>
            <HeroChartShowcase />
          </div>
        </section>

        <section
          aria-labelledby="workflow-title"
          className={styles.workflow}
          id="how-it-works"
        >
          <div className={styles.workflowIntro}>
            <span className="charto-eyebrow">A clearer path to impact</span>
            <h2 id="workflow-title">From raw numbers to a confident story.</h2>
            <p>
              Charto keeps the workflow focused: bring your data, apply your
              identity, and shape a chart that is ready to present.
            </p>
          </div>
          <ol className={styles.workflowSteps}>
            <li>
              <span>01</span>
              <strong>Bring your data</strong>
              <p>Start with spreadsheet data and a clear communication goal.</p>
            </li>
            <li id="brand-ready">
              <span>02</span>
              <strong>Stay on brand</strong>
              <p>
                Build with a consistent palette and polished visual language.
              </p>
            </li>
            <li id="presentation-ready">
              <span>03</span>
              <strong>Tell the story</strong>
              <p>
                Move from chart to presentation without losing visual quality.
              </p>
            </li>
          </ol>
          <div className={styles.workflowFooter}>
            <BrandLogo size="sm" />
            <Link href="/login">Continue to secure sign in →</Link>
          </div>
        </section>
      </main>
    </>
  );
}
