import { CHART_TYPES, type ChartSpecification } from "@charto/contracts";
import { beforeAll, describe, expect, it } from "vitest";

import { buildChartJsConfiguration } from "../src/adapters/chartjs-internal";
import {
  CANVAS_CHART_RENDERERS,
  CANVAS_CHART_TYPES,
  CHART_PRESET_DEFINITIONS,
  MAX_EDITOR_HISTORY,
  NUMERIC_AXIS_CHART_TYPES,
  SUPPORTED_CHART_TYPES,
  TIER_1_CHART_HELP,
  TIER_1_CHART_TYPES,
  TIER_2_CHART_HELP,
  TIER_2_CHART_TYPES,
  TIER_3_CHART_HELP,
  TIER_3_CHART_TYPES,
  TWO_MEASURE_CHART_TYPES,
  applyAutoDesign,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshot,
  createEditorHistory,
  currentEditorSnapshot,
  deserializeChartSpecification,
  getChartHelp,
  lollipopOverlay,
  redoEditorHistory,
  serializeChartSpecification,
  toggleChartDataItem,
  toggleChartElement,
  undoEditorHistory,
  updateChartStyle,
  updateChartPresentation,
  updateChartType,
  type CanvasOverlayOptions,
  type CanvasRect,
  type ChartDataTable,
  type ChartEditorSnapshot,
  type SupportedChartType,
  type Tier1ChartType,
} from "../src";

/**
 * Records every drawing call so a renderer can be exercised in Node without a
 * real 2D context. Anything a renderer needs from the canvas API is stubbed.
 */
function createRecordingContext(calls: string[]): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => undefined };
  const drawing =
    /^(begin|close|move|line|bezier|quadratic|arc|rect|fill|stroke|clip|clear|translate|rotate|scale|setLineDash|ellipse|round|save|restore)/iu;
  return new Proxy({} as Record<string, unknown>, {
    get(_target, key) {
      if (key === "measureText") return () => ({ width: 80 });
      if (key === "createLinearGradient" || key === "createRadialGradient") {
        return () => gradient;
      }
      if (typeof key === "string" && drawing.test(key)) {
        return (...args: unknown[]) => calls.push(`${key}(${args.length})`);
      }
      return undefined;
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
}

class RecordingPath2D {
  arc(): void {}
  arcTo(): void {}
  bezierCurveTo(): void {}
  closePath(): void {}
  ellipse(): void {}
  lineTo(): void {}
  moveTo(): void {}
  rect(): void {}
}

beforeAll(() => {
  if (typeof globalThis.Path2D === "undefined") {
    (globalThis as { Path2D?: unknown }).Path2D = RecordingPath2D;
  }
});

const DATASET_VERSION_ID = "550e8400-e29b-41d4-a716-446655440000";

const data: ChartDataTable = {
  datasetVersionId: DATASET_VERSION_ID,
  rows: [
    { category: "Jan", margin: 42, revenue: 220, size: 12, x: 1 },
    { category: "Feb", margin: 46, revenue: 260, size: 18, x: 2 },
    { category: "Mar", margin: 51, revenue: 310, size: 24, x: 3 },
    { category: "Apr", margin: 54, revenue: 380, size: 20, x: 4 },
  ],
};

function createSpecification(chartType: Tier1ChartType): ChartSpecification {
  const relationship = chartType === "scatter" || chartType === "bubble";
  const multiple =
    chartType === "combo" ||
    chartType === "stackedBar" ||
    chartType === "bubble";
  return {
    chartType,
    content: {
      insight: "",
      subtitle: "Approved Phase 10 comparison",
      title: `${chartType} migration`,
    },
    datasetVersionId: DATASET_VERSION_ID,
    encoding: {
      series: null,
      x: {
        field: relationship ? "x" : "category",
        type: relationship ? "number" : "category",
      },
      y: [
        { field: "revenue", type: "number" },
        ...(multiple
          ? [
              {
                field: chartType === "bubble" ? "size" : "margin",
                type: "number" as const,
              },
            ]
          : []),
      ],
    },
    style: {
      lockBrandColors: true,
      palette: [...CHART_PRESET_DEFINITIONS.executive.palette],
      preset: "executive",
      showGrid: true,
      showLabels: true,
      showLegend: multiple,
    },
    version: 1,
  };
}

function createSnapshot(
  chartType: Tier1ChartType = "bar",
): ChartEditorSnapshot {
  return {
    specification: createSpecification(chartType),
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };
}

describe("Chart.js Tier 1 adapter", () => {
  const expectedEngineTypes: Record<Tier1ChartType, string> = {
    area: "line",
    bar: "bar",
    bubble: "bubble",
    combo: "bar",
    doughnut: "doughnut",
    horizontalBar: "bar",
    line: "line",
    pie: "pie",
    polarArea: "polarArea",
    radar: "radar",
    scatter: "scatter",
    stackedBar: "bar",
    treemap: "treemap",
  };

  it("defines the exact Phase 10 Tier 1 set", () => {
    expect(TIER_1_CHART_TYPES).toHaveLength(13);
  });

  for (const chartType of TIER_1_CHART_TYPES) {
    it(`translates ${chartType} without changing the shared specification`, () => {
      const snapshot = createSnapshot(chartType);
      const before = serializeChartSpecification(snapshot);
      const configuration = buildChartJsConfiguration(snapshot, data);

      expect(configuration.type).toBe(expectedEngineTypes[chartType]);
      expect(serializeChartSpecification(snapshot)).toBe(before);
      expect(configuration).not.toHaveProperty("datasetVersionId");
    });
  }

  it("applies typed visibility to engine data and options", () => {
    let snapshot = toggleChartDataItem(createSnapshot(), 1);
    snapshot = toggleChartElement(snapshot, "legend");
    snapshot = toggleChartElement(snapshot, "grid");
    const configuration = buildChartJsConfiguration(snapshot, data);
    const firstDataset = configuration.data.datasets[0];

    expect(firstDataset?.data[1]).toBeNull();
    expect(snapshot.specification.style.showLegend).toBe(false);
    expect(snapshot.specification.style.showGrid).toBe(false);
  });

  it("preserves common grid and axis controls on stacked bars", () => {
    let snapshot = toggleChartElement(createSnapshot("stackedBar"), "grid");
    snapshot = toggleChartElement(snapshot, "xAxis");
    const configuration = buildChartJsConfiguration(snapshot, data);

    expect(configuration.options).toMatchObject({
      scales: {
        x: { display: false, grid: { display: false }, stacked: true },
        y: { grid: { display: false }, stacked: true },
      },
    });
  });

  it("translates manual presentation controls without changing the specification", () => {
    const snapshot = updateChartPresentation(createSnapshot(), {
      axisNumberFormat: "currency",
      barRadius: 18,
      columnWidth: 54,
    });
    const before = serializeChartSpecification(snapshot);
    const configuration = buildChartJsConfiguration(snapshot, data);

    expect(configuration.data.datasets[0]).toMatchObject({
      barPercentage: 0.54,
      borderRadius: 18,
    });
    expect(configuration.options?.scales?.y?.ticks).toHaveProperty("callback");
    expect(serializeChartSpecification(snapshot)).toBe(before);
  });

  it("scales typography, rotation and headroom to dense data", () => {
    const dense: ChartDataTable = {
      datasetVersionId: DATASET_VERSION_ID,
      rows: Array.from({ length: 22 }, (_, index) => ({
        category: `Region ${index + 1}`,
        revenue: 100 + index * 7,
      })),
    };
    const configuration = buildChartJsConfiguration(createSnapshot(), dense);
    const ticks = configuration.options?.scales?.x?.ticks;

    expect(ticks).toMatchObject({ maxRotation: 60, minRotation: 60 });
    expect(ticks?.font).toMatchObject({ size: 9 });
    expect(configuration.options?.scales?.y?.suggestedMax).toBeGreaterThan(247);
  });

  it("groups repeated categories by the declared series for readable trend charts", () => {
    const repeated: ChartDataTable = {
      datasetVersionId: DATASET_VERSION_ID,
      rows: [
        { category: "Jan", region: "North", revenue: 120 },
        { category: "Jan", region: "South", revenue: 90 },
        { category: "Feb", region: "North", revenue: 138 },
        { category: "Feb", region: "South", revenue: 104 },
      ],
    };
    const specification: ChartSpecification = {
      ...createSpecification("line"),
      encoding: {
        series: { field: "region", type: "category" },
        x: { field: "category", type: "category" },
        y: [{ field: "revenue", type: "number" }],
      },
    };
    const configuration = buildChartJsConfiguration(
      {
        specification,
        visibility: { hiddenDataIndices: [], hiddenParts: [] },
      },
      repeated,
    );

    expect(configuration.data.labels).toEqual(["Jan", "Feb"]);
    expect(configuration.data.datasets).toHaveLength(2);
    expect(configuration.data.datasets[0]).toMatchObject({
      cubicInterpolationMode: "monotone",
      data: [120, 138],
      label: "North",
      spanGaps: false,
    });
    expect(configuration.data.datasets[1]).toMatchObject({
      data: [90, 104],
      label: "South",
    });
  });

  it("normalizes bubble sizes and reserves responsive plot padding", () => {
    const configuration = buildChartJsConfiguration(
      createSnapshot("bubble"),
      data,
    );
    const points = configuration.data.datasets[0]?.data as unknown as Array<{
      r: number;
      x: number;
      y: number;
    }>;

    expect(Math.min(...points.map((point) => point.r))).toBe(7);
    expect(Math.max(...points.map((point) => point.r))).toBe(22);
    expect(configuration.options?.layout?.padding).toEqual({
      bottom: 24,
      left: 28,
      right: 28,
      top: 24,
    });
    expect(configuration.options?.scales?.x).toMatchObject({
      max: 5,
      min: 0,
      type: "linear",
    });
  });

  it("keeps radar labels inside a balanced radial plot", () => {
    const configuration = buildChartJsConfiguration(
      createSnapshot("radar"),
      data,
    );

    expect(configuration.options?.layout?.padding).toEqual({
      bottom: 24,
      left: 34,
      right: 34,
      top: 24,
    });
    expect(configuration.options?.plugins?.datalabels).toMatchObject({
      display: false,
    });
    expect(configuration.options?.scales?.r?.grid).toMatchObject({
      circular: true,
    });
  });

  it("keeps single-measure bars gradient filled per category", () => {
    const configuration = buildChartJsConfiguration(createSnapshot(), data);
    const fill = configuration.data.datasets[0]?.backgroundColor;

    expect(typeof fill).toBe("function");
    expect(configuration.data.datasets[0]).toMatchObject({
      borderSkipped: false,
      borderWidth: 0,
    });
    expect(configuration.data.datasets[0]).toHaveProperty("maxBarThickness");
  });

  it("rejects data from another immutable dataset version", () => {
    expect(() =>
      buildChartJsConfiguration(createSnapshot(), {
        ...data,
        datasetVersionId: "29a8ec3c-0f42-423a-a233-1fb3bec76267",
      }),
    ).toThrow(/dataset version/i);
  });
});

function createSupportedSnapshot(
  chartType: SupportedChartType,
): ChartEditorSnapshot {
  const numericAxis = NUMERIC_AXIS_CHART_TYPES.some(
    (entry) => entry === chartType,
  );
  const multiple = TWO_MEASURE_CHART_TYPES.some((entry) => entry === chartType);
  return {
    specification: {
      chartType,
      content: {
        insight: "",
        subtitle: "Second migration wave",
        title: `${chartType} coverage`,
      },
      datasetVersionId: DATASET_VERSION_ID,
      encoding: {
        series: null,
        x: {
          field: numericAxis ? "x" : "category",
          type: numericAxis ? "number" : "category",
        },
        y: [
          { field: "revenue", type: "number" },
          ...(multiple
            ? [
                {
                  field: chartType === "bubble" ? "size" : "margin",
                  type: "number" as const,
                },
              ]
            : []),
        ],
      },
      style: {
        lockBrandColors: true,
        palette: [...CHART_PRESET_DEFINITIONS.executive.palette],
        preset: "executive",
        showGrid: true,
        showLabels: true,
        showLegend: multiple,
      },
      version: 1,
    },
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };
}

describe("Chart.js second migration wave", () => {
  it("keeps the global lollipop plugin inert without explicit activation", () => {
    const hook = lollipopOverlay.afterDatasetsDraw as unknown as (
      chart: unknown,
      args: unknown,
      options: unknown,
    ) => void;
    const chart = {
      chartArea: { left: 0 },
      data: { datasets: [{ data: [42] }] },
      getDatasetMeta: () => ({
        data: [{ getProps: () => ({ x: 42, y: 20 }) }],
      }),
      options: { plugins: { chartoLollipop: {} } },
      scales: { x: { getPixelForValue: () => 0 } },
    };

    expect(() => hook(chart, {}, {})).not.toThrow();
  });

  const expectedEngineTypes: Record<
    (typeof TIER_2_CHART_TYPES)[number],
    string
  > = {
    bell: "line",
    bellArea: "line",
    butterfly: "bar",
    dumbbell: "line",
    groupedBar: "bar",
    histogram: "bar",
    histogramBell: "bar",
    lollipop: "bar",
    nestedDonut: "doughnut",
    percentChange: "bar",
    rosePie: "polarArea",
    semiDonut: "doughnut",
    spaghetti: "line",
    stacked100: "bar",
    stackedArea: "line",
    stackedHorizontal: "bar",
    thinRing: "doughnut",
    varianceBar: "bar",
    waterfall: "bar",
  };

  it("keeps Tier 1 names and order at the head of the supported list", () => {
    expect(TIER_2_CHART_TYPES).toHaveLength(19);
    expect(SUPPORTED_CHART_TYPES.slice(0, 13)).toEqual([...TIER_1_CHART_TYPES]);
  });

  for (const chartType of TIER_2_CHART_TYPES) {
    it(`translates ${chartType} without changing the shared specification`, () => {
      const snapshot = createSupportedSnapshot(chartType);
      const before = serializeChartSpecification(snapshot);
      const configuration = buildChartJsConfiguration(snapshot, data);

      expect(configuration.type).toBe(expectedEngineTypes[chartType]);
      expect(configuration.data.datasets.length).toBeGreaterThan(0);
      expect(serializeChartSpecification(snapshot)).toBe(before);
    });
  }

  it("normalizes 100% stacked segments to percentages", () => {
    const configuration = buildChartJsConfiguration(
      createSupportedSnapshot("stacked100"),
      data,
    );
    const totals = configuration.data.datasets.map(
      (dataset) => Number(dataset.data[0]) || 0,
    );

    expect(Math.round(totals.reduce((sum, value) => sum + value, 0))).toBe(100);
    expect(configuration.options?.scales?.y).toMatchObject({
      max: 100,
      stacked: true,
    });
  });

  it("derives a running total for waterfall steps", () => {
    const configuration = buildChartJsConfiguration(
      createSupportedSnapshot("waterfall"),
      data,
    );

    expect(configuration.data.datasets[0]?.data).toEqual([
      [0, 220],
      [220, 480],
      [480, 790],
      [790, 1170],
    ]);
  });

  it("mirrors butterfly measures around a shared axis", () => {
    const configuration = buildChartJsConfiguration(
      createSupportedSnapshot("butterfly"),
      data,
    );

    expect(configuration.data.datasets[0]?.data).toEqual([
      -220, -260, -310, -380,
    ]);
    expect(configuration.data.datasets[1]?.data).toEqual([42, 46, 51, 54]);
    expect(configuration.options?.scales?.x?.min).toBeLessThan(0);
  });

  it("fits a normal curve for distribution charts", () => {
    const configuration = buildChartJsConfiguration(
      createSupportedSnapshot("histogramBell"),
      data,
    );
    const curve = configuration.data.datasets[1]?.data;

    expect(configuration.data.datasets[0]?.type).toBe("bar");
    expect(curve).toHaveLength(71);
    expect(configuration.options?.plugins?.datalabels).toMatchObject({
      display: false,
    });
  });

  it("passes bounded overlay options for lollipop and dumbbell charts", () => {
    const lollipop = buildChartJsConfiguration(
      createSupportedSnapshot("lollipop"),
      data,
    );
    const dumbbell = buildChartJsConfiguration(
      createSupportedSnapshot("dumbbell"),
      data,
    );

    expect(lollipop.options?.plugins?.chartoLollipop).toMatchObject({
      enabled: true,
      showLabels: true,
    });
    expect(dumbbell.options?.plugins?.chartoDumbbell).toHaveProperty(
      "enabled",
      true,
    );
  });

  it("writes a centered headline for gauge rings", () => {
    const configuration = buildChartJsConfiguration(
      createSupportedSnapshot("thinRing"),
      data,
    );

    expect(configuration.options?.plugins?.chartoGaugeCenter).toMatchObject({
      enabled: true,
      label: "Jan",
      value: "19%",
    });
  });

  it("documents every second-wave chart", () => {
    expect(Object.keys(TIER_2_CHART_HELP)).toEqual([...TIER_2_CHART_TYPES]);
    for (const chartType of SUPPORTED_CHART_TYPES) {
      const help = getChartHelp(chartType);
      expect(help.sample).toContain("\t");
      expect(help.name.length).toBeGreaterThan(2);
    }
  });
});

describe("Chart.js third migration wave", () => {
  const area = { bottom: 520, left: 0, right: 900, top: 0 };

  function renderCanvas(
    chartType: SupportedChartType,
    rows: ChartDataTable = data,
    hover = -1,
  ) {
    const configuration = buildChartJsConfiguration(
      createSupportedSnapshot(chartType),
      rows,
    );
    const overlay = configuration.options?.plugins?.chartoCanvas as
      CanvasOverlayOptions | undefined;
    if (!overlay) throw new Error(`${chartType} did not request the overlay.`);
    const payload = overlay.payload;
    const renderer = CANVAS_CHART_RENDERERS[chartType];
    if (!renderer) throw new Error(`${chartType} has no canvas renderer.`);
    const calls: string[] = [];
    const hitboxes: CanvasRect[] = [];
    renderer({
      area,
      centerX: 450,
      centerY: 260,
      ctx: createRecordingContext(calls),
      height: 520,
      hitboxes,
      hover,
      max: Math.max(...payload.values, 1),
      payload,
      width: 900,
    });
    return { calls, configuration, hitboxes, payload };
  }

  it("completes coverage of every audited chart type", () => {
    expect(TIER_3_CHART_TYPES).toHaveLength(33);
    expect(SUPPORTED_CHART_TYPES).toHaveLength(65);
    expect(new Set(SUPPORTED_CHART_TYPES).size).toBe(65);
    expect([...SUPPORTED_CHART_TYPES].sort()).toEqual([...CHART_TYPES].sort());
  });

  it("registers a renderer for every canvas chart type", () => {
    expect(CANVAS_CHART_TYPES).toHaveLength(30);
    for (const chartType of CANVAS_CHART_TYPES) {
      expect(CANVAS_CHART_RENDERERS[chartType]).toBeTypeOf("function");
    }
  });

  for (const chartType of TIER_3_CHART_TYPES) {
    it(`renders ${chartType} without changing the shared specification`, () => {
      const snapshot = createSupportedSnapshot(chartType);
      const before = serializeChartSpecification(snapshot);
      const configuration = buildChartJsConfiguration(snapshot, data);

      expect(serializeChartSpecification(snapshot)).toBe(before);
      expect(getChartHelp(chartType).sample).toContain("\t");

      const canvas = CANVAS_CHART_TYPES.some((entry) => entry === chartType);
      expect(configuration.type).toBe(canvas ? "bar" : "doughnut");
      if (canvas) {
        expect(renderCanvas(chartType).calls.length).toBeGreaterThan(0);
      }
    });
  }

  it("hands the canvas overlay an immutable data payload only", () => {
    const { configuration, payload } = renderCanvas("pareto");

    expect(payload).toMatchObject({ chartType: "pareto", dark: false });
    expect(payload.values).toEqual([220, 260, 310, 380]);
    expect(payload.labels).toEqual(["Jan", "Feb", "Mar", "Apr"]);
    expect(JSON.stringify(payload)).not.toMatch(/datasetVersionId|version/iu);
    expect(configuration.options?.plugins?.legend).toMatchObject({
      display: false,
    });
    expect(configuration.options?.plugins?.tooltip).toMatchObject({
      enabled: false,
    });
  });

  it("publishes hover hit boxes only for the interactive renderers", () => {
    expect(renderCanvas("creativeArea").hitboxes.length).toBe(4);
    expect(
      buildChartJsConfiguration(createSupportedSnapshot("creativeArea"), data)
        .options?.plugins?.chartoCanvas?.hoverable,
    ).toBe(true);
    expect(
      buildChartJsConfiguration(createSupportedSnapshot("waffle"), data).options
        ?.plugins?.chartoCanvas?.hoverable,
    ).toBe(false);
    for (const box of renderCanvas("heatMapMatrix").hitboxes) {
      expect(Number.isFinite(box.x + box.y + box.w + box.h)).toBe(true);
    }
  });

  it("draws extra detail for the hovered mark", () => {
    const cold = renderCanvas("creativeArea", data, -1).calls.length;
    const hot = renderCanvas("creativeArea", data, 0).calls.length;

    expect(hot).toBeGreaterThanOrEqual(cold);
  });

  it("keeps percentage rings and gauges on a native doughnut", () => {
    for (const chartType of ["progressRing", "gaugeSpeedometer"] as const) {
      const configuration = buildChartJsConfiguration(
        createSupportedSnapshot(chartType),
        data,
      );
      expect(configuration.type).toBe("doughnut");
      expect(configuration.options?.plugins?.chartoGaugeCenter).toMatchObject({
        label: "Jan",
      });
      expect(configuration.data.datasets[0]?.data).toEqual([100, 0]);
    }

    const multi = buildChartJsConfiguration(
      createSupportedSnapshot("multiRing"),
      data,
    );
    expect(multi.data.datasets).toHaveLength(4);
  });

  it("survives an empty authorized dataset", () => {
    const empty: ChartDataTable = {
      datasetVersionId: DATASET_VERSION_ID,
      rows: [],
    };
    for (const chartType of CANVAS_CHART_TYPES) {
      expect(() => renderCanvas(chartType, empty)).not.toThrow();
    }
  });

  it("documents every third-wave chart", () => {
    expect(Object.keys(TIER_3_CHART_HELP)).toEqual([...TIER_3_CHART_TYPES]);
    for (const chartType of SUPPORTED_CHART_TYPES) {
      expect(getChartHelp(chartType).name.length).toBeGreaterThan(2);
    }
  });
});

describe("typed editor state", () => {
  it("keeps at most 60 snapshots and supports undo/redo", () => {
    let history = createEditorHistory(createSnapshot());
    for (let index = 0; index < 70; index += 1) {
      history = commitEditorSnapshot(
        history,
        updateChartStyle(currentEditorSnapshot(history), {
          showLabels: index % 2 === 0,
        }),
      );
    }

    expect(history.snapshots).toHaveLength(MAX_EDITOR_HISTORY);
    expect(canUndoEditorHistory(history)).toBe(true);
    history = undoEditorHistory(history);
    expect(canRedoEditorHistory(history)).toBe(true);
    history = redoEditorHistory(history);
    expect(history.cursor).toBe(history.snapshots.length - 1);
  });

  it("truncates redo after a new branch", () => {
    let history = createEditorHistory(createSnapshot());
    history = commitEditorSnapshot(
      history,
      updateChartType(currentEditorSnapshot(history), "line"),
    );
    history = undoEditorHistory(history);
    history = commitEditorSnapshot(
      history,
      updateChartType(currentEditorSnapshot(history), "pie"),
    );

    expect(canRedoEditorHistory(history)).toBe(false);
    expect(currentEditorSnapshot(history).specification.chartType).toBe("pie");
  });

  it("includes presentation controls in bounded undo and redo", () => {
    let history = createEditorHistory(createSnapshot());
    history = commitEditorSnapshot(
      history,
      updateChartPresentation(currentEditorSnapshot(history), {
        background: "#102033",
        shadow: "strong",
      }),
    );
    expect(currentEditorSnapshot(history).presentation).toMatchObject({
      background: "#102033",
      shadow: "strong",
    });
    history = undoEditorHistory(history);
    expect(currentEditorSnapshot(history).presentation).toBeUndefined();
    history = redoEditorHistory(history);
    expect(currentEditorSnapshot(history).presentation?.shadow).toBe("strong");
  });

  it("serializes only the engine-independent shared specification", () => {
    const serialized = serializeChartSpecification(createSnapshot("bar"));
    const restored = deserializeChartSpecification(serialized);

    expect(restored.chartType).toBe("bar");
    expect(serialized).not.toMatch(/plugins|scales|callback|chart\.js/i);
    expect(() =>
      deserializeChartSpecification(
        serialized.replace(/}$/, ',"options":{"plugins":{}}}'),
      ),
    ).toThrow();
  });
});

describe("preserved editor behavior", () => {
  it("keeps the audited executive and creative palettes", () => {
    expect(CHART_PRESET_DEFINITIONS.executive.palette).toEqual([
      "#0A2540",
      "#1D4E89",
      "#2C7BE5",
      "#B8860B",
      "#D4A017",
      "#607080",
    ]);
    expect(CHART_PRESET_DEFINITIONS.creativeLab.palette).toEqual([
      "#2ED0BF",
      "#FFCB1E",
      "#CC2F67",
      "#A78BFA",
      "#FF8707",
      "#60A5FA",
    ]);
  });

  it("provides complete help for every Tier 1 chart", () => {
    expect(Object.keys(TIER_1_CHART_HELP)).toEqual(TIER_1_CHART_TYPES);
    for (const chartType of TIER_1_CHART_TYPES) {
      expect(getChartHelp(chartType).sample).toContain("\t");
    }
  });

  it("applies deterministic editor-local Auto Design", () => {
    const temporal = createSnapshot("bar");
    temporal.specification.encoding.x.type = "temporal";
    const first = applyAutoDesign(temporal, data);
    const second = applyAutoDesign(temporal, data);

    expect(first).toEqual(second);
    expect(first.snapshot.specification.chartType).toBe("line");
    expect(first.snapshot.specification.content.subtitle).toBe(
      "Auto-designed from your data",
    );
  });
});
