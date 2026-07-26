import styles from "@/app/(public)/landing.module.css";

export function HeroChartShowcase() {
  return (
    <div
      aria-label="Animated circular chart showing Charto brand colors, motion, and presentation export readiness"
      className={styles.chartScene}
      data-hero-chart
      role="img"
      tabIndex={0}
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
      <div aria-hidden="true" className={styles.chartShowcase}>
        <div className={styles.chartOrbit} />
        {Array.from({ length: 6 }, (_, index) => (
          <span className={styles.chartLight} key={`light-${index}`} />
        ))}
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
        <div className={styles.interactivePie}>
          {Array.from({ length: 12 }, (_, index) => (
            <span
              className={styles.chartBubble}
              data-hero-bubble
              key={`bubble-${index}`}
            />
          ))}
          <div className={styles.pieSheen} />
          <div className={styles.miniBars}>
            <i />
            <i />
            <i />
            <i />
          </div>
          <span className={`${styles.orbitLabel} ${styles.orbitLabelBrand}`}>
            Brand
          </span>
          <span className={`${styles.orbitLabel} ${styles.orbitLabelMotion}`}>
            Motion
          </span>
          <div className={styles.chartToggle} data-hero-toggle>
            <span className={styles.toggleButton}>C</span>
          </div>
        </div>
      </div>
      <div className={styles.analyticsPill}>Powered by Analytics team</div>
    </div>
  );
}
