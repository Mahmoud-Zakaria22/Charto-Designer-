"use client";

import {
  AXIS_NUMBER_FORMATS,
  CHART_ELEMENT_PARTS,
  CHART_PRESET_DEFINITIONS,
  CHART_SHADOWS,
  CHART_SIZE_PRESETS,
  TIER_1_CHART_TYPES,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshot,
  createEditorHistory,
  currentEditorSnapshot,
  getChartHelp,
  redoEditorHistory,
  toggleChartElement,
  undoEditorHistory,
  updateChartPresentation,
  updateChartPreset,
  updateChartStyle,
  updateChartType,
  type ChartEditorHistory,
  type ChartEditorSnapshot,
  type Tier1ChartType,
} from "@charto/chart-core";
import type { ChartEncoding, ChartSpecification } from "@charto/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";

import { BrandLogo } from "@/components/ui/charto";
import { ChartCanvas } from "@/features/chart-editor/chart-canvas";

import { validateManualMapping } from "./mapping";
import styles from "./manual-chart-editor.module.css";
import type {
  ManualChartVersion,
  ManualEditorField,
  ManualEditorModel,
} from "./types";

const SIZE_LABELS = {
  ppt169: "PPT 16:9",
  ppt43: "PPT 4:3",
  square: "Square",
  story: "Story",
} as const;

function encodingType(field: ManualEditorField) {
  return field.inferredType === "number" || field.inferredType === "integer"
    ? ("number" as const)
    : ("category" as const);
}

export function ManualChartEditor({
  data,
  fields,
  initialSnapshot,
  project,
}: ManualEditorModel) {
  const [history, setHistory] = useState<ChartEditorHistory>(() =>
    createEditorHistory(initialSnapshot),
  );
  const [savedVersions, setSavedVersions] = useState<ManualChartVersion[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notice, setNotice] = useState(
    "Every control updates the shared chart preview.",
  );
  const snapshot = currentEditorSnapshot(history);
  const mappingIssues = validateManualMapping(
    snapshot.specification.encoding,
    fields,
  );
  const help = getChartHelp(snapshot.specification.chartType as Tier1ChartType);
  const numericFields = fields.filter((field) =>
    ["integer", "number"].includes(field.inferredType),
  );
  const categoryFields = fields.filter(
    (field) => field.inferredType === "text",
  );

  const stageClass = useMemo(() => {
    const size = snapshot.presentation?.chartSize ?? "ppt169";
    return `${styles.stageCard} ${styles[size]}`;
  }, [snapshot.presentation?.chartSize]);

  function commit(next: ChartEditorSnapshot, message: string) {
    setHistory((current) => commitEditorSnapshot(current, next));
    setNotice(message);
  }

  function updateSpecification(
    update: (specification: ChartSpecification) => ChartSpecification,
    message: string,
  ) {
    commit(
      {
        ...snapshot,
        specification: update(snapshot.specification),
      },
      message,
    );
  }

  function updateEncoding(encoding: ChartEncoding) {
    const issues = validateManualMapping(encoding, fields);
    if (issues.length) {
      setNotice(issues[0] ?? "Invalid mapping.");
      return;
    }
    updateSpecification(
      (specification) => ({ ...specification, encoding }),
      "Mapping updated from normalized fields.",
    );
  }

  function setX(fieldName: string) {
    const field = fields.find((candidate) => candidate.name === fieldName);
    if (!field) return;
    const y = snapshot.specification.encoding.y.filter(
      (measure) => measure.field !== fieldName,
    );
    const series =
      snapshot.specification.encoding.series?.field === fieldName
        ? null
        : snapshot.specification.encoding.series;
    if (!y.length) {
      setNotice("X-axis cannot replace the only Y-axis measure.");
      return;
    }
    updateEncoding({
      series,
      x: { field: field.name, type: encodingType(field) },
      y,
    });
  }

  function toggleY(field: ManualEditorField) {
    const current = snapshot.specification.encoding;
    const selected = current.y.some((measure) => measure.field === field.name);
    const y = selected
      ? current.y.filter((measure) => measure.field !== field.name)
      : [...current.y, { field: field.name, type: "number" as const }];
    updateEncoding({
      ...current,
      series: current.series?.field === field.name ? null : current.series,
      y,
    });
  }

  function saveVersion() {
    if (mappingIssues.length) {
      setNotice("Resolve mapping issues before saving.");
      return;
    }
    const revision = savedVersions.length + 1;
    const version: ManualChartVersion = {
      datasetVersionId: snapshot.specification.datasetVersionId,
      editorState: {
        presentation: snapshot.presentation ?? {
          axisNumberFormat: "standard",
          background: "#FFFFFF",
          barRadius: 8,
          chartSize: "ppt169",
          columnWidth: 72,
          shadow: "soft",
        },
        visibility: {
          hiddenDataIndices: [...snapshot.visibility.hiddenDataIndices],
          hiddenParts: [...snapshot.visibility.hiddenParts],
        },
      },
      revision,
      savedAt: new Date().toISOString(),
      specification: structuredClone(snapshot.specification),
      version: 1,
    };
    setSavedVersions((current) => [...current, version]);
    setNotice(`Chart version ${revision} is ready for Phase 14 persistence.`);
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <div className={styles.projectName}>
          <strong>{project.name}</strong>
          <span>Manual Chart Builder</span>
        </div>
        <div className={styles.toolbar} aria-label="Editor toolbar">
          <button
            disabled={!canUndoEditorHistory(history)}
            onClick={() => setHistory((current) => undoEditorHistory(current))}
            type="button"
          >
            ↶ Undo
          </button>
          <button
            disabled={!canRedoEditorHistory(history)}
            onClick={() => setHistory((current) => redoEditorHistory(current))}
            type="button"
          >
            ↷ Redo
          </button>
          <button onClick={() => setHelpOpen(true)} type="button">
            ? Help
          </button>
          <button
            className={styles.saveButton}
            onClick={saveVersion}
            type="button"
          >
            Save version
          </button>
          <button disabled title="Export begins in Phase 17" type="button">
            Export
          </button>
        </div>
      </header>

      <section className={styles.editorShell}>
        <aside className={styles.panel}>
          <div className={styles.panelHeading}>
            <span>01 · Chart & style</span>
            <h2>Design controls</h2>
          </div>

          <label>
            Chart type
            <select
              aria-label="Chart type"
              onChange={(event) =>
                commit(
                  updateChartType(
                    snapshot,
                    event.target.value as Tier1ChartType,
                  ),
                  "Chart type updated.",
                )
              }
              value={snapshot.specification.chartType}
            >
              {TIER_1_CHART_TYPES.map((chartType) => (
                <option key={chartType} value={chartType}>
                  {chartType}
                </option>
              ))}
            </select>
          </label>

          <label>
            Title
            <input
              aria-label="Chart title"
              onChange={(event) =>
                updateSpecification(
                  (specification) => ({
                    ...specification,
                    content: {
                      ...specification.content,
                      title: event.target.value || "Untitled chart",
                    },
                  }),
                  "Title updated.",
                )
              }
              value={snapshot.specification.content.title}
            />
          </label>

          <label>
            Subtitle
            <input
              aria-label="Chart subtitle"
              onChange={(event) =>
                updateSpecification(
                  (specification) => ({
                    ...specification,
                    content: {
                      ...specification.content,
                      subtitle: event.target.value,
                    },
                  }),
                  "Subtitle updated.",
                )
              }
              value={snapshot.specification.content.subtitle}
            />
          </label>

          <fieldset>
            <legend>Preset</legend>
            <div className={styles.presetGrid}>
              {Object.values(CHART_PRESET_DEFINITIONS).map((preset) => (
                <button
                  aria-pressed={
                    snapshot.specification.style.preset === preset.id
                  }
                  key={preset.id}
                  onClick={() =>
                    commit(
                      updateChartPreset(snapshot, preset.id, preset.palette),
                      `${preset.name} applied.`,
                    )
                  }
                  type="button"
                >
                  <i style={{ background: preset.palette[0] }} />
                  {preset.name}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Palette</legend>
            <div className={styles.palette}>
              {(snapshot.specification.style.palette ?? []).map(
                (color, index) => (
                  <input
                    aria-label={`Palette color ${index + 1}`}
                    key={`${index}-${color}`}
                    onChange={(event) => {
                      const palette = [
                        ...(snapshot.specification.style.palette ?? []),
                      ];
                      palette[index] = event.target.value.toUpperCase();
                      commit(
                        updateChartStyle(snapshot, { palette }),
                        "Chart palette overridden.",
                      );
                    }}
                    type="color"
                    value={color}
                  />
                ),
              )}
            </div>
          </fieldset>

          <div className={styles.toggleGrid}>
            {(["showLabels", "showLegend", "showGrid"] as const).map(
              (control) => (
                <label key={control}>
                  <input
                    checked={snapshot.specification.style[control] ?? false}
                    onChange={(event) =>
                      commit(
                        updateChartStyle(snapshot, {
                          [control]: event.target.checked,
                        }),
                        `${control} updated.`,
                      )
                    }
                    type="checkbox"
                  />
                  {control.replace("show", "")}
                </label>
              ),
            )}
          </div>
        </aside>

        <section className={styles.center}>
          <div className={styles.stageToolbar}>
            <span>Live preview</span>
            <div>
              {CHART_SIZE_PRESETS.map((size) => (
                <button
                  aria-pressed={snapshot.presentation?.chartSize === size}
                  key={size}
                  onClick={() =>
                    commit(
                      updateChartPresentation(snapshot, { chartSize: size }),
                      `${SIZE_LABELS[size]} canvas selected.`,
                    )
                  }
                  type="button"
                >
                  {SIZE_LABELS[size]}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.stage}>
            <article
              className={stageClass}
              data-shadow={snapshot.presentation?.shadow}
              style={{
                background: snapshot.presentation?.background ?? "#FFFFFF",
              }}
            >
              {!snapshot.visibility.hiddenParts.includes("title") ? (
                <h1>{snapshot.specification.content.title}</h1>
              ) : null}
              {!snapshot.visibility.hiddenParts.includes("subtitle") ? (
                <p>{snapshot.specification.content.subtitle}</p>
              ) : null}
              <div className={styles.canvasWrap}>
                <ChartCanvas
                  data={data}
                  label="Manual chart live preview"
                  snapshot={snapshot}
                />
              </div>
              <footer>
                <span>
                  Dataset {snapshot.specification.datasetVersionId.slice(0, 8)}
                </span>
                <b>{snapshot.specification.chartType}</b>
              </footer>
            </article>
          </div>
        </section>

        <aside className={styles.panel}>
          <div className={styles.panelHeading}>
            <span>02 · Data & elements</span>
            <h2>Mapping inspector</h2>
          </div>

          <label>
            X-axis
            <select
              aria-label="X-axis"
              onChange={(event) => setX(event.target.value)}
              value={snapshot.specification.encoding.x.field}
            >
              {fields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.sourceName}
                </option>
              ))}
            </select>
          </label>

          <fieldset>
            <legend>Y-axis measures</legend>
            <div className={styles.fieldList}>
              {numericFields.map((field) => (
                <label key={field.name}>
                  <input
                    checked={snapshot.specification.encoding.y.some(
                      (measure) => measure.field === field.name,
                    )}
                    onChange={() => toggleY(field)}
                    type="checkbox"
                  />
                  {field.sourceName}
                </label>
              ))}
            </div>
          </fieldset>

          <label>
            Series
            <select
              aria-label="Series"
              onChange={(event) => {
                const field = fields.find(
                  (candidate) => candidate.name === event.target.value,
                );
                updateEncoding({
                  ...snapshot.specification.encoding,
                  series: field
                    ? { field: field.name, type: "category" }
                    : null,
                });
              }}
              value={snapshot.specification.encoding.series?.field ?? ""}
            >
              <option value="">None</option>
              {categoryFields
                .filter(
                  (field) =>
                    field.name !== snapshot.specification.encoding.x.field,
                )
                .map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.sourceName}
                  </option>
                ))}
            </select>
          </label>

          <div
            className={styles.mappingStatus}
            data-valid={mappingIssues.length === 0}
          >
            <b>{mappingIssues.length ? "Mapping blocked" : "Mapping valid"}</b>
            <span>
              {mappingIssues[0] ??
                "Normalized fields are compatible with this chart."}
            </span>
          </div>

          <label>
            Axis format
            <select
              aria-label="Axis format"
              onChange={(event) =>
                commit(
                  updateChartPresentation(snapshot, {
                    axisNumberFormat: event.target.value as NonNullable<
                      ChartEditorSnapshot["presentation"]
                    >["axisNumberFormat"],
                  }),
                  "Axis number format updated.",
                )
              }
              value={snapshot.presentation?.axisNumberFormat}
            >
              {AXIS_NUMBER_FORMATS.map((format) => (
                <option key={format}>{format}</option>
              ))}
            </select>
          </label>

          <div className={styles.rangeGrid}>
            <label>
              Column width
              <input
                aria-label="Column width"
                max="100"
                min="20"
                onChange={(event) =>
                  commit(
                    updateChartPresentation(snapshot, {
                      columnWidth: Number(event.target.value),
                    }),
                    "Column width updated.",
                  )
                }
                type="range"
                value={snapshot.presentation?.columnWidth}
              />
            </label>
            <label>
              Bar radius
              <input
                aria-label="Bar radius"
                max="28"
                min="0"
                onChange={(event) =>
                  commit(
                    updateChartPresentation(snapshot, {
                      barRadius: Number(event.target.value),
                    }),
                    "Bar radius updated.",
                  )
                }
                type="range"
                value={snapshot.presentation?.barRadius}
              />
            </label>
          </div>

          <div className={styles.twoColumns}>
            <label>
              Shadow
              <select
                aria-label="Chart shadow"
                onChange={(event) =>
                  commit(
                    updateChartPresentation(snapshot, {
                      shadow: event.target.value as NonNullable<
                        ChartEditorSnapshot["presentation"]
                      >["shadow"],
                    }),
                    "Chart shadow updated.",
                  )
                }
                value={snapshot.presentation?.shadow}
              >
                {CHART_SHADOWS.map((shadow) => (
                  <option key={shadow}>{shadow}</option>
                ))}
              </select>
            </label>
            <label>
              Background
              <input
                aria-label="Chart background"
                onChange={(event) =>
                  commit(
                    updateChartPresentation(snapshot, {
                      background: event.target.value.toUpperCase(),
                    }),
                    "Chart background updated.",
                  )
                }
                type="color"
                value={snapshot.presentation?.background}
              />
            </label>
          </div>

          <fieldset>
            <legend>Element visibility</legend>
            <div className={styles.elementGrid}>
              {CHART_ELEMENT_PARTS.map((part) => (
                <button
                  aria-pressed={!snapshot.visibility.hiddenParts.includes(part)}
                  key={part}
                  onClick={() =>
                    commit(
                      toggleChartElement(snapshot, part),
                      `${part} visibility updated.`,
                    )
                  }
                  type="button"
                >
                  {snapshot.visibility.hiddenParts.includes(part) ? "○" : "●"}{" "}
                  {part}
                </button>
              ))}
            </div>
          </fieldset>
        </aside>
      </section>

      <aside className={styles.statusBar} aria-live="polite">
        <div>
          <b>{savedVersions.length} saved this session</b>
          <span>{notice}</span>
        </div>
        <span>
          History {history.cursor + 1}/{history.snapshots.length}
        </span>
      </aside>

      {helpOpen ? (
        <div className={styles.modalBackdrop} role="presentation">
          <section
            aria-labelledby="manual-help-title"
            aria-modal="true"
            className={styles.helpModal}
            role="dialog"
          >
            <span>{help.family}</span>
            <h2 id="manual-help-title">{help.name}</h2>
            <p>{help.what}</p>
            <dl>
              <div>
                <dt>Use it when</dt>
                <dd>{help.use}</dd>
              </div>
              <div>
                <dt>Avoid it when</dt>
                <dd>{help.avoid}</dd>
              </div>
              <div>
                <dt>Read it</dt>
                <dd>{help.read}</dd>
              </div>
            </dl>
            <button onClick={() => setHelpOpen(false)} type="button">
              Return to editor
            </button>
          </section>
        </div>
      ) : null}
    </main>
  );
}
