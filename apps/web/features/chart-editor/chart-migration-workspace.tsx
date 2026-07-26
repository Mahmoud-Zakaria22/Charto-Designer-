"use client";

import {
  CHART_PRESET_DEFINITIONS,
  TIER_1_CHART_TYPES,
  applyAutoDesign,
  canRedoEditorHistory,
  canUndoEditorHistory,
  commitEditorSnapshot,
  createEditorHistory,
  currentEditorSnapshot,
  getChartHelp,
  getChartPreset,
  redoEditorHistory,
  toggleChartDataItem,
  toggleChartElement,
  undoEditorHistory,
  updateChartPreset,
  updateChartStyle,
  updateChartType,
  type ChartEditorHistory,
  type ChartEditorSnapshot,
  type ChartElementPart,
  type Tier1ChartType,
} from "@charto/chart-core";
import { BrandLogo, Button, Modal, Select } from "@charto/design-system";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ChartCanvas } from "./chart-canvas";
import styles from "./chart-migration-workspace.module.css";
import { MIGRATION_SAMPLE_DATA, createMigrationSnapshot } from "./sample-data";

const CHART_NAMES: Record<Tier1ChartType, string> = {
  area: "Area",
  bar: "Column",
  bubble: "Bubble",
  combo: "Column + line",
  doughnut: "Doughnut",
  horizontalBar: "Horizontal bar",
  line: "Line",
  pie: "Pie",
  polarArea: "Polar area",
  radar: "Radar",
  scatter: "Scatter",
  stackedBar: "Stacked column",
  treemap: "Treemap",
};

const ELEMENT_LABELS: Record<ChartElementPart, string> = {
  grid: "Grid",
  labels: "Labels",
  legend: "Legend",
  subtitle: "Subtitle",
  title: "Title",
  typeBadge: "Type badge",
  xAxis: "X axis",
  yAxis: "Y axis",
};

function isFormTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.matches("input, textarea, select") || target.isContentEditable)
  );
}

function ComparisonCard({
  chartType,
  creative,
}: {
  chartType: Tier1ChartType;
  creative: boolean;
}) {
  const snapshot = useMemo(
    () => createMigrationSnapshot(chartType, creative),
    [chartType, creative],
  );
  const preset = getChartPreset(snapshot.specification.style.preset);

  return (
    <article
      className={`${styles.comparisonCard} ${preset.dark ? styles.darkCard : ""}`}
      data-chart-type={chartType}
      style={{ background: preset.background }}
    >
      <header className={styles.comparisonHeader}>
        <div>
          <span>Tier 1 · Chart.js</span>
          <h3>{CHART_NAMES[chartType]}</h3>
        </div>
        <i style={{ background: preset.palette[0] }} />
      </header>
      <div className={styles.miniCanvas}>
        <ChartCanvas
          data={MIGRATION_SAMPLE_DATA}
          label={`${CHART_NAMES[chartType]} comparison chart`}
          snapshot={snapshot}
        />
      </div>
    </article>
  );
}

export function ChartMigrationWorkspace() {
  const [history, setHistory] = useState<ChartEditorHistory>(() =>
    createEditorHistory(createMigrationSnapshot()),
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [elementControlsOpen, setElementControlsOpen] = useState(false);
  const [notice, setNotice] = useState(
    "Shared specification loaded from an immutable dataset version.",
  );
  const snapshot = currentEditorSnapshot(history);
  const chartType = snapshot.specification.chartType as Tier1ChartType;
  const preset = getChartPreset(snapshot.specification.style.preset);
  const help = getChartHelp(chartType);

  const commit = useCallback((next: ChartEditorSnapshot) => {
    setHistory((current) => commitEditorSnapshot(current, next));
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((!event.ctrlKey && !event.metaKey) || isFormTarget(event.target)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        setHistory((current) => undoEditorHistory(current));
      } else if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        setHistory((current) => redoEditorHistory(current));
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handlePreset(id: "creativeLab" | "executive") {
    const definition = CHART_PRESET_DEFINITIONS[id];
    commit(updateChartPreset(snapshot, definition.id, definition.palette));
    setNotice(`${definition.name} applied without replacing the Brand Pack.`);
  }

  function handleAutoDesign() {
    const result = applyAutoDesign(snapshot, MIGRATION_SAMPLE_DATA);
    commit(result.snapshot);
    setNotice(result.explanation);
  }

  function handleVisibility(
    key: "showGrid" | "showLabels" | "showLegend",
    value: boolean,
  ) {
    commit(updateChartStyle(snapshot, { [key]: value }));
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <BrandLogo compact />
        <div className={styles.topbarCopy}>
          <strong>Chart engine migration</strong>
          <span>Phase 10 review surface · specification v1</span>
        </div>
        <span className={styles.statusPill}>13 Tier 1 charts</span>
      </header>

      <section className={styles.intro}>
        <div>
          <span className={styles.eyebrow}>Charto chart studio</span>
          <h1>Existing behavior, now typed.</h1>
          <p>
            The audited Chart.js system now consumes normalized rows and the
            shared engine-independent specification. This surface proves the
            migration before the later manual builder begins.
          </p>
        </div>
        <div className={styles.introStats}>
          <span>
            <b>13</b> Tier 1 types
          </span>
          <span>
            <b>60</b> undo snapshots
          </span>
          <span>
            <b>0</b> raw uploads
          </span>
        </div>
      </section>

      <section className={styles.workspace}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeading}>
            <span>Design controls</span>
            <strong>Chart settings</strong>
          </div>

          <Select
            label="Chart type"
            onChange={(event) =>
              commit(
                updateChartType(
                  snapshot,
                  event.currentTarget.value as Tier1ChartType,
                ),
              )
            }
            value={chartType}
          >
            {TIER_1_CHART_TYPES.map((type) => (
              <option key={type} value={type}>
                {CHART_NAMES[type]}
              </option>
            ))}
          </Select>

          <fieldset className={styles.fieldset}>
            <legend>Design preset</legend>
            <div className={styles.presetGrid}>
              {(["executive", "creativeLab"] as const).map((id) => {
                const definition = CHART_PRESET_DEFINITIONS[id];
                return (
                  <button
                    aria-pressed={preset.id === id}
                    className={styles.presetButton}
                    key={id}
                    onClick={() => handlePreset(id)}
                    type="button"
                  >
                    <span>
                      {definition.palette.slice(0, 4).map((color) => (
                        <i key={color} style={{ background: color }} />
                      ))}
                    </span>
                    {definition.name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Visibility</legend>
            {(
              [
                ["showLabels", "Data labels"],
                ["showLegend", "Legend"],
                ["showGrid", "Grid lines"],
              ] as const
            ).map(([key, label]) => (
              <label className={styles.switchRow} key={key}>
                <span>{label}</span>
                <input
                  checked={snapshot.specification.style[key] ?? false}
                  onChange={(event) =>
                    handleVisibility(key, event.currentTarget.checked)
                  }
                  type="checkbox"
                />
              </label>
            ))}
          </fieldset>

          <div className={styles.palette}>
            <span>Active palette</span>
            <div>
              {(snapshot.specification.style.palette ?? preset.palette).map(
                (color) => (
                  <i key={color} style={{ background: color }} title={color} />
                ),
              )}
            </div>
          </div>
        </aside>

        <div className={styles.editor}>
          <div className={styles.toolbar}>
            <div>
              <Button
                disabled={!canUndoEditorHistory(history)}
                onClick={() =>
                  setHistory((current) => undoEditorHistory(current))
                }
                variant="ghost"
              >
                ↶ Undo
              </Button>
              <Button
                disabled={!canRedoEditorHistory(history)}
                onClick={() =>
                  setHistory((current) => redoEditorHistory(current))
                }
                variant="ghost"
              >
                ↷ Redo
              </Button>
            </div>
            <div>
              <Button onClick={handleAutoDesign} variant="gold">
                ✦ Auto Design
              </Button>
              <Button onClick={() => setHelpOpen(true)} variant="secondary">
                ? Explain chart
              </Button>
              <Button
                aria-pressed={elementControlsOpen}
                onClick={() => setElementControlsOpen((open) => !open)}
                variant="secondary"
              >
                ◉ Elements
              </Button>
            </div>
          </div>

          <p aria-live="polite" className={styles.notice}>
            {notice}
          </p>

          <article
            className={`${styles.stage} ${preset.dark ? styles.darkStage : ""}`}
            style={{ background: preset.background }}
          >
            <div className={styles.stageGlow} />
            <header className={styles.chartHeading}>
              <div>
                {!snapshot.visibility.hiddenParts.includes("typeBadge") && (
                  <span>{CHART_NAMES[chartType]}</span>
                )}
                {!snapshot.visibility.hiddenParts.includes("title") && (
                  <h2>{snapshot.specification.content.title}</h2>
                )}
                {!snapshot.visibility.hiddenParts.includes("subtitle") && (
                  <p>{snapshot.specification.content.subtitle}</p>
                )}
              </div>
              <i style={{ background: preset.palette[0] }} />
            </header>

            {elementControlsOpen && (
              <div className={styles.elementPanel}>
                {(
                  [
                    "title",
                    "subtitle",
                    "typeBadge",
                    "xAxis",
                    "yAxis",
                    "legend",
                    "labels",
                    "grid",
                  ] as ChartElementPart[]
                ).map((part) => {
                  const hidden = snapshot.visibility.hiddenParts.includes(part);
                  return (
                    <button
                      aria-label={ELEMENT_LABELS[part]}
                      aria-pressed={!hidden}
                      key={part}
                      onClick={() => commit(toggleChartElement(snapshot, part))}
                      type="button"
                    >
                      {hidden ? "○" : "●"} {ELEMENT_LABELS[part]}
                    </button>
                  );
                })}
              </div>
            )}

            <div className={styles.mainCanvas}>
              <ChartCanvas
                data={MIGRATION_SAMPLE_DATA}
                label={`${CHART_NAMES[chartType]} chart preview`}
                snapshot={snapshot}
              />
            </div>

            <footer className={styles.dataVisibility}>
              <span>Data items</span>
              <div>
                {MIGRATION_SAMPLE_DATA.rows.map((row, index) => {
                  const hidden =
                    snapshot.visibility.hiddenDataIndices.includes(index);
                  return (
                    <button
                      aria-pressed={!hidden}
                      key={String(row.category)}
                      onClick={() =>
                        commit(toggleChartDataItem(snapshot, index))
                      }
                      type="button"
                    >
                      {hidden ? "○" : "●"} {String(row.category)}
                    </button>
                  );
                })}
              </div>
            </footer>
          </article>
        </div>
      </section>

      <section className={styles.comparison}>
        <div className={styles.comparisonTitle}>
          <div>
            <span className={styles.eyebrow}>Visual comparison matrix</span>
            <h2>Every Tier 1 adapter, one visual language.</h2>
          </div>
          <p>
            Executive foundations alternate with Creative Lab cards to prove
            palette and dark-surface behavior across the complete first tier.
          </p>
        </div>
        <div className={styles.comparisonGrid}>
          {TIER_1_CHART_TYPES.map((type, index) => (
            <ComparisonCard
              chartType={type}
              creative={index % 4 === 3}
              key={type}
            />
          ))}
        </div>
      </section>

      <Modal
        description={`${help.family} family · paste-ready format included`}
        footer={
          <Button onClick={() => setHelpOpen(false)} variant="primary">
            Return to chart
          </Button>
        }
        onClose={() => setHelpOpen(false)}
        open={helpOpen}
        title={help.name}
      >
        <div className={styles.helpGrid}>
          <section>
            <strong>What it is</strong>
            <p>{help.what}</p>
          </section>
          <section>
            <strong>How to read it</strong>
            <p>{help.read}</p>
          </section>
          <section>
            <strong>When to use it</strong>
            <p>{help.use}</p>
          </section>
          <section>
            <strong>When to avoid it</strong>
            <p>{help.avoid}</p>
          </section>
          <pre>{help.sample}</pre>
        </div>
      </Modal>
    </main>
  );
}
