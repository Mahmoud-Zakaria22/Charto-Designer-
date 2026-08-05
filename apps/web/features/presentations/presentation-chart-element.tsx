"use client";

import {
  mountChartJs,
  type ChartDataTable,
  type ChartEditorSnapshot,
} from "@charto/chart-core";
import { useEffect, useRef } from "react";

import styles from "./presentation-workspace.module.css";

/** A saved chart version resolved to its live specification and bound data rows. */
export interface ResolvedPresentationChart {
  data: ChartDataTable;
  snapshot: ChartEditorSnapshot;
}

interface PresentationChartElementProps {
  chart: ResolvedPresentationChart | undefined;
}

/**
 * Renders a presentation's chart element as a real, live chart bound to its
 * `chartVersionId` — not a flattened image — using the same public
 * `mountChartJs` lifecycle adapter `ChartCanvas` wraps for the chart editor.
 * `chart` is undefined when the caller hasn't resolved (or couldn't resolve,
 * e.g. an archived chart) the referenced version; that state is shown
 * explicitly rather than silently rendering nothing.
 *
 * Renders a bare canvas rather than reusing `ChartCanvas` directly: this
 * canvas sits inside a slide element that already carries the accessible
 * name and `role="button"` (for drag/resize), so it must stay presentational
 * — `ChartCanvas`'s own `role="img"`/label would otherwise duplicate it.
 */
export function PresentationChartElement({
  chart,
}: PresentationChartElementProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !chart) return;
    const handle = mountChartJs(canvas, chart.snapshot, chart.data);
    return () => handle.destroy();
  }, [chart]);

  if (!chart) {
    return (
      <span className={styles.chartUnavailable}>
        Chart unavailable — the referenced version may have been archived.
      </span>
    );
  }
  return (
    <canvas
      aria-hidden="true"
      className={styles.chartCanvasHost}
      ref={canvasRef}
    />
  );
}
