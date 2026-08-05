"use client";

import {
  DEFAULT_CHART_PRESENTATION,
  type ChartEditorSnapshot,
} from "@charto/chart-core";
import { useState } from "react";

import {
  downloadExportAsset,
  exportManualChart,
} from "@/features/manual-chart-editor/export-client";

import styles from "./showcase.module.css";

interface DemoChartExportActionsProps {
  chartId: string;
  name: string;
  projectId: string;
  snapshot: ChartEditorSnapshot;
}

type DemoExportChoice = "png" | "transparent-png" | "pptx";

export function DemoChartExportActions({
  chartId,
  name,
  projectId,
  snapshot,
}: DemoChartExportActionsProps) {
  const [pending, setPending] = useState<DemoExportChoice | null>(null);
  const [notice, setNotice] = useState("");

  async function runExport(choice: DemoExportChoice) {
    const format = choice === "pptx" ? "pptx" : "png";
    setPending(choice);
    setNotice("");
    try {
      const result = await exportManualChart(projectId, {
        chartId,
        editorState: {
          presentation: snapshot.presentation ?? {
            ...DEFAULT_CHART_PRESENTATION,
          },
          visibility: snapshot.visibility,
        },
        format,
        name,
        specification: snapshot.specification,
        transparentBackground: choice === "transparent-png",
      });
      downloadExportAsset(result);
      setNotice(
        result.warningCount
          ? `${result.filename} downloaded with ${result.warningCount} compatibility note.`
          : `${result.filename} downloaded.`,
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "The demo export could not be completed.",
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <div className={styles.exportActions}>
      <span>Export this saved chart</span>
      <div>
        <button
          disabled={pending !== null}
          onClick={() => runExport("png")}
          type="button"
        >
          {pending === "png" ? "Creating…" : "PNG"}
        </button>
        <button
          disabled={pending !== null}
          onClick={() => runExport("transparent-png")}
          type="button"
        >
          {pending === "transparent-png" ? "Creating…" : "Transparent PNG"}
        </button>
        <button
          disabled={pending !== null}
          onClick={() => runExport("pptx")}
          type="button"
        >
          {pending === "pptx" ? "Creating…" : "PowerPoint"}
        </button>
      </div>
      {notice ? <small aria-live="polite">{notice}</small> : null}
    </div>
  );
}
