import { getChartPreset } from "./presets";
import {
  cloneEditorSnapshot,
  updateChartPreset,
  updateChartStyle,
  updateChartType,
} from "./editor-state";
import type {
  AutoDesignResult,
  ChartDataTable,
  ChartEditorSnapshot,
  Tier1ChartType,
} from "./types";

function chooseEditorType(snapshot: ChartEditorSnapshot): Tier1ChartType {
  if (snapshot.specification.encoding.x.type === "temporal") return "line";
  if (snapshot.specification.encoding.y.length > 1) return "combo";
  return "bar";
}

export function applyAutoDesign(
  snapshot: ChartEditorSnapshot,
  data: ChartDataTable,
): AutoDesignResult {
  if (data.datasetVersionId !== snapshot.specification.datasetVersionId) {
    throw new Error("Chart data must match the specification dataset version.");
  }

  const chartType = chooseEditorType(snapshot);
  const preset = getChartPreset(
    data.rows.length > 10 ? "executive" : "glassAqua",
  );
  const xName = snapshot.specification.encoding.x.field;
  const yName = snapshot.specification.encoding.y[0]?.field ?? "Value";

  let next = updateChartType(cloneEditorSnapshot(snapshot), chartType);
  next = updateChartPreset(next, preset.id, preset.palette);
  next = updateChartStyle(next, {
    showGrid: chartType !== "doughnut" && chartType !== "pie",
    showLabels: data.rows.length <= 12,
    showLegend: snapshot.specification.encoding.y.length > 1,
  });
  next.specification.content = {
    ...next.specification.content,
    subtitle: "Auto-designed from your data",
    title: `${yName} by ${xName}`,
  };

  return {
    explanation:
      chartType === "line"
        ? "An ordered temporal axis uses a line to emphasize movement."
        : chartType === "combo"
          ? "Multiple selected measures use a column and line comparison."
          : "A direct category comparison uses a clean column chart.",
    snapshot: next,
  };
}
