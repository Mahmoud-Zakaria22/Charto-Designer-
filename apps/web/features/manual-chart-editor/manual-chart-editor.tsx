"use client";

import {
  AXIS_NUMBER_FORMATS,
  CHART_COLOR_STYLES,
  CHART_COLUMN_SHAPES,
  CHART_ELEMENT_PARTS,
  CHART_LABEL_POSITIONS,
  CHART_LABEL_SHADOWS,
  CHART_LABEL_SHAPES,
  CHART_PRESET_DEFINITIONS,
  CHART_SHADOWS,
  CHART_SIZE_PRESETS,
  DEFAULT_CHART_PRESENTATION,
  SUPPORTED_CHART_TYPES,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshot,
  createEditorHistory,
  currentEditorSnapshot,
  getChartHelp,
  getChartPreset,
  redoEditorHistory,
  toggleChartElement,
  undoEditorHistory,
  updateChartPresentation,
  updateChartPreset,
  updateChartStyle,
  updateChartType,
  type ChartEditorHistory,
  type ChartEditorSnapshot,
  type SupportedChartType,
} from "@charto/chart-core";
import type { ChartEncoding, ChartSpecification } from "@charto/contracts";
import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";

import { BrandLogo } from "@/components/ui/charto";
import { ChartCanvas } from "@/features/chart-editor/chart-canvas";

import {
  downloadExportAsset,
  exportManualChart,
  saveManualChartVersion,
} from "./export-client";
import { validateManualMapping } from "./mapping";
import styles from "./manual-chart-editor.module.css";
import type { ManualEditorField, ManualEditorModel } from "./types";

const SIZE_LABELS = {
  ppt169: "PPT 16:9",
  ppt43: "PPT 4:3",
  square: "Square",
  story: "Story",
} as const;

const ELEMENT_LABELS = {
  grid: ["Grid lines", "Plot guides"],
  labels: ["Data labels", "Values on marks"],
  legend: ["Legend", "Series key"],
  subtitle: ["Subtitle", "Supporting context"],
  title: ["Title", "Chart heading"],
  typeBadge: ["Chart badge", "Footer chart type"],
  xAxis: ["X axis", "Categories and ticks"],
  yAxis: ["Y axis", "Values and ticks"],
} as const;

type ExportFormat = "png" | "pptx";

function encodingType(field: ManualEditorField) {
  return field.inferredType === "number" || field.inferredType === "integer"
    ? ("number" as const)
    : ("category" as const);
}

export function ManualChartEditor({
  brandPack,
  data,
  fields,
  initialSnapshot,
  navigation,
  project,
}: ManualEditorModel) {
  const [history, setHistory] = useState<ChartEditorHistory>(() =>
    createEditorHistory(initialSnapshot),
  );
  const [chartId, setChartId] = useState<string | null>(null);
  const [savedVersion, setSavedVersion] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [transparentBackground, setTransparentBackground] = useState(false);
  const [requestPending, setRequestPending] = useState(false);
  const [notice, setNotice] = useState(
    "Every control updates the shared chart preview.",
  );
  const snapshot = currentEditorSnapshot(history);
  const mappingIssues = validateManualMapping(
    snapshot.specification.encoding,
    fields,
  );
  const help = getChartHelp(
    snapshot.specification.chartType as SupportedChartType,
  );
  const activePreset = getChartPreset(snapshot.specification.style.preset);
  const usesBrandColors =
    brandPack.lockBrandColors &&
    snapshot.specification.style.lockBrandColors !== false;
  const activePalette = snapshot.specification.style.palette?.length
    ? snapshot.specification.style.palette
    : brandPack.palette;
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

  function versionRequest() {
    return {
      chartId,
      editorState: {
        presentation: snapshot.presentation ?? DEFAULT_CHART_PRESENTATION,
        visibility: {
          hiddenDataIndices: [...snapshot.visibility.hiddenDataIndices],
          hiddenParts: [...snapshot.visibility.hiddenParts],
        },
      },
      name: snapshot.specification.content.title.slice(0, 120),
      specification: snapshot.specification,
    };
  }

  async function saveVersion() {
    if (mappingIssues.length) {
      setNotice("Resolve mapping issues before saving.");
      return;
    }
    setRequestPending(true);
    try {
      const saved = await saveManualChartVersion(project.id, versionRequest());
      setChartId(saved.chartId);
      setSavedVersion(saved.version);
      setNotice(`Chart version ${saved.version} saved to this project.`);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "The chart could not be saved.",
      );
    } finally {
      setRequestPending(false);
    }
  }

  async function runExport() {
    if (mappingIssues.length) {
      setNotice("Resolve mapping issues before exporting.");
      return;
    }
    setRequestPending(true);
    setNotice(`Preparing ${exportFormat.toUpperCase()} export…`);
    try {
      const exported = await exportManualChart(project.id, {
        ...versionRequest(),
        format: exportFormat,
        transparentBackground,
      });
      setChartId(exported.chartId);
      setSavedVersion(exported.version);
      downloadExportAsset(exported);
      setExportOpen(false);
      setNotice(
        `${exported.filename} downloaded from chart version ${exported.version}.${
          exported.warningCount
            ? ` ${exported.warningCount} compatibility notice applies to this PowerPoint.`
            : ""
        }`,
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "The export could not be created.",
      );
    } finally {
      setRequestPending(false);
    }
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
        {navigation ? (
          <Link href={navigation.recommendationsHref}>
            ← Recommended charts
          </Link>
        ) : null}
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
            disabled={requestPending}
            onClick={saveVersion}
            type="button"
          >
            {requestPending ? "Working…" : "Save version"}
          </button>
          <button
            className={styles.exportButton}
            disabled={requestPending}
            onClick={() => setExportOpen(true)}
            type="button"
          >
            Export ↓
          </button>
        </div>
      </header>

      <section className={styles.editorShell}>
        <aside className={styles.panel}>
          <div className={styles.panelHeading}>
            <span>01 · Chart & style</span>
            <h2>Design controls</h2>
          </div>

          <section
            className={styles.brandStatus}
            aria-label="Applied Brand Pack"
          >
            <div>
              <span>Brand Pack applied</span>
              <b>{brandPack.name}</b>
              <small>
                Version {brandPack.version} ·{" "}
                {usesBrandColors
                  ? "colors locked"
                  : brandPack.lockBrandColors
                    ? "alternative colors enabled"
                    : "chart overrides allowed"}
              </small>
            </div>
            <div className={styles.brandPalette} aria-label="Brand colors">
              {brandPack.palette.map((color, index) => (
                <i
                  aria-label={`Brand color ${index + 1}: ${color}`}
                  key={`${color}-${index}`}
                  style={{ background: color }}
                  title={color}
                />
              ))}
            </div>
          </section>

          {brandPack.lockBrandColors ? (
            <section className={styles.colorMode}>
              <div>
                <span>Chart color mode</span>
                <b>
                  {usesBrandColors
                    ? "Use Brand Pack colors"
                    : "Use alternative colors"}
                </b>
                <small>
                  {usesBrandColors
                    ? "Keep this chart synchronized with the project identity."
                    : "This chart has its own editable palette. The Brand Pack is unchanged."}
                </small>
              </div>
              <button
                aria-pressed={!usesBrandColors}
                onClick={() => {
                  if (usesBrandColors) {
                    commit(
                      updateChartStyle(snapshot, {
                        lockBrandColors: false,
                        palette: [...activePreset.palette],
                      }),
                      "Alternative chart colors unlocked. The project Brand Pack remains unchanged.",
                    );
                    return;
                  }
                  commit(
                    updateChartStyle(snapshot, {
                      lockBrandColors: true,
                      palette: [...brandPack.palette],
                    }),
                    "Brand Pack colors restored and locked for this chart.",
                  );
                }}
                type="button"
              >
                {usesBrandColors
                  ? "Unlock alternative colors"
                  : "Restore Brand Pack colors"}
              </button>
            </section>
          ) : null}

          <label>
            Chart type
            <select
              aria-label="Chart type"
              onChange={(event) =>
                commit(
                  updateChartType(
                    snapshot,
                    event.target.value as SupportedChartType,
                  ),
                  "Chart type updated.",
                )
              }
              value={snapshot.specification.chartType}
            >
              {SUPPORTED_CHART_TYPES.map((chartType) => (
                <option key={chartType} value={chartType}>
                  {getChartHelp(chartType).name}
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
                  onClick={() => {
                    const palette = usesBrandColors
                      ? brandPack.palette
                      : preset.palette;
                    let next = updateChartPreset(snapshot, preset.id, palette);
                    if (/^#[0-9a-fA-F]{6}$/u.test(preset.background)) {
                      next = updateChartPresentation(next, {
                        background: preset.background.toUpperCase(),
                      });
                    }
                    commit(
                      next,
                      usesBrandColors
                        ? `${preset.name} layout applied with Brand Pack colors preserved.`
                        : `${preset.name} applied.`,
                    );
                  }}
                  type="button"
                >
                  <i style={{ background: preset.palette[0] }} />
                  {preset.name}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>
              Palette{" "}
              {usesBrandColors ? (
                <span className={styles.lockedLabel}>Locked by Brand Pack</span>
              ) : (
                <span className={styles.unlockedLabel}>Chart colors</span>
              )}
            </legend>
            <div className={styles.palette}>
              {activePalette.map((color, index) => (
                <label className={styles.paletteItem} key={`${index}-${color}`}>
                  <input
                    aria-label={`Palette color ${index + 1}`}
                    disabled={usesBrandColors}
                    onChange={(event) => {
                      const palette = [...activePalette];
                      palette[index] = event.target.value.toUpperCase();
                      commit(
                        updateChartStyle(snapshot, {
                          lockBrandColors: false,
                          palette,
                        }),
                        "Chart palette overridden.",
                      );
                    }}
                    type="color"
                    value={color}
                  />
                  <span>{color}</span>
                </label>
              ))}
            </div>
            {usesBrandColors ? (
              <p className={styles.fieldHint}>
                Unlock alternative colors above to polish only this chart, or
                edit the Brand Pack to change every future chart consistently.
              </p>
            ) : (
              <p className={styles.fieldHint}>
                Alternative colors apply only to this chart and are saved with
                its version.
              </p>
            )}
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

          <fieldset>
            <legend>Chart finish</legend>
            <div className={styles.finishGrid}>
              <label>
                Color treatment
                <select
                  aria-label="Color treatment"
                  onChange={(event) =>
                    commit(
                      updateChartPresentation(snapshot, {
                        colorStyle: event.target.value as NonNullable<
                          ChartEditorSnapshot["presentation"]
                        >["colorStyle"],
                      }),
                      "Color treatment updated.",
                    )
                  }
                  value={snapshot.presentation?.colorStyle}
                >
                  {CHART_COLOR_STYLES.map((style) => (
                    <option key={style}>{style}</option>
                  ))}
                </select>
              </label>
              <label>
                Column shape
                <select
                  aria-label="Column shape"
                  onChange={(event) =>
                    commit(
                      updateChartPresentation(snapshot, {
                        columnShape: event.target.value as NonNullable<
                          ChartEditorSnapshot["presentation"]
                        >["columnShape"],
                      }),
                      "Column shape updated.",
                    )
                  }
                  value={snapshot.presentation?.columnShape}
                >
                  {CHART_COLUMN_SHAPES.map((shape) => (
                    <option key={shape}>{shape}</option>
                  ))}
                </select>
              </label>
              <label>
                Label position
                <select
                  aria-label="Label position"
                  onChange={(event) =>
                    commit(
                      updateChartPresentation(snapshot, {
                        labelPosition: event.target.value as NonNullable<
                          ChartEditorSnapshot["presentation"]
                        >["labelPosition"],
                      }),
                      "Label position updated.",
                    )
                  }
                  value={snapshot.presentation?.labelPosition}
                >
                  {CHART_LABEL_POSITIONS.map((position) => (
                    <option key={position}>{position}</option>
                  ))}
                </select>
              </label>
              <label>
                Label shape
                <select
                  aria-label="Label shape"
                  onChange={(event) =>
                    commit(
                      updateChartPresentation(snapshot, {
                        labelShape: event.target.value as NonNullable<
                          ChartEditorSnapshot["presentation"]
                        >["labelShape"],
                      }),
                      "Label shape updated.",
                    )
                  }
                  value={snapshot.presentation?.labelShape}
                >
                  {CHART_LABEL_SHAPES.map((shape) => (
                    <option key={shape}>{shape}</option>
                  ))}
                </select>
              </label>
              <label>
                Label shadow
                <select
                  aria-label="Label shadow"
                  onChange={(event) =>
                    commit(
                      updateChartPresentation(snapshot, {
                        labelShadow: event.target.value as NonNullable<
                          ChartEditorSnapshot["presentation"]
                        >["labelShadow"],
                      }),
                      "Label shadow updated.",
                    )
                  }
                  value={snapshot.presentation?.labelShadow}
                >
                  {CHART_LABEL_SHADOWS.map((shadow) => (
                    <option key={shadow}>{shadow}</option>
                  ))}
                </select>
              </label>
            </div>
          </fieldset>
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
              data-dark={activePreset.dark}
              data-shadow={snapshot.presentation?.shadow}
              style={
                {
                  "--chart-brand-accent": activePalette[1] ?? activePalette[0],
                  "--chart-brand-primary": activePalette[0],
                  background: snapshot.presentation?.background ?? "#FFFFFF",
                } as CSSProperties
              }
            >
              <div className={styles.chartBrandLine} aria-hidden="true">
                {activePalette.slice(0, 6).map((color, index) => (
                  <i key={`${color}-${index}`} style={{ background: color }} />
                ))}
              </div>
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
                  {brandPack.name} · Dataset{" "}
                  {snapshot.specification.datasetVersionId.slice(0, 8)}
                </span>
                {!snapshot.visibility.hiddenParts.includes("typeBadge") ? (
                  <b>{snapshot.specification.chartType}</b>
                ) : null}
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
            <legend>Chart elements</legend>
            <div className={styles.elementHeading}>
              <span>Visible in preview and export</span>
              <button
                onClick={() => {
                  const hidden = [...snapshot.visibility.hiddenParts];
                  if (!hidden.length) {
                    setNotice("Every chart element is already visible.");
                    return;
                  }
                  let next = snapshot;
                  for (const part of hidden) {
                    next = toggleChartElement(next, part);
                  }
                  commit(next, "All chart elements restored.");
                }}
                type="button"
              >
                Show all
              </button>
            </div>
            <p className={styles.fieldHint}>
              Hide anything that does not help the story. These choices are
              saved with the chart version.
            </p>
            <div className={styles.elementGrid}>
              {CHART_ELEMENT_PARTS.map((part) => {
                const visible = !snapshot.visibility.hiddenParts.includes(part);
                const [label, description] = ELEMENT_LABELS[part];
                return (
                  <button
                    aria-label={`${visible ? "Hide" : "Show"} ${label}`}
                    aria-pressed={visible}
                    key={part}
                    onClick={() =>
                      commit(
                        toggleChartElement(snapshot, part),
                        `${label} ${visible ? "hidden" : "shown"}.`,
                      )
                    }
                    type="button"
                  >
                    <span>
                      <b>{label}</b>
                      <small>{description}</small>
                    </span>
                    <i aria-hidden="true">{visible ? "On" : "Off"}</i>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </aside>
      </section>

      <aside className={styles.statusBar} aria-live="polite">
        <div>
          <b>
            {savedVersion
              ? `Saved chart · version ${savedVersion}`
              : "Unsaved chart"}
          </b>
          <span>{notice}</span>
        </div>
        <span>
          History {history.cursor + 1}/{history.snapshots.length}
        </span>
      </aside>

      {exportOpen ? (
        <div className={styles.modalBackdrop} role="presentation">
          <section
            aria-labelledby="manual-export-title"
            aria-modal="true"
            className={styles.exportModal}
            role="dialog"
          >
            <span>Presentation-ready output</span>
            <h2 id="manual-export-title">Export this chart</h2>
            <p>
              Charto saves an immutable chart version first, then creates the
              file through the secure export engine.
            </p>
            <div className={styles.exportChoices}>
              <button
                aria-pressed={exportFormat === "png"}
                onClick={() => setExportFormat("png")}
                type="button"
              >
                <b>PNG image</b>
                <small>Sharp 1600 × 900 image for slides and documents</small>
              </button>
              <button
                aria-pressed={exportFormat === "pptx"}
                onClick={() => setExportFormat("pptx")}
                type="button"
              >
                <b>PowerPoint</b>
                <small>
                  Editable native chart when supported; high-resolution fallback
                  for advanced designs
                </small>
              </button>
            </div>
            <label
              className={styles.transparentChoice}
              data-disabled={exportFormat !== "png"}
            >
              <input
                checked={transparentBackground && exportFormat === "png"}
                disabled={exportFormat !== "png"}
                onChange={(event) =>
                  setTransparentBackground(event.target.checked)
                }
                type="checkbox"
              />
              <span>
                <b>Transparent background</b>
                <small>
                  Remove the canvas background so the PNG sits cleanly on any
                  slide color.
                </small>
              </span>
            </label>
            <div className={styles.exportModalActions}>
              <button
                disabled={requestPending}
                onClick={() => setExportOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className={styles.confirmExport}
                disabled={requestPending}
                onClick={runExport}
                type="button"
              >
                {requestPending
                  ? "Creating file…"
                  : `Download ${exportFormat.toUpperCase()}`}
              </button>
            </div>
          </section>
        </div>
      ) : null}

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
