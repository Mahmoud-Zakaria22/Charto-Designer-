import {
  Chart,
  registerables,
  type ChartConfiguration,
  type ChartOptions,
  type ScriptableContext,
} from "chart.js";
import { TreemapController, TreemapElement } from "chartjs-chart-treemap";
import ChartDataLabels from "chartjs-plugin-datalabels";

import { getChartPreset } from "../presets";
import type {
  ChartDataTable,
  ChartEditorSnapshot,
  ChartScalar,
  Tier1ChartType,
} from "../types";
import { TIER_1_CHART_TYPES } from "../types";

let registered = false;

function registerAdapterComponents(): void {
  if (registered) return;
  Chart.register(
    ...registerables,
    ChartDataLabels,
    TreemapController,
    TreemapElement,
  );
  registered = true;
}

function isTier1ChartType(value: string): value is Tier1ChartType {
  return TIER_1_CHART_TYPES.some((chartType) => chartType === value);
}

function asNumber(value: ChartScalar): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asLabel(value: ChartScalar): string {
  if (value === null) return "—";
  return String(value);
}

function withAlpha(color: string, alpha: string): string {
  return /^#[0-9a-fA-F]{6}$/u.test(color) ? `${color}${alpha}` : color;
}

function chartGridColor(dark: boolean): string {
  return dark ? "rgba(255,255,255,.12)" : "rgba(107,120,144,.16)";
}

function formatAxisValue(
  value: string | number,
  format: NonNullable<ChartEditorSnapshot["presentation"]>["axisNumberFormat"],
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
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(numeric);
}

function readRows(
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): {
  labels: string[];
  values: Array<Array<number | null>>;
} {
  if (data.datasetVersionId !== snapshot.specification.datasetVersionId) {
    throw new Error("Chart data must match the specification dataset version.");
  }
  const hidden = new Set(snapshot.visibility.hiddenDataIndices);
  const { x, y } = snapshot.specification.encoding;
  return {
    labels: data.rows.map((row) => asLabel(row[x.field] ?? null)),
    values: y.map((encoding) =>
      data.rows.map((row, index) =>
        hidden.has(index) ? null : asNumber(row[encoding.field] ?? null),
      ),
    ),
  };
}

function commonOptions(
  snapshot: ChartEditorSnapshot,
  chartType: Tier1ChartType,
): ChartOptions {
  const preset = getChartPreset(snapshot.specification.style.preset);
  const hidden = new Set(snapshot.visibility.hiddenParts);
  const showGrid =
    (snapshot.specification.style.showGrid ?? false) && !hidden.has("grid");
  const showLabels =
    (snapshot.specification.style.showLabels ?? true) && !hidden.has("labels");
  const showLegend =
    (snapshot.specification.style.showLegend ?? false) && !hidden.has("legend");
  const lightText = preset.dark ? "#F6FBFF" : "#102033";
  const mutedText = preset.dark ? "rgba(246,251,255,.72)" : "#6B7890";
  const gridColor = chartGridColor(preset.dark);
  const axisNumberFormat =
    snapshot.presentation?.axisNumberFormat ?? "standard";
  const isRadial = [
    "doughnut",
    "pie",
    "polarArea",
    "radar",
    "treemap",
  ].includes(chartType);

  return {
    animation: { duration: 460, easing: "easeOutQuart" },
    layout: { padding: { bottom: 8, left: 8, right: 8, top: 18 } },
    maintainAspectRatio: false,
    normalized: true,
    plugins: {
      datalabels: {
        align: chartType === "horizontalBar" ? "right" : "end",
        anchor: "end",
        clamp: true,
        color: lightText,
        display: chartType === "treemap" ? false : showLabels,
        font: { family: "Inter, Arial, sans-serif", size: 11, weight: 700 },
        formatter: (value: unknown) =>
          typeof value === "number"
            ? new Intl.NumberFormat("en-US", {
                maximumFractionDigits: 1,
              }).format(value)
            : "",
        offset: 3,
      },
      legend: {
        display: showLegend,
        labels: {
          boxHeight: 8,
          boxWidth: 8,
          color: mutedText,
          font: { family: "Inter, Arial, sans-serif", size: 11, weight: 600 },
          usePointStyle: true,
        },
        position: "bottom",
      },
      tooltip: {
        backgroundColor: preset.dark ? "#102033" : "#FFFFFF",
        bodyColor: preset.dark ? "#F6FBFF" : "#102033",
        borderColor: preset.dark
          ? "rgba(255,255,255,.18)"
          : "rgba(1,75,99,.16)",
        borderWidth: 1,
        cornerRadius: 10,
        titleColor: preset.dark ? "#2ED0BF" : "#014B63",
      },
    },
    responsive: true,
    scales: isRadial
      ? undefined
      : {
          x: {
            display: !hidden.has("xAxis"),
            grid: { color: gridColor, display: showGrid },
            stacked: chartType === "stackedBar",
            ticks: { color: mutedText, font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            display: !hidden.has("yAxis"),
            grid: { color: gridColor, display: showGrid },
            stacked: chartType === "stackedBar",
            ticks: {
              ...(snapshot.presentation
                ? {
                    callback: (value: string | number) =>
                      formatAxisValue(value, axisNumberFormat),
                  }
                : {}),
              color: mutedText,
              font: { size: 11 },
            },
          },
        },
  };
}

function standardDatasets(
  snapshot: ChartEditorSnapshot,
  values: Array<Array<number | null>>,
  palette: readonly string[],
) {
  const presentation = snapshot.presentation;
  return values.map((series, index) => ({
    ...(presentation
      ? {
          barPercentage: Math.max(
            0.2,
            Math.min(1, presentation.columnWidth / 100),
          ),
        }
      : {}),
    backgroundColor: withAlpha(
      palette[index % palette.length] ?? "#014B63",
      "D9",
    ),
    borderColor: palette[index % palette.length] ?? "#014B63",
    borderRadius: presentation?.barRadius ?? 8,
    borderWidth: 2,
    data: series,
    label:
      snapshot.specification.encoding.y[index]?.field ?? `Value ${index + 1}`,
  }));
}

export function buildChartJsConfiguration(
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): ChartConfiguration {
  const chartType = snapshot.specification.chartType;
  if (!isTier1ChartType(chartType)) {
    throw new Error(`Chart.js adapter does not support ${chartType}.`);
  }

  const { labels, values } = readRows(snapshot, data);
  const preset = getChartPreset(snapshot.specification.style.preset);
  const palette = snapshot.specification.style.palette?.length
    ? snapshot.specification.style.palette
    : preset.palette;
  const baseOptions = commonOptions(snapshot, chartType);
  const datasets = standardDatasets(snapshot, values, palette);

  if (chartType === "horizontalBar") {
    return {
      data: { datasets, labels },
      options: { ...baseOptions, indexAxis: "y" },
      type: "bar",
    };
  }

  if (chartType === "line" || chartType === "area") {
    return {
      data: {
        datasets: datasets.map((dataset, index) => ({
          ...dataset,
          backgroundColor: withAlpha(
            palette[index % palette.length] ?? "#087F86",
            "2E",
          ),
          borderWidth: 3,
          fill: chartType === "area",
          pointBackgroundColor: "#FFFFFF",
          pointBorderWidth: 2,
          pointRadius: 4,
          tension: 0.38,
        })),
        labels,
      },
      options: baseOptions,
      type: "line",
    };
  }

  if (
    chartType === "doughnut" ||
    chartType === "pie" ||
    chartType === "polarArea"
  ) {
    const radialOptions =
      chartType === "polarArea"
        ? {
            ...baseOptions,
            scales: {
              r: {
                angleLines: { color: chartGridColor(preset.dark) },
                grid: {
                  color: chartGridColor(preset.dark),
                  display:
                    (snapshot.specification.style.showGrid ?? false) &&
                    !snapshot.visibility.hiddenParts.includes("grid"),
                },
                ticks: { display: false },
              },
            },
          }
        : baseOptions;
    return {
      data: {
        datasets: [
          {
            backgroundColor: labels.map(
              (_, index) => palette[index % palette.length] ?? "#014B63",
            ),
            borderColor: preset.dark ? "#071427" : "#FFFFFF",
            borderWidth: 3,
            data: values[0] ?? [],
            label: snapshot.specification.encoding.y[0]?.field ?? "Value",
          },
        ],
        labels,
      },
      options: (chartType === "doughnut"
        ? { ...radialOptions, cutout: "64%" }
        : radialOptions) as unknown as ChartOptions,
      type: chartType,
    };
  }

  if (chartType === "radar") {
    return {
      data: {
        datasets: datasets.map((dataset, index) => ({
          ...dataset,
          backgroundColor: withAlpha(
            palette[index % palette.length] ?? "#2ED0BF",
            "38",
          ),
          borderWidth: 3,
          pointBackgroundColor: palette[index % palette.length] ?? "#2ED0BF",
          pointRadius: 4,
        })),
        labels,
      },
      options: {
        ...baseOptions,
        scales: {
          r: {
            angleLines: { color: "rgba(107,120,144,.18)" },
            beginAtZero: true,
            grid: { color: "rgba(107,120,144,.18)" },
            pointLabels: { color: preset.dark ? "#F6FBFF" : "#102033" },
            ticks: { display: false },
          },
        },
      },
      type: "radar",
    };
  }

  if (chartType === "scatter" || chartType === "bubble") {
    const xField = snapshot.specification.encoding.x.field;
    const yField = snapshot.specification.encoding.y[0]?.field;
    const sizeField = snapshot.specification.encoding.y[1]?.field;
    const hidden = new Set(snapshot.visibility.hiddenDataIndices);
    const points = data.rows.flatMap((row, index) => {
      if (hidden.has(index) || !yField) return [];
      const x = asNumber(row[xField] ?? null);
      const y = asNumber(row[yField] ?? null);
      if (x === null || y === null) return [];
      if (chartType === "bubble") {
        const size = sizeField ? asNumber(row[sizeField] ?? null) : null;
        return [
          {
            r: Math.max(5, Math.min(22, Math.sqrt(Math.abs(size ?? y)))),
            x,
            y,
          },
        ];
      }
      return [{ x, y }];
    });
    return {
      data: {
        datasets: [
          {
            backgroundColor: withAlpha(palette[0] ?? "#087F86", "B8"),
            borderColor: palette[0] ?? "#087F86",
            borderWidth: 2,
            data: points,
            label: yField ?? "Value",
            pointRadius: chartType === "scatter" ? 6 : undefined,
          },
        ],
      },
      options: baseOptions,
      type: chartType,
    } as ChartConfiguration;
  }

  if (chartType === "stackedBar") {
    return {
      data: { datasets, labels },
      options: baseOptions,
      type: "bar",
    };
  }

  if (chartType === "combo") {
    return {
      data: {
        datasets: datasets.map((dataset, index) =>
          index === 1
            ? {
                ...dataset,
                backgroundColor: "transparent",
                borderWidth: 3,
                pointRadius: 4,
                tension: 0.38,
                type: "line" as const,
              }
            : dataset,
        ),
        labels,
      },
      options: baseOptions,
      type: "bar",
    };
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
    return {
      data: {
        datasets: [
          {
            backgroundColor: (context: ScriptableContext<"treemap">) =>
              palette[context.dataIndex % palette.length] ?? "#014B63",
            borderColor: preset.dark ? "#071427" : "#FFFFFF",
            borderRadius: 8,
            borderWidth: 3,
            data: [],
            key: "value",
            labels: {
              color: preset.dark ? "#071427" : "#FFFFFF",
              display:
                (snapshot.specification.style.showLabels ?? true) &&
                !snapshot.visibility.hiddenParts.includes("labels"),
              font: {
                family: "Inter, Arial, sans-serif",
                size: 12,
                weight: 700,
              },
              formatter: (context) => String(context.raw._data?.label ?? ""),
              overflow: "fit",
            },
            spacing: 1,
            tree,
          },
        ],
      },
      options: { ...baseOptions, scales: undefined },
      type: "treemap",
    };
  }

  return {
    data: { datasets, labels },
    options: baseOptions,
    type: "bar",
  };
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
