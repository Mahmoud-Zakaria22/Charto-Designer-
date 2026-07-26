import type { ChartSpecification } from "@charto/contracts";
import { describe, expect, it } from "vitest";

import { buildChartJsConfiguration } from "../src/adapters/chartjs-internal";
import {
  CHART_PRESET_DEFINITIONS,
  MAX_EDITOR_HISTORY,
  TIER_1_CHART_HELP,
  TIER_1_CHART_TYPES,
  applyAutoDesign,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshot,
  createEditorHistory,
  currentEditorSnapshot,
  deserializeChartSpecification,
  getChartHelp,
  redoEditorHistory,
  serializeChartSpecification,
  toggleChartDataItem,
  toggleChartElement,
  undoEditorHistory,
  updateChartStyle,
  updateChartPresentation,
  updateChartType,
  type ChartDataTable,
  type ChartEditorSnapshot,
  type Tier1ChartType,
} from "../src";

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

  it("rejects data from another immutable dataset version", () => {
    expect(() =>
      buildChartJsConfiguration(createSnapshot(), {
        ...data,
        datasetVersionId: "29a8ec3c-0f42-423a-a233-1fb3bec76267",
      }),
    ).toThrow(/dataset version/i);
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
