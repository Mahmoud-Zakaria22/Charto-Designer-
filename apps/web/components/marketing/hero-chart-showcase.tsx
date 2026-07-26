import styles from "@/app/(public)/landing.module.css";

export function HeroChartShowcase() {
  return (
    <div
      aria-label="Animated circular chart showing Charto brand colors, motion, and presentation export readiness"
      className={styles.chartScene}
      role="img"
    >
      <span
        aria-hidden="true"
        className={`${styles.spark} ${styles.sparkOne}`}
      />
      <span
        aria-hidden="true"
        className={`${styles.spark} ${styles.sparkTwo}`}
      />
      <span
        aria-hidden="true"
        className={`${styles.spark} ${styles.sparkThree}`}
      />
      <div aria-hidden="true" className={styles.chartHalo} />
      <div aria-hidden="true" className={styles.chartOrbit}>
        {Array.from({ length: 8 }, (_, index) => (
          <span className={styles.orbitTick} key={index} />
        ))}
      </div>
      <div aria-hidden="true" className={styles.chartShowcase}>
        <div className={styles.donut}>
          <div className={styles.donutCore}>
            <div className={styles.chartToggle}>
              <span className={styles.chartMonogram}>C</span>
            </div>
            <div className={styles.miniBars}>
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
        <span className={`${styles.orbitLabel} ${styles.orbitLabelBrand}`}>
          Brand
        </span>
        <span className={`${styles.orbitLabel} ${styles.orbitLabelMotion}`}>
          Motion
        </span>
      </div>
      <div className={`${styles.metricCard} ${styles.metricReady}`}>
        <strong>94%</strong>
        <span>Ready</span>
      </div>
      <div className={`${styles.metricCard} ${styles.metricColors}`}>
        <strong>6</strong>
        <span>Colors</span>
      </div>
      <div className={`${styles.metricCard} ${styles.metricExport}`}>
        <strong>PPT</strong>
        <span>Export</span>
      </div>
      <div className={styles.analyticsPill}>Powered by Analytics team</div>
    </div>
  );
}
