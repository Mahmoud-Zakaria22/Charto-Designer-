import { mountChartJsInternal } from "./chartjs-internal";
import type {
  ChartDataTable,
  ChartEditorSnapshot,
  ChartRenderHandle,
} from "../types";

/**
 * The public adapter exposes lifecycle only. Raw Chart.js configuration stays
 * private to `chartjs-internal.ts` and cannot enter saved editor state.
 */
export function mountChartJs(
  canvas: HTMLCanvasElement,
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): ChartRenderHandle {
  const chart = mountChartJsInternal(canvas, snapshot, data);
  return {
    destroy: () => chart.destroy(),
    resize: () => chart.resize(),
  };
}
