import {
  Chart,
  registerables,
  type ChartConfiguration,
  type ChartOptions,
} from "chart.js";
import { TreemapController, TreemapElement } from "chartjs-chart-treemap";
import ChartDataLabels from "chartjs-plugin-datalabels";

import { getChartPreset } from "../presets";
import type {
  ChartDataTable,
  ChartEditorSnapshot,
  ChartPresentation,
  ChartScalar,
  SupportedChartType,
} from "../types";
import {
  CANVAS_CHART_TYPES,
  HOVERABLE_CANVAS_CHART_TYPES,
  SUPPORTED_CHART_TYPES,
} from "../types";
import type { CanvasChartPayload } from "./canvas-core";
import { CHART_OVERLAY_PLUGINS } from "./chart-plugins";
import type { ChartDensityProfile, GradientContext } from "./chart-style";
import {
  CHART_TEXT_FAMILY,
  axisLabelLimit,
  chartDensityProfile,
  columnGeometry,
  fitLabel,
  formatChartNumber,
  hexToRgba,
  isHorizontalChart,
  isNumericAxisChart,
  isRadialChart,
  labelBadgeStyle,
  labelPlacement,
  paletteColor,
  seriesFill,
  shouldShowPointLabels,
  softAreaGradient,
} from "./chart-style";

let registered = false;

function registerAdapterComponents(): void {
  if (registered) return;
  Chart.register(
    ...registerables,
    ChartDataLabels,
    TreemapController,
    TreemapElement,
    ...CHART_OVERLAY_PLUGINS,
  );
  registered = true;
}

/**
 * Engine-shaped dataset. Chart.js dataset generics cannot express one array
 * that mixes bar, line, and radial members, so datasets are assembled as plain
 * records and the finished configuration is narrowed once in
 * `engineConfiguration`. Nothing in this module writes back to the shared
 * specification, which keeps saved charts engine independent.
 */
type EngineDataset = Record<string, unknown>;

function engineConfiguration(configuration: {
  data: { datasets: EngineDataset[]; labels?: string[] };
  options: ChartOptions;
  type: string;
}): ChartConfiguration {
  return configuration as unknown as ChartConfiguration;
}

function isSupportedChartType(value: string): value is SupportedChartType {
  return SUPPORTED_CHART_TYPES.some((chartType) => chartType === value);
}

function asNumber(value: ChartScalar): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asLabel(value: ChartScalar): string {
  if (value === null) return "—";
  return String(value);
}

function chartGridColor(dark: boolean): string {
  return dark ? "rgba(255,255,255,.12)" : "rgba(120,136,160,.18)";
}

function sumValues(values: ReadonlyArray<number | null>): number {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function formatAxisValue(
  value: string | number,
  format: ChartPresentation["axisNumberFormat"],
): string {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return String(value);
  if (format === "compact") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 1,
      notation: "compact",
    }).format(numeric);
  }
  if (format === "currency") {
    return new Intl.NumberFormat("en-US", {
      currency: "USD",
      maximumFractionDigits: 0,
      style: "currency",
    }).format(numeric);
  }
  if (format === "percent") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
      style: "percent",
    }).format(numeric);
  }
  return formatChartNumber(numeric);
}

interface ChartSeries {
  data: Array<number | null>;
  label: string;
}

interface ChartFrame {
  chartType: SupportedChartType;
  dark: boolean;
  density: ChartDensityProfile;
  gridColor: string;
  labels: string[];
  mutedText: string;
  palette: readonly string[];
  presentation: ChartPresentation | undefined;
  series: ChartSeries[];
  showGrid: boolean;
  showLabels: boolean;
  showLegend: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  textColor: string;
  valueExtent: number;
}

function readFrame(
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): ChartFrame {
  if (data.datasetVersionId !== snapshot.specification.datasetVersionId) {
    throw new Error("Chart data must match the specification dataset version.");
  }

  const chartType = snapshot.specification.chartType;
  if (!isSupportedChartType(chartType)) {
    throw new Error(`Chart.js adapter does not support ${chartType}.`);
  }

  const hiddenRows = new Set(snapshot.visibility.hiddenDataIndices);
  const hiddenParts = new Set(snapshot.visibility.hiddenParts);
  const { x, y } = snapshot.specification.encoding;
  const preset = getChartPreset(snapshot.specification.style.preset);
  const palette = snapshot.specification.style.palette?.length
    ? snapshot.specification.style.palette
    : preset.palette;

  const rawLabels = data.rows.map((row) => asLabel(row[x.field] ?? null));
  const seriesField = snapshot.specification.encoding.series?.field;
  const labels = seriesField ? [...new Set(rawLabels)] : rawLabels;
  const series: ChartSeries[] = seriesField
    ? y.flatMap((encoding, encodingIndex) => {
        const groups = [
          ...new Set(data.rows.map((row) => asLabel(row[seriesField] ?? null))),
        ];
        return groups.map((group) => {
          const values = new Map<string, number | null>();
          data.rows.forEach((row, rowIndex) => {
            if (
              hiddenRows.has(rowIndex) ||
              asLabel(row[seriesField] ?? null) !== group
            ) {
              return;
            }
            const label = rawLabels[rowIndex] ?? "—";
            if (!values.has(label)) {
              values.set(label, asNumber(row[encoding.field] ?? null));
            }
          });
          return {
            data: labels.map((label) => values.get(label) ?? null),
            label:
              y.length === 1
                ? group
                : `${group} · ${encoding.field || `Value ${encodingIndex + 1}`}`,
          };
        });
      })
    : y.map((encoding, index) => ({
        data: data.rows.map((row, rowIndex) =>
          hiddenRows.has(rowIndex)
            ? null
            : asNumber(row[encoding.field] ?? null),
        ),
        label: encoding.field || `Value ${index + 1}`,
      }));

  const valueExtent = series.reduce<number>(
    (extent, entry) =>
      entry.data.reduce<number>(
        (inner, value) => (value === null ? inner : Math.max(inner, value)),
        extent,
      ),
    0,
  );

  return {
    chartType,
    dark: preset.dark,
    density: chartDensityProfile(chartType, labels),
    gridColor: chartGridColor(preset.dark),
    labels,
    mutedText: preset.dark ? "rgba(255,255,255,.72)" : "#6B7890",
    palette,
    presentation: snapshot.presentation,
    series,
    showGrid:
      (snapshot.specification.style.showGrid ?? false) &&
      !hiddenParts.has("grid"),
    showLabels:
      (snapshot.specification.style.showLabels ?? true) &&
      !hiddenParts.has("labels"),
    showLegend:
      (snapshot.specification.style.showLegend ?? false) &&
      !hiddenParts.has("legend"),
    showXAxis: !hiddenParts.has("xAxis"),
    showYAxis: !hiddenParts.has("yAxis"),
    textColor: preset.dark ? "#F6FBFF" : "#26364D",
    valueExtent,
  };
}

/**
 * Shared option baseline ported from the audited prototype: density-aware
 * padding and typography, headroom above the tallest value, truncated ticks,
 * heavy value labels, and the layered tooltip treatment.
 */
function baseOptions(frame: ChartFrame): ChartOptions {
  const {
    chartType,
    dark,
    density,
    gridColor,
    mutedText,
    palette,
    presentation,
    showGrid,
    showLabels,
    showLegend,
    showXAxis,
    showYAxis,
    textColor,
    valueExtent,
  } = frame;
  const horizontal = isHorizontalChart(chartType);
  const placement = labelPlacement(presentation, textColor);
  const badge = labelBadgeStyle(presentation, {
    accent: paletteColor(palette, 1),
    dark,
  });
  const axisNumberFormat = presentation?.axisNumberFormat ?? "standard";
  const percentLabels = ["pie", "doughnut", "polarArea", "rosePie"].includes(
    chartType,
  );

  return {
    animation: { duration: 850, easing: "easeOutQuart" },
    elements: {
      bar: { borderWidth: 0 },
      line: { borderCapStyle: "round", borderJoinStyle: "round" },
      point: { hitRadius: 10, hoverBorderWidth: 4 },
    },
    interaction: { intersect: false, mode: "nearest" },
    layout: {
      padding: {
        bottom:
          (showLegend ? 42 : density.dense ? 28 : 18) + density.bottomPadding,
        left: horizontal ? 24 : density.dense ? 16 : 22,
        right: showLabels && horizontal ? 74 : density.dense ? 24 : 34,
        top: showLabels ? (showLegend ? 30 : 24) : 8,
      },
    },
    maintainAspectRatio: false,
    normalized: true,
    plugins: {
      datalabels: {
        align: placement.align,
        anchor: placement.anchor,
        clamp: true,
        clip: false,
        color: placement.color,
        display:
          showLabels &&
          shouldShowPointLabels(chartType, density.pointCount) &&
          !(showLegend && density.dense),
        font: {
          family: CHART_TEXT_FAMILY,
          size: density.dataLabelFontSize,
          weight: 900,
        },
        formatter: (
          value: unknown,
          context: { dataset: { data: unknown[] } },
        ) => {
          if (!percentLabels) return formatChartNumber(value);
          const total = context.dataset.data.reduce<number>(
            (sum, entry) => sum + (Number(entry) || 0),
            0,
          );
          return total
            ? `${Math.round((Number(value) / total) * 100)}%`
            : formatChartNumber(value);
        },
        offset: showLegend ? 5 : 8,
        ...badge,
      },
      legend: {
        display: showLegend,
        labels: {
          boxHeight: 9,
          boxWidth: 9,
          color: textColor,
          font: { family: CHART_TEXT_FAMILY, size: 11, weight: 800 },
          padding: 16,
          usePointStyle: true,
        },
        position: "bottom",
      },
      tooltip: {
        backgroundColor: dark ? "rgba(7,20,39,.94)" : "rgba(16,32,51,.94)",
        bodyFont: { family: CHART_TEXT_FAMILY, weight: 700 },
        cornerRadius: 14,
        displayColors: true,
        padding: 13,
        titleFont: { family: CHART_TEXT_FAMILY, weight: 900 },
      },
    },
    responsive: true,
    scales: isRadialChart(chartType)
      ? undefined
      : {
          x: {
            display: showXAxis,
            grid: { color: gridColor, display: showGrid },
            stacked: chartType === "stackedBar",
            ticks: {
              autoSkip: true,
              autoSkipPadding: density.veryDense ? 4 : 8,
              callback(
                this: { getLabelForValue?: (value: number) => string },
                value: string | number,
              ) {
                if (isNumericAxisChart(chartType)) {
                  return formatAxisValue(value, axisNumberFormat);
                }
                const label =
                  typeof value === "number" && this.getLabelForValue
                    ? this.getLabelForValue(value)
                    : value;
                return fitLabel(
                  label,
                  axisLabelLimit(density.pointCount, horizontal),
                );
              },
              color: mutedText,
              font: {
                family: CHART_TEXT_FAMILY,
                size: density.tickFontSize,
                weight: 700,
              },
              maxRotation: density.xLabelRotation,
              maxTicksLimit: density.veryDense ? 30 : undefined,
              minRotation: density.xLabelRotation,
            },
          },
          y: {
            beginAtZero: true,
            display: showYAxis,
            grid: { color: gridColor, display: showGrid },
            stacked: chartType === "stackedBar",
            suggestedMax:
              horizontal || valueExtent <= 0
                ? undefined
                : valueExtent * (showLabels ? 1.18 : 1.08),
            ticks: {
              callback: (value: string | number) =>
                formatAxisValue(value, axisNumberFormat),
              color: mutedText,
              font: {
                family: CHART_TEXT_FAMILY,
                size: density.tickFontSize,
                weight: 700,
              },
              maxTicksLimit: 6,
            },
          },
        },
  };
}

function fillFor(
  frame: ChartFrame,
  index: number,
  horizontal = isHorizontalChart(frame.chartType),
): (context: GradientContext) => CanvasGradient | string {
  return seriesFill(frame.palette, index, {
    colorStyle: frame.presentation?.colorStyle ?? "gradient",
    horizontal,
  });
}

/** One gradient per category keeps the reference look for single-measure charts. */
function categoryFill(
  frame: ChartFrame,
): (context: GradientContext) => CanvasGradient | string {
  return (context) => fillFor(frame, context.dataIndex ?? 0)(context);
}

function barDatasets(frame: ChartFrame): EngineDataset[] {
  const geometry = columnGeometry(
    frame.chartType,
    frame.presentation,
    frame.density,
  );
  const single = frame.series.length === 1;
  return frame.series.map((entry, index) => ({
    backgroundColor: single ? categoryFill(frame) : fillFor(frame, index),
    barPercentage: geometry.barPercentage,
    borderRadius: geometry.borderRadius,
    borderSkipped: false,
    borderWidth: 0,
    categoryPercentage: geometry.categoryPercentage,
    data: entry.data,
    label: entry.label,
    maxBarThickness: geometry.maxBarThickness,
  }));
}

function lineDatasets(frame: ChartFrame, fill: boolean): EngineDataset[] {
  const crowded = frame.density.pointCount > 12 || frame.series.length > 3;
  return frame.series.map((entry, index) => ({
    backgroundColor: fill
      ? (context: GradientContext) =>
          softAreaGradient(context, paletteColor(frame.palette, index))
      : hexToRgba(paletteColor(frame.palette, index), 0.12),
    borderColor: paletteColor(frame.palette, index),
    borderWidth: crowded ? 2 : 3,
    cubicInterpolationMode: "monotone",
    data: entry.data,
    fill: fill ? "origin" : false,
    label: entry.label,
    pointBackgroundColor: "#FFFFFF",
    pointBorderColor: paletteColor(frame.palette, index),
    pointBorderWidth: 2,
    pointHoverRadius: crowded ? 6 : 8,
    pointRadius: crowded ? 0 : 4,
    spanGaps: false,
    tension: 0.28,
  }));
}

function derivedPairs(
  frame: ChartFrame,
): Array<{ end: number; start: number }> {
  const first = frame.series[0]?.data ?? [];
  const second = frame.series[1]?.data ?? [];
  return first.map((value, index) => ({
    end: second[index] ?? 0,
    start: value ?? 0,
  }));
}

function stackedBarConfiguration(frame: ChartFrame): ChartConfiguration {
  const horizontal = frame.chartType === "stackedHorizontal";
  const normalize = frame.chartType === "stacked100";
  const geometry = columnGeometry(
    frame.chartType,
    frame.presentation,
    frame.density,
  );
  const radius = Math.min(Math.max(geometry.borderRadius, 0), 18);
  const totals = frame.labels.map((_, index) =>
    Math.max(
      sumValues(frame.series.map((entry) => Math.abs(entry.data[index] ?? 0))),
      1,
    ),
  );
  const lastIndex = frame.series.length - 1;

  const datasets: EngineDataset[] = frame.series.map((entry, index) => {
    const outerStart = index === 0;
    const outerEnd = index === lastIndex;
    const corners = horizontal
      ? {
          bottomLeft: outerStart ? radius : 0,
          bottomRight: outerEnd ? radius : 0,
          topLeft: outerStart ? radius : 0,
          topRight: outerEnd ? radius : 0,
        }
      : {
          bottomLeft: outerStart ? radius : 0,
          bottomRight: outerStart ? radius : 0,
          topLeft: outerEnd ? radius : 0,
          topRight: outerEnd ? radius : 0,
        };
    return {
      backgroundColor: fillFor(frame, index, horizontal),
      barPercentage: Math.min(geometry.barPercentage, 0.9),
      borderRadius: corners,
      borderSkipped: false,
      borderWidth: 0,
      categoryPercentage: 0.72,
      data: entry.data.map((value, rowIndex) => {
        if (value === null) return null;
        if (!normalize) return value;
        return Number(((value / (totals[rowIndex] ?? 1)) * 100).toFixed(1));
      }),
      label: entry.label,
      maxBarThickness: geometry.maxBarThickness,
    };
  });

  const base = baseOptions(frame);
  const valueScale = {
    beginAtZero: true,
    max: normalize ? 100 : undefined,
    stacked: true,
  };

  return engineConfiguration({
    data: { datasets, labels: frame.labels },
    options: {
      ...base,
      indexAxis: horizontal ? "y" : "x",
      plugins: {
        ...base.plugins,
        datalabels: {
          ...base.plugins?.datalabels,
          align: "center",
          anchor: "center",
          color: "#FFFFFF",
          formatter: (value: unknown) =>
            normalize
              ? `${formatChartNumber(value, true)}%`
              : formatChartNumber(value),
        },
      },
      scales: {
        x: {
          ...base.scales?.x,
          ...(horizontal ? valueScale : { stacked: true }),
        },
        y: {
          ...base.scales?.y,
          ...(horizontal ? { stacked: true } : valueScale),
          suggestedMax: undefined,
        },
      },
    },
    type: "bar",
  });
}

function radialConfiguration(frame: ChartFrame): ChartConfiguration {
  const { chartType, dark, labels, palette } = frame;
  const base = baseOptions(frame);
  const values = frame.series[0]?.data ?? [];
  const sliceColors = labels.map((_, index) => paletteColor(palette, index));

  if (chartType === "nestedDonut") {
    const total = sumValues(values) || 1;
    return engineConfiguration({
      data: {
        datasets: values.map((value, index) => ({
          backgroundColor: [
            paletteColor(palette, index),
            dark ? "rgba(255,255,255,.10)" : "rgba(210,220,235,.35)",
          ],
          borderWidth: 0,
          cutout: `${Math.max(30, 88 - index * 11)}%`,
          data: [value ?? 0, Math.max(total - (value ?? 0), 0)],
          label: labels[index] ?? `Slice ${index + 1}`,
          radius: `${Math.max(40, 98 - index * 11)}%`,
        })),
        labels,
      },
      options: {
        ...base,
        plugins: {
          ...base.plugins,
          datalabels: { display: false },
          legend: { ...base.plugins?.legend, display: true, position: "right" },
        },
        scales: undefined,
      },
      type: "doughnut",
    });
  }

  if (chartType === "polarArea" || chartType === "rosePie") {
    return engineConfiguration({
      data: {
        datasets: [
          {
            backgroundColor: sliceColors.map((color) => hexToRgba(color, 0.82)),
            borderColor: "rgba(255,255,255,.85)",
            borderWidth: 3,
            data: values,
            label: frame.series[0]?.label ?? "Value",
          },
        ],
        labels,
      },
      options: {
        ...base,
        scales: {
          r: {
            angleLines: { color: frame.gridColor },
            grid: { color: frame.gridColor, display: frame.showGrid },
            ticks: { display: false },
          },
        },
      },
      type: "polarArea",
    });
  }

  const total = sumValues(values);
  const headline = values[0] ?? 0;
  const gauge = chartType === "semiDonut" || chartType === "thinRing";
  const cutout =
    chartType === "thinRing"
      ? "82%"
      : chartType === "semiDonut"
        ? "68%"
        : chartType === "doughnut"
          ? "64%"
          : undefined;

  return engineConfiguration({
    data: {
      datasets: [
        {
          backgroundColor: sliceColors,
          borderColor: dark ? "#071427" : "#FFFFFF",
          borderWidth: chartType === "thinRing" ? 0 : 3,
          data: values,
          label: frame.series[0]?.label ?? "Value",
        },
      ],
      labels,
    },
    options: {
      ...base,
      ...(cutout ? { cutout } : {}),
      ...(chartType === "semiDonut"
        ? { circumference: 180, rotation: -90 }
        : {}),
      plugins: {
        ...base.plugins,
        ...(gauge
          ? {
              chartoGaugeCenter: {
                enabled: true,
                label: labels[0] ?? "Total",
                labelColor: frame.mutedText,
                value:
                  total > 0
                    ? `${Math.round((headline / total) * 100)}%`
                    : formatChartNumber(headline),
                valueColor: frame.textColor,
              },
            }
          : {}),
      },
      scales: undefined,
    },
    type: chartType === "pie" ? "pie" : "doughnut",
  });
}

function normalCurve(
  points: ReadonlyArray<{ x: number; y: number }>,
): Array<{ x: number; y: number }> {
  if (points.length < 2) return [];
  const total = points.reduce((sum, point) => sum + point.y, 0) || 1;
  const mean =
    points.reduce((sum, point) => sum + point.x * point.y, 0) / total;
  const variance =
    points.reduce((sum, point) => sum + point.y * (point.x - mean) ** 2, 0) /
    total;
  const deviation = Math.sqrt(variance) || 1;
  const xs = points.map((point) => point.x);
  const min = Math.min(...xs);
  const max = Math.max(...xs);
  const peak = Math.max(...points.map((point) => point.y));
  return Array.from({ length: 71 }, (_, index) => {
    const x = min + (index / 70) * (max - min);
    return { x, y: Math.exp(-0.5 * ((x - mean) / deviation) ** 2) * peak };
  });
}

function distributionConfiguration(
  frame: ChartFrame,
  data: ChartDataTable,
  snapshot: ChartEditorSnapshot,
): ChartConfiguration {
  const { chartType } = frame;
  const xField = snapshot.specification.encoding.x.field;
  const hidden = new Set(snapshot.visibility.hiddenDataIndices);
  const points = data.rows
    .flatMap((row, index) => {
      if (hidden.has(index)) return [];
      const x = asNumber(row[xField] ?? null);
      const y = frame.series[0]?.data[index] ?? null;
      if (x === null || y === null) return [];
      return [{ x, y }];
    })
    .sort((left, right) => left.x - right.x);
  const base = baseOptions(frame);
  const showHistogram =
    chartType === "histogram" || chartType === "histogramBell";
  const showCurve =
    chartType === "bell" ||
    chartType === "bellArea" ||
    chartType === "histogramBell";
  const geometry = columnGeometry(chartType, frame.presentation, frame.density);
  const datasets: EngineDataset[] = [];

  if (showHistogram) {
    datasets.push({
      backgroundColor: fillFor(frame, 0, false),
      barPercentage: 0.98,
      borderRadius: Math.min(geometry.borderRadius, 6),
      borderSkipped: false,
      categoryPercentage: 0.98,
      data: points,
      label: frame.series[0]?.label ?? "Frequency",
      order: 2,
      type: "bar",
    });
  }

  if (showCurve) {
    datasets.push({
      backgroundColor:
        chartType === "bellArea"
          ? fillFor(frame, 1, false)
          : hexToRgba(paletteColor(frame.palette, 2), 0.14),
      borderColor: paletteColor(frame.palette, showHistogram ? 2 : 1),
      borderWidth: 3,
      data: normalCurve(points),
      fill: chartType === "bellArea",
      label: "Distribution",
      order: 1,
      pointRadius: 0,
      tension: 0.4,
      type: "line",
    });
  }

  return engineConfiguration({
    data: { datasets },
    options: {
      ...base,
      plugins: { ...base.plugins, datalabels: { display: false } },
      scales: {
        x: { ...base.scales?.x, type: "linear" },
        y: { ...base.scales?.y, type: "linear" },
      } as ChartOptions["scales"],
    },
    type: showHistogram ? "bar" : "line",
  });
}

function isCanvasChartType(chartType: SupportedChartType): boolean {
  return CANVAS_CHART_TYPES.some((entry) => entry === chartType);
}

function canvasPayload(frame: ChartFrame): CanvasChartPayload {
  return {
    barRadius: frame.presentation?.barRadius ?? 12,
    chartType: frame.chartType,
    dark: frame.dark,
    labels: frame.labels,
    matrix: frame.labels.map((_, rowIndex) =>
      frame.series.map((entry) => entry.data[rowIndex] ?? 0),
    ),
    mutedColor: frame.mutedText,
    palette: frame.palette,
    seriesLabels: frame.series.map((entry) => entry.label),
    showLabels: frame.showLabels,
    textColor: frame.textColor,
    values: frame.series[0]?.data.map((value) => Math.max(0, value ?? 0)) ?? [],
  };
}

/**
 * Transparent scaffold that hands the whole reserved plot area to the Charto
 * canvas overlay. Chart.js still owns sizing, animation and device pixel ratio.
 */
function canvasConfiguration(frame: ChartFrame): ChartConfiguration {
  const base = baseOptions(frame);
  return engineConfiguration({
    data: {
      datasets: [
        { backgroundColor: "rgba(0,0,0,0)", borderWidth: 0, data: [0] },
      ],
      labels: [""],
    },
    options: {
      ...base,
      animation: { duration: 900, easing: "easeOutQuart" },
      layout: { padding: { bottom: 10, left: 10, right: 10, top: 10 } },
      plugins: {
        ...base.plugins,
        chartoCanvas: {
          enabled: true,
          hoverable: HOVERABLE_CANVAS_CHART_TYPES.some(
            (entry) => entry === frame.chartType,
          ),
          payload: canvasPayload(frame),
        },
        datalabels: { display: false },
        legend: { display: false },
        tooltip: { enabled: false },
      },
      scales: {
        x: { display: false },
        y: { display: false },
      },
    },
    type: "bar",
  });
}

/** Percentage rings and gauges keep a native doughnut plus a centred headline. */
function progressConfiguration(frame: ChartFrame): ChartConfiguration {
  const base = baseOptions(frame);
  const { chartType, labels, palette } = frame;
  const values = frame.series[0]?.data ?? [];
  const clamp = (value: number | null | undefined) =>
    Math.max(0, Math.min(100, value ?? 0));
  const track = frame.dark ? "rgba(255,255,255,.14)" : "rgba(210,220,235,.32)";

  if (chartType === "multiRing") {
    const rings = values.slice(0, 6);
    return engineConfiguration({
      data: {
        datasets: rings.map((value, index) => ({
          backgroundColor: [paletteColor(palette, index), track],
          borderWidth: 0,
          cutout: `${Math.max(30, 88 - index * 11)}%`,
          data: [clamp(value), 100 - clamp(value)],
          label: labels[index] ?? `Ring ${index + 1}`,
          radius: `${Math.max(40, 98 - index * 11)}%`,
        })),
        labels: labels.slice(0, 6),
      },
      options: {
        ...base,
        plugins: {
          ...base.plugins,
          datalabels: { display: false },
          legend: { ...base.plugins?.legend, display: true, position: "right" },
        },
        scales: undefined,
      },
      type: "doughnut",
    });
  }

  const headline = clamp(values[0]);
  const speedometer = chartType === "gaugeSpeedometer";
  return engineConfiguration({
    data: {
      datasets: [
        {
          backgroundColor: [paletteColor(palette, 1), track],
          borderWidth: 0,
          data: [headline, 100 - headline],
        },
      ],
      labels: ["Complete", "Remaining"],
    },
    options: {
      ...base,
      ...(speedometer
        ? { circumference: 180, cutout: "72%", rotation: -90 }
        : { cutout: "78%" }),
      plugins: {
        ...base.plugins,
        chartoGaugeCenter: {
          enabled: true,
          label: String(labels[0] ?? "Progress"),
          labelColor: frame.mutedText,
          value: `${Math.round(headline)}%`,
          valueColor: frame.textColor,
        },
        datalabels: { display: false },
        legend: { display: false },
      },
      scales: undefined,
    },
    type: "doughnut",
  });
}

export function buildChartJsConfiguration(
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): ChartConfiguration {
  const frame = readFrame(snapshot, data);
  const { chartType, labels, palette } = frame;

  if (isCanvasChartType(chartType)) {
    return canvasConfiguration(frame);
  }

  if (
    chartType === "progressRing" ||
    chartType === "multiRing" ||
    chartType === "gaugeSpeedometer"
  ) {
    return progressConfiguration(frame);
  }

  const base = baseOptions(frame);

  if (
    chartType === "bar" ||
    chartType === "groupedBar" ||
    chartType === "stackedBar"
  ) {
    return engineConfiguration({
      data: { datasets: barDatasets(frame), labels },
      options: base,
      type: "bar",
    });
  }

  if (chartType === "horizontalBar") {
    return engineConfiguration({
      data: { datasets: barDatasets(frame), labels },
      options: {
        ...base,
        indexAxis: "y",
        scales: {
          x: {
            ...base.scales?.x,
            beginAtZero: true,
            suggestedMax:
              frame.valueExtent > 0 ? frame.valueExtent * 1.18 : undefined,
          },
          y: {
            ...base.scales?.y,
            grid: { ...base.scales?.y?.grid, display: false },
          },
        },
      },
      type: "bar",
    });
  }

  if (chartType === "varianceBar" || chartType === "percentChange") {
    const values = derivedPairs(frame).map(({ end, start }) =>
      chartType === "varianceBar"
        ? end - start
        : start === 0
          ? 0
          : Number((((end - start) / Math.abs(start)) * 100).toFixed(1)),
    );
    const geometry = columnGeometry(
      chartType,
      frame.presentation,
      frame.density,
    );
    return engineConfiguration({
      data: {
        datasets: [
          {
            backgroundColor: values.map((value) =>
              hexToRgba(
                value >= 0
                  ? paletteColor(palette, 1)
                  : paletteColor(palette, 3),
                0.88,
              ),
            ),
            barPercentage: geometry.barPercentage,
            borderRadius: geometry.borderRadius,
            borderSkipped: false,
            categoryPercentage: geometry.categoryPercentage,
            data: values,
            label: chartType === "varianceBar" ? "Variance" : "Change (%)",
            maxBarThickness: geometry.maxBarThickness,
          },
        ],
        labels,
      },
      options: {
        ...base,
        plugins: {
          ...base.plugins,
          datalabels: {
            ...base.plugins?.datalabels,
            formatter: (value: unknown) =>
              chartType === "percentChange"
                ? `${formatChartNumber(value, true)}%`
                : formatChartNumber(value),
          },
        },
        scales: {
          x: base.scales?.x,
          y: { ...base.scales?.y, beginAtZero: true, suggestedMax: undefined },
        },
      },
      type: "bar",
    });
  }

  if (chartType === "line" || chartType === "area") {
    return engineConfiguration({
      data: { datasets: lineDatasets(frame, chartType === "area"), labels },
      options: {
        ...base,
        interaction: { intersect: false, mode: "index" },
        plugins: {
          ...base.plugins,
          datalabels: {
            ...base.plugins?.datalabels,
            display:
              frame.showLabels &&
              frame.series.length === 1 &&
              frame.density.pointCount <= 10,
          },
        },
      },
      type: "line",
    });
  }

  if (chartType === "spaghetti") {
    return engineConfiguration({
      data: {
        datasets: frame.series.map((entry, index) => ({
          borderColor: paletteColor(palette, index),
          borderWidth: 2.4,
          data: entry.data,
          fill: false,
          label: entry.label,
          pointHoverRadius: 7,
          pointRadius: frame.density.pointCount > 14 ? 0 : 3,
          tension: 0.28,
        })),
        labels,
      },
      options: {
        ...base,
        interaction: { intersect: false, mode: "index" },
        plugins: {
          ...base.plugins,
          datalabels: { display: false },
          legend: { ...base.plugins?.legend, display: true },
        },
      },
      type: "line",
    });
  }

  if (chartType === "stackedArea") {
    return engineConfiguration({
      data: {
        datasets: frame.series.map((entry, index) => ({
          backgroundColor: hexToRgba(paletteColor(palette, index), 0.55),
          borderColor: paletteColor(palette, index),
          borderWidth: 2,
          data: entry.data,
          fill: true,
          label: entry.label,
          pointRadius: frame.density.pointCount > 14 ? 0 : 3,
          tension: 0.34,
        })),
        labels,
      },
      options: {
        ...base,
        interaction: { intersect: false, mode: "index" },
        plugins: {
          ...base.plugins,
          datalabels: { display: false },
          legend: { ...base.plugins?.legend, display: true },
        },
        scales: {
          x: { ...base.scales?.x, stacked: true },
          y: { ...base.scales?.y, stacked: true, suggestedMax: undefined },
        },
      },
      type: "line",
    });
  }

  if (chartType === "stackedHorizontal" || chartType === "stacked100") {
    return stackedBarConfiguration(frame);
  }

  if (
    isRadialChart(chartType) &&
    chartType !== "radar" &&
    chartType !== "treemap"
  ) {
    return radialConfiguration(frame);
  }

  if (chartType === "radar") {
    const crowded = frame.series.length > 3 || labels.length > 8;
    return engineConfiguration({
      data: {
        datasets: frame.series.map((entry, index) => ({
          backgroundColor: hexToRgba(
            paletteColor(palette, index),
            crowded ? 0.08 : 0.14,
          ),
          borderColor: paletteColor(palette, index),
          borderWidth: crowded ? 1.8 : 2.5,
          data: entry.data,
          label: entry.label,
          pointBackgroundColor: paletteColor(palette, index),
          pointBorderColor: "#FFFFFF",
          pointBorderWidth: 1.5,
          pointHoverRadius: 6,
          pointRadius: crowded ? 2.5 : 4,
        })),
        labels,
      },
      options: {
        ...base,
        layout: {
          padding: {
            bottom: frame.showLegend ? 36 : 24,
            left: 34,
            right: 34,
            top: 24,
          },
        },
        plugins: {
          ...base.plugins,
          datalabels: { display: false },
        },
        scales: {
          r: {
            angleLines: { color: frame.gridColor },
            beginAtZero: true,
            grid: { circular: true, color: frame.gridColor },
            pointLabels: {
              color: frame.textColor,
              font: {
                family: CHART_TEXT_FAMILY,
                size: crowded ? 10 : 12,
                weight: 800,
              },
              padding: 8,
            },
            ticks: { backdropColor: "transparent", display: false },
          },
        },
      },
      type: "radar",
    });
  }

  if (chartType === "scatter" || chartType === "bubble") {
    const xField = snapshot.specification.encoding.x.field;
    const yField = snapshot.specification.encoding.y[0]?.field;
    const sizeField = snapshot.specification.encoding.y[1]?.field;
    const hidden = new Set(snapshot.visibility.hiddenDataIndices);
    const rawPoints = data.rows.flatMap((row, index) => {
      if (hidden.has(index) || !yField) return [];
      const x = asNumber(row[xField] ?? null);
      const y = asNumber(row[yField] ?? null);
      if (x === null || y === null) return [];
      const size = sizeField ? asNumber(row[sizeField] ?? null) : null;
      return [{ size: Math.abs(size ?? y), x, y }];
    });
    const sizes = rawPoints.map((point) => point.size);
    const minimumSize = sizes.length ? Math.min(...sizes) : 0;
    const maximumSize = sizes.length ? Math.max(...sizes) : 1;
    const sizeSpan = maximumSize - minimumSize;
    const points = rawPoints.map((point) =>
      chartType === "bubble"
        ? {
            r:
              sizeSpan <= 0
                ? 12
                : 7 + Math.sqrt((point.size - minimumSize) / sizeSpan) * 15,
            x: point.x,
            y: point.y,
          }
        : { x: point.x, y: point.y },
    );
    const xValues = rawPoints.map((point) => point.x);
    const yValues = rawPoints.map((point) => point.y);
    const xMinimum = xValues.length ? Math.min(...xValues) : 0;
    const xMaximum = xValues.length ? Math.max(...xValues) : 1;
    const yMinimum = yValues.length ? Math.min(...yValues) : 0;
    const yMaximum = yValues.length ? Math.max(...yValues) : 1;
    const xPadding = Math.max((xMaximum - xMinimum) * 0.1, 1);
    const yPadding = Math.max((yMaximum - yMinimum) * 0.1, 1);
    return engineConfiguration({
      data: {
        datasets: [
          {
            backgroundColor: points.map((_point, index) =>
              hexToRgba(paletteColor(palette, index), 0.66),
            ),
            borderColor: points.map((_point, index) =>
              paletteColor(palette, index),
            ),
            borderWidth: 2,
            clip: 12,
            data: points,
            hoverRadius: 3,
            hoverBorderWidth: 3,
            label: yField ?? "Value",
            parsing: false,
            ...(chartType === "scatter" ? { pointRadius: 7 } : {}),
          },
        ],
      },
      options: {
        ...base,
        layout: {
          padding: { bottom: 24, left: 28, right: 28, top: 24 },
        },
        plugins: { ...base.plugins, datalabels: { display: false } },
        scales: {
          x: {
            ...base.scales?.x,
            max: xMaximum + xPadding,
            min: xMinimum - xPadding,
            type: "linear",
          },
          y: {
            ...base.scales?.y,
            max: yMaximum + yPadding,
            min: yMinimum - yPadding,
            suggestedMax: undefined,
            type: "linear",
          },
        } as ChartOptions["scales"],
      },
      type: chartType,
    });
  }

  if (chartType === "combo") {
    const datasets = barDatasets(frame);
    return engineConfiguration({
      data: {
        datasets: datasets.map((dataset, index) =>
          index === 0
            ? { ...dataset, order: 2, yAxisID: "y" }
            : {
                backgroundColor: hexToRgba(
                  paletteColor(palette, index + 1),
                  0.16,
                ),
                borderColor: paletteColor(palette, index + 1),
                borderWidth: 4,
                data: dataset.data,
                fill: false,
                label: dataset.label,
                order: 1,
                pointBackgroundColor: "#FFFFFF",
                pointBorderColor: paletteColor(palette, index + 1),
                pointBorderWidth: 3,
                pointHoverRadius: 9,
                pointRadius: 7,
                tension: 0.48,
                type: "line",
                yAxisID: "y1",
              },
        ),
        labels,
      },
      options: {
        ...base,
        interaction: { intersect: false, mode: "index" },
        plugins: {
          ...base.plugins,
          legend: { ...base.plugins?.legend, position: "top" },
        },
        scales: {
          x: base.scales?.x,
          y: { ...base.scales?.y, beginAtZero: true },
          y1: {
            display: frame.showYAxis && frame.series.length > 1,
            grid: { drawOnChartArea: false },
            position: "right",
            ticks: {
              color: frame.mutedText,
              font: {
                family: CHART_TEXT_FAMILY,
                size: frame.density.tickFontSize,
                weight: 700,
              },
            },
          },
        },
      },
      type: "bar",
    });
  }

  if (chartType === "waterfall") {
    const values = frame.series[0]?.data ?? [];
    let running = 0;
    const ranges = values.map((value, index) => {
      const amount = value ?? 0;
      if (index === 0) {
        running = amount;
        return [0, amount];
      }
      const start = running;
      running += amount;
      return [start, running];
    });
    const geometry = columnGeometry(
      chartType,
      frame.presentation,
      frame.density,
    );
    return engineConfiguration({
      data: {
        datasets: [
          {
            backgroundColor: values.map((value, index) =>
              hexToRgba(
                index === 0
                  ? paletteColor(palette, 0)
                  : (value ?? 0) >= 0
                    ? paletteColor(palette, 2)
                    : paletteColor(palette, 3),
                0.9,
              ),
            ),
            barPercentage: geometry.barPercentage,
            borderRadius: geometry.borderRadius,
            borderSkipped: false,
            categoryPercentage: geometry.categoryPercentage,
            data: ranges,
            label: "Impact",
            maxBarThickness: geometry.maxBarThickness,
          },
        ],
        labels,
      },
      options: {
        ...base,
        plugins: {
          ...base.plugins,
          datalabels: {
            ...base.plugins?.datalabels,
            formatter: (_value: unknown, context: { dataIndex: number }) =>
              formatChartNumber(values[context.dataIndex] ?? 0),
          },
        },
        scales: {
          x: base.scales?.x,
          y: { ...base.scales?.y, suggestedMax: undefined },
        },
      },
      type: "bar",
    });
  }

  if (chartType === "lollipop") {
    const values = frame.series[0]?.data ?? [];
    return engineConfiguration({
      data: {
        datasets: [
          {
            backgroundColor: "rgba(0,0,0,0)",
            barPercentage: 0.08,
            borderColor: paletteColor(palette, 1),
            borderWidth: 0,
            categoryPercentage: 0.86,
            data: values,
            label: frame.series[0]?.label ?? "Value",
          },
        ],
        labels,
      },
      options: {
        ...base,
        indexAxis: "y",
        plugins: {
          ...base.plugins,
          chartoLollipop: {
            enabled: true,
            labelColor: frame.textColor,
            showLabels: frame.showLabels,
            stemColor: hexToRgba(paletteColor(palette, 1), 0.35),
          },
          datalabels: { display: false },
        },
        scales: {
          x: {
            ...base.scales?.x,
            beginAtZero: true,
            suggestedMax:
              frame.valueExtent > 0 ? frame.valueExtent * 1.2 : undefined,
          },
          y: {
            ...base.scales?.y,
            grid: { ...base.scales?.y?.grid, display: false },
          },
        },
      },
      type: "bar",
    });
  }

  if (chartType === "butterfly") {
    const pairs = derivedPairs(frame);
    const extent = Math.max(
      ...pairs.flatMap(({ end, start }) => [Math.abs(start), Math.abs(end)]),
      1,
    );
    const geometry = columnGeometry(
      chartType,
      frame.presentation,
      frame.density,
    );
    const shared = {
      barPercentage: geometry.barPercentage,
      borderRadius: geometry.borderRadius,
      borderSkipped: false,
      categoryPercentage: geometry.categoryPercentage,
      maxBarThickness: geometry.maxBarThickness,
    };
    return engineConfiguration({
      data: {
        datasets: [
          {
            ...shared,
            backgroundColor: hexToRgba(paletteColor(palette, 0), 0.9),
            data: pairs.map(({ start }) => -start),
            label: frame.series[0]?.label ?? "Left",
          },
          {
            ...shared,
            backgroundColor: hexToRgba(paletteColor(palette, 2), 0.9),
            data: pairs.map(({ end }) => end),
            label: frame.series[1]?.label ?? "Right",
          },
        ],
        labels,
      },
      options: {
        ...base,
        indexAxis: "y",
        plugins: {
          ...base.plugins,
          datalabels: {
            ...base.plugins?.datalabels,
            align: (context: { datasetIndex: number }) =>
              context.datasetIndex === 0 ? "left" : "right",
            anchor: "end",
            color: frame.textColor,
            formatter: (value: unknown) =>
              formatChartNumber(Math.abs(Number(value))),
          },
          legend: { ...base.plugins?.legend, display: true, position: "top" },
        },
        scales: {
          x: {
            ...base.scales?.x,
            max: extent * 1.2,
            min: -(extent * 1.2),
            ticks: {
              ...base.scales?.x?.ticks,
              callback: (value: string | number) =>
                formatChartNumber(Math.abs(Number(value))),
            },
          },
          y: base.scales?.y,
        },
      },
      type: "bar",
    });
  }

  if (chartType === "dumbbell") {
    const pairs = derivedPairs(frame);
    const pointStyle = {
      pointBorderColor: "#FFFFFF",
      pointBorderWidth: 2,
      pointHoverRadius: 11,
      pointRadius: 9,
      showLine: false,
      tension: 0,
    };
    return engineConfiguration({
      data: {
        datasets: [
          {
            ...pointStyle,
            backgroundColor: paletteColor(palette, 0),
            borderColor: paletteColor(palette, 0),
            data: pairs.map(({ start }) => start),
            label: frame.series[0]?.label ?? "Start",
          },
          {
            ...pointStyle,
            backgroundColor: paletteColor(palette, 2),
            borderColor: paletteColor(palette, 2),
            data: pairs.map(({ end }) => end),
            label: frame.series[1]?.label ?? "End",
          },
        ],
        labels,
      },
      options: {
        ...base,
        indexAxis: "y",
        plugins: {
          ...base.plugins,
          chartoDumbbell: {
            connectorColor: frame.dark
              ? "rgba(255,255,255,.28)"
              : "rgba(16,32,51,.20)",
            enabled: true,
          },
          legend: { ...base.plugins?.legend, display: true, position: "top" },
        },
        scales: {
          x: { ...base.scales?.x, beginAtZero: true },
          y: base.scales?.y,
        },
      },
      type: "line",
    });
  }

  if (isNumericAxisChart(chartType)) {
    return distributionConfiguration(frame, data, snapshot);
  }

  if (chartType === "treemap") {
    const valueField = snapshot.specification.encoding.y[0]?.field;
    const labelField = snapshot.specification.encoding.x.field;
    const hidden = new Set(snapshot.visibility.hiddenDataIndices);
    const tree = data.rows.flatMap((row, index) => {
      const value = valueField ? asNumber(row[valueField] ?? null) : null;
      if (hidden.has(index) || value === null || value < 0) return [];
      return [{ label: asLabel(row[labelField] ?? null), value }];
    });
    return engineConfiguration({
      data: {
        datasets: [
          {
            backgroundColor: (context: { dataIndex: number }) =>
              hexToRgba(paletteColor(palette, context.dataIndex), 0.92),
            borderColor: frame.dark
              ? "rgba(255,255,255,.18)"
              : "rgba(255,255,255,.65)",
            borderRadius: 8,
            borderWidth: 2,
            data: [],
            key: "value",
            labels: {
              color: "#FFFFFF",
              display: frame.showLabels,
              font: { family: CHART_TEXT_FAMILY, size: 13, weight: 900 },
              formatter: (context: { raw?: { _data?: { label?: unknown } } }) =>
                String(context.raw?._data?.label ?? ""),
              overflow: "fit",
            },
            spacing: 2,
            tree,
          },
        ],
      },
      options: {
        ...base,
        plugins: {
          ...base.plugins,
          datalabels: { display: false },
          legend: { ...base.plugins?.legend, display: false },
        },
        scales: undefined,
      },
      type: "treemap",
    });
  }

  return engineConfiguration({
    data: { datasets: barDatasets(frame), labels },
    options: base,
    type: "bar",
  });
}

export function mountChartJsInternal(
  canvas: HTMLCanvasElement,
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): Chart {
  registerAdapterComponents();
  const configuration = buildChartJsConfiguration(snapshot, data);
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    configuration.options = {
      ...configuration.options,
      animation: false,
    };
  }
  return new Chart(canvas, configuration);
}
