"use client";

import {
  mountChartJs,
  type ChartDataTable,
  type ChartEditorSnapshot,
} from "@charto/chart-core";
import { useEffect, useRef } from "react";

interface ChartCanvasProps {
  data: ChartDataTable;
  label: string;
  snapshot: ChartEditorSnapshot;
}

export function ChartCanvas({ data, label, snapshot }: ChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const chart = mountChartJs(canvas, snapshot, data);
    return () => chart.destroy();
  }, [data, snapshot]);

  return (
    <canvas
      aria-label={label}
      className="chart-migration-canvas"
      ref={canvasRef}
      role="img"
    />
  );
}
