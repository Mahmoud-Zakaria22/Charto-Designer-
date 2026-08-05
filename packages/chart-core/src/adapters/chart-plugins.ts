import type { ChartType, Plugin } from "chart.js";

import { ANALYTICS_RENDERERS } from "./canvas-analytics";
import type {
  CanvasChartPayload,
  CanvasRect,
  CanvasRenderer,
} from "./canvas-core";
import { CREATIVE_RENDERERS } from "./canvas-creative";
import { KPI_RENDERERS } from "./canvas-kpi";
import { CHART_TEXT_FAMILY, formatChartNumber } from "./chart-style";

/**
 * Bounded canvas overlays ported from the audited prototype. Each plugin reads
 * its configuration from the chart instance it decorates, never from the DOM,
 * so the same rendering works in the browser and in export workers.
 */

export interface LollipopOverlayOptions {
  enabled: boolean;
  labelColor: string;
  showLabels: boolean;
  stemColor: string;
}

export interface DumbbellOverlayOptions {
  connectorColor: string;
  enabled: boolean;
}

export interface GaugeCenterOverlayOptions {
  enabled: boolean;
  label: string;
  labelColor: string;
  value: string;
  valueColor: string;
}

export interface CanvasOverlayOptions {
  enabled: boolean;
  hoverable: boolean;
  payload: CanvasChartPayload;
}

type PluginOptionsFor<TType extends ChartType, TOptions> = TOptions & {
  readonly __chartType?: TType;
};

declare module "chart.js" {
  // Registers the Charto overlay option keys so chart options stay type checked.
  interface PluginOptionsByType<TType extends ChartType> {
    chartoCanvas?: PluginOptionsFor<TType, CanvasOverlayOptions>;
    chartoDumbbell?: PluginOptionsFor<TType, DumbbellOverlayOptions>;
    chartoGaugeCenter?: PluginOptionsFor<TType, GaugeCenterOverlayOptions>;
    chartoLollipop?: PluginOptionsFor<TType, LollipopOverlayOptions>;
  }
}

/** Every wave 3 renderer, keyed by chart type. */
export const CANVAS_CHART_RENDERERS: Record<string, CanvasRenderer> = {
  ...ANALYTICS_RENDERERS,
  ...KPI_RENDERERS,
  ...CREATIVE_RENDERERS,
};

/** Hover state per chart instance, kept outside the Chart.js types. */
const canvasHoverState = new WeakMap<
  object,
  { hitboxes: CanvasRect[]; hover: number }
>();

/**
 * Draws the stem and head for a lollipop chart. The underlying dataset is a
 * transparent thin bar, which keeps Chart.js scales, tooltips, and hit testing
 * intact while the visible mark is drawn here.
 */
export const lollipopOverlay: Plugin = {
  afterDatasetsDraw(chart, _args, pluginOptions) {
    const options = pluginOptions as unknown as
      LollipopOverlayOptions | undefined;
    if (!options?.enabled) return;
    const meta = chart.getDatasetMeta(0);
    const context = chart.ctx;
    const baseline =
      chart.scales.x?.getPixelForValue(0) ?? chart.chartArea.left;
    const dataset = chart.data?.datasets?.[0];

    meta.data.forEach((element, index) => {
      const rawValue = dataset?.data?.[index];
      if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) return;
      const point = element.getProps(["x", "y"], true);
      const color = String(
        dataset?.borderColor ?? dataset?.backgroundColor ?? "#014B63",
      );

      context.save();
      context.strokeStyle = options.stemColor;
      context.lineWidth = 3;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(baseline, point.y);
      context.lineTo(point.x, point.y);
      context.stroke();

      context.fillStyle = color;
      context.beginPath();
      context.arc(point.x, point.y, 7, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(255,255,255,.9)";
      context.lineWidth = 2;
      context.stroke();

      if (options.showLabels) {
        context.fillStyle = options.labelColor;
        context.font = `800 12px ${CHART_TEXT_FAMILY}`;
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.fillText(formatChartNumber(rawValue), point.x + 13, point.y);
      }
      context.restore();
    });
  },
  id: "chartoLollipop",
};

/** Connects the paired start and end points of a dumbbell / range chart. */
export const dumbbellOverlay: Plugin = {
  beforeDatasetsDraw(chart, _args, pluginOptions) {
    const options = pluginOptions as unknown as
      DumbbellOverlayOptions | undefined;
    if (!options?.enabled) return;
    const start = chart.getDatasetMeta(0);
    const end = chart.getDatasetMeta(1);
    if (!end) return;
    const context = chart.ctx;

    start.data.forEach((from, index) => {
      const to = end.data[index];
      if (!to) return;
      const a = from.getProps(["x", "y"], true);
      const b = to.getProps(["x", "y"], true);
      context.save();
      context.strokeStyle = options.connectorColor;
      context.lineWidth = 2.5;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.stroke();
      context.restore();
    });
  },
  id: "chartoDumbbell",
};

/** Writes the headline value inside a semi donut gauge or thin executive ring. */
export const gaugeCenterOverlay: Plugin = {
  afterDraw(chart, _args, pluginOptions) {
    const options = pluginOptions as unknown as
      GaugeCenterOverlayOptions | undefined;
    if (!options?.enabled) return;
    const { chartArea, ctx } = chart;
    const x = (chartArea.left + chartArea.right) / 2;
    const y = (chartArea.top + chartArea.bottom) / 2;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = options.valueColor;
    ctx.font = `900 38px ${CHART_TEXT_FAMILY}`;
    ctx.fillText(options.value, x, y);
    ctx.fillStyle = options.labelColor;
    ctx.font = `800 14px ${CHART_TEXT_FAMILY}`;
    ctx.fillText(options.label, x, y + 30);
    ctx.restore();
  },
  id: "chartoGaugeCenter",
};

/**
 * Hosts every wave 3 renderer. The underlying Chart.js chart is a transparent
 * scaffold, so this overlay owns the whole reserved plot area, resolves its own
 * hover hit boxes, and never reaches outside `chartArea`.
 */
export const canvasChartOverlay: Plugin = {
  afterDraw(chart, _args, pluginOptions) {
    const options = pluginOptions as unknown as
      CanvasOverlayOptions | undefined;
    if (!options?.enabled) return;
    const renderer = CANVAS_CHART_RENDERERS[options.payload.chartType];
    const { chartArea, ctx } = chart;
    if (!renderer || !chartArea) return;

    const width = chartArea.right - chartArea.left;
    const height = chartArea.bottom - chartArea.top;
    if (width <= 0 || height <= 0) return;

    const state = canvasHoverState.get(chart) ?? { hitboxes: [], hover: -1 };
    const hitboxes: CanvasRect[] = [];

    ctx.save();
    ctx.beginPath();
    ctx.rect(chartArea.left, chartArea.top, width, height);
    ctx.clip();
    ctx.clearRect(chartArea.left, chartArea.top, width, height);
    ctx.textBaseline = "alphabetic";
    try {
      renderer({
        area: {
          bottom: chartArea.bottom,
          left: chartArea.left,
          right: chartArea.right,
          top: chartArea.top,
        },
        centerX: (chartArea.left + chartArea.right) / 2,
        centerY: (chartArea.top + chartArea.bottom) / 2,
        ctx,
        height,
        hitboxes,
        hover: state.hover,
        max: Math.max(...options.payload.values, 1),
        payload: options.payload,
        width,
      });
    } finally {
      ctx.restore();
    }
    canvasHoverState.set(chart, { hitboxes, hover: state.hover });
  },
  afterEvent(chart, args, pluginOptions) {
    const options = pluginOptions as unknown as
      CanvasOverlayOptions | undefined;
    if (!options?.enabled || !options.hoverable) return;
    const state = canvasHoverState.get(chart);
    if (!state) return;
    const { x, y } = args.event;
    if (x === null || y === null) return;
    const hit = state.hitboxes.findIndex(
      (box) =>
        x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h,
    );
    if (state.hover !== hit) {
      canvasHoverState.set(chart, { hitboxes: state.hitboxes, hover: hit });
      chart.draw();
    }
    chart.canvas.style.cursor = hit >= 0 ? "pointer" : "";
  },
  id: "chartoCanvas",
};

export const CHART_OVERLAY_PLUGINS: Plugin[] = [
  lollipopOverlay,
  dumbbellOverlay,
  gaugeCenterOverlay,
  canvasChartOverlay,
];
