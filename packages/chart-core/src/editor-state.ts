import { chartSpecificationSchema } from "@charto/contracts";
import type {
  ChartPreset,
  ChartSpecification,
  ChartStyle,
} from "@charto/contracts";

import {
  CHART_ELEMENT_PARTS,
  type ChartEditorHistory,
  type ChartEditorSnapshot,
  type ChartElementPart,
  type SupportedChartType,
} from "./types";

export const MAX_EDITOR_HISTORY = 60;

export const DEFAULT_CHART_PRESENTATION = {
  axisNumberFormat: "standard",
  background: "#FFFFFF",
  barRadius: 12,
  chartSize: "ppt169",
  colorStyle: "gradient",
  columnShape: "rounded",
  columnWidth: 72,
  labelPosition: "outside",
  labelShadow: "none",
  labelShape: "none",
  shadow: "soft",
} as const;

function cloneSpecification(
  specification: ChartSpecification,
): ChartSpecification {
  return chartSpecificationSchema.parse(specification);
}

export function cloneEditorSnapshot(
  snapshot: ChartEditorSnapshot,
): ChartEditorSnapshot {
  return {
    ...(snapshot.presentation
      ? { presentation: { ...snapshot.presentation } }
      : {}),
    specification: cloneSpecification(snapshot.specification),
    visibility: {
      hiddenDataIndices: [...snapshot.visibility.hiddenDataIndices],
      hiddenParts: [...snapshot.visibility.hiddenParts],
    },
  };
}

export function updateChartPresentation(
  snapshot: ChartEditorSnapshot,
  presentation: Partial<NonNullable<ChartEditorSnapshot["presentation"]>>,
): ChartEditorSnapshot {
  return cloneEditorSnapshot({
    ...snapshot,
    presentation: {
      ...(snapshot.presentation ?? DEFAULT_CHART_PRESENTATION),
      ...presentation,
    },
  });
}

export function createEditorHistory(
  initial: ChartEditorSnapshot,
): ChartEditorHistory {
  return { cursor: 0, snapshots: [cloneEditorSnapshot(initial)] };
}

export function currentEditorSnapshot(
  history: ChartEditorHistory,
): ChartEditorSnapshot {
  const snapshot = history.snapshots[history.cursor];
  if (!snapshot) throw new Error("Editor history has no current snapshot.");
  return cloneEditorSnapshot(snapshot);
}

export function commitEditorSnapshot(
  history: ChartEditorHistory,
  snapshot: ChartEditorSnapshot,
): ChartEditorHistory {
  const activeBranch = history.snapshots.slice(0, history.cursor + 1);
  const next = [...activeBranch, cloneEditorSnapshot(snapshot)].slice(
    -MAX_EDITOR_HISTORY,
  );
  return { cursor: next.length - 1, snapshots: next };
}

export function undoEditorHistory(
  history: ChartEditorHistory,
): ChartEditorHistory {
  return { ...history, cursor: Math.max(0, history.cursor - 1) };
}

export function redoEditorHistory(
  history: ChartEditorHistory,
): ChartEditorHistory {
  return {
    ...history,
    cursor: Math.min(history.snapshots.length - 1, history.cursor + 1),
  };
}

export function canUndoEditorHistory(history: ChartEditorHistory): boolean {
  return history.cursor > 0;
}

export function canRedoEditorHistory(history: ChartEditorHistory): boolean {
  return history.cursor < history.snapshots.length - 1;
}

export function updateChartStyle(
  snapshot: ChartEditorSnapshot,
  style: Partial<ChartStyle>,
): ChartEditorSnapshot {
  return cloneEditorSnapshot({
    ...snapshot,
    specification: {
      ...snapshot.specification,
      style: { ...snapshot.specification.style, ...style },
    },
  });
}

export function updateChartType(
  snapshot: ChartEditorSnapshot,
  chartType: SupportedChartType,
): ChartEditorSnapshot {
  return cloneEditorSnapshot({
    ...snapshot,
    specification: { ...snapshot.specification, chartType },
  });
}

export function updateChartPreset(
  snapshot: ChartEditorSnapshot,
  preset: ChartPreset,
  palette: readonly string[],
): ChartEditorSnapshot {
  return updateChartStyle(snapshot, { palette: [...palette], preset });
}

export function toggleChartElement(
  snapshot: ChartEditorSnapshot,
  part: ChartElementPart,
): ChartEditorSnapshot {
  if (!CHART_ELEMENT_PARTS.includes(part)) return cloneEditorSnapshot(snapshot);
  const hidden = new Set(snapshot.visibility.hiddenParts);
  if (hidden.has(part)) hidden.delete(part);
  else hidden.add(part);

  let next = cloneEditorSnapshot({
    ...snapshot,
    visibility: {
      ...snapshot.visibility,
      hiddenParts: [...hidden],
    },
  });

  if (part === "legend") {
    next = updateChartStyle(next, { showLegend: !hidden.has(part) });
  } else if (part === "labels") {
    next = updateChartStyle(next, { showLabels: !hidden.has(part) });
  } else if (part === "grid") {
    next = updateChartStyle(next, { showGrid: !hidden.has(part) });
  }
  return next;
}

export function toggleChartDataItem(
  snapshot: ChartEditorSnapshot,
  index: number,
): ChartEditorSnapshot {
  if (!Number.isInteger(index) || index < 0) {
    throw new Error("Chart data item index must be a non-negative integer.");
  }
  const hidden = new Set(snapshot.visibility.hiddenDataIndices);
  if (hidden.has(index)) hidden.delete(index);
  else hidden.add(index);
  return cloneEditorSnapshot({
    ...snapshot,
    visibility: {
      ...snapshot.visibility,
      hiddenDataIndices: [...hidden].sort((left, right) => left - right),
    },
  });
}

export function serializeChartSpecification(
  snapshot: ChartEditorSnapshot,
): string {
  return JSON.stringify(chartSpecificationSchema.parse(snapshot.specification));
}

export function deserializeChartSpecification(
  serialized: string,
): ChartSpecification {
  return chartSpecificationSchema.parse(JSON.parse(serialized) as unknown);
}
