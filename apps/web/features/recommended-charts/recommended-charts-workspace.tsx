"use client";

import type { ChartEditorSnapshot } from "@charto/chart-core";
import type { ChartSpecification, ChartType } from "@charto/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";

import { BrandLogo } from "@/components/ui/charto";
import { signOutAction } from "@/features/auth/actions";
import { ChartCanvas } from "@/features/chart-editor/chart-canvas";

import { applyBrandPackToSpecification } from "./brand-style";
import { getCompatiblePreview } from "./preview-boundary";
import styles from "./recommended-charts-workspace.module.css";
import type { RecommendedChartsModel, SaveReadyChartDraft } from "./types";

const CHART_NAMES: Partial<Record<ChartType, string>> = {
  combo: "Combo chart",
  groupedBar: "Grouped bars",
  stacked100: "100% stacked bars",
  stackedBar: "Stacked bars",
};

function chartName(chartType: ChartType) {
  return (
    CHART_NAMES[chartType] ??
    chartType
      .replace(/([a-z])([A-Z])/gu, "$1 $2")
      .replace(/^./u, (value) => value.toUpperCase())
  );
}

function createSnapshot(
  specification: ChartSpecification,
): ChartEditorSnapshot {
  return {
    specification,
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };
}

export function RecommendedChartsWorkspace({
  brandPack,
  data,
  navigation,
  previews,
  project,
  response,
}: RecommendedChartsModel) {
  const [rejected, setRejected] = useState<ChartType[]>([]);
  const [selected, setSelected] = useState<ChartType | null>(null);
  const [draft, setDraft] = useState<SaveReadyChartDraft | null>(null);
  const [notice, setNotice] = useState(
    "Choose a supported recommendation to create a chart draft.",
  );

  const previewMap = useMemo(
    () =>
      new Map(
        response.recommendations.map((candidate) => [
          candidate.chartType,
          getCompatiblePreview(
            previews,
            candidate.chartType,
            data,
            response.datasetVersionId,
          ),
        ]),
      ),
    [data, previews, response.datasetVersionId, response.recommendations],
  );
  const ranked = response.recommendations.filter(
    (candidate) => !rejected.includes(candidate.chartType),
  );

  function getBrandedSpecification(chartType: ChartType) {
    const specification = previewMap.get(chartType);
    return specification
      ? applyBrandPackToSpecification(specification, brandPack)
      : null;
  }

  function selectChart(chartType: ChartType) {
    setSelected(chartType);
    setDraft(null);
    setNotice(
      `${chartName(chartType)} selected. Its data binding remains on dataset version ${response.datasetVersionId.slice(0, 8)}.`,
    );
  }

  function requestCustomization(chartType: ChartType) {
    selectChart(chartType);
    setNotice(
      `${chartName(chartType)} is selected and ready for the manual designer.`,
    );
  }

  function saveDraft(chartType: ChartType) {
    const specification = getBrandedSpecification(chartType);
    if (!specification) return;
    setSelected(chartType);
    setDraft({
      datasetVersionId: response.datasetVersionId,
      source: "recommendation",
      specification,
    });
    setNotice(
      `${chartName(chartType)} is saved as an in-session, save-ready draft. Project persistence starts in Phase 14.`,
    );
  }

  function rejectChart(chartType: ChartType) {
    setRejected((current) => [...current, chartType]);
    if (selected === chartType) setSelected(null);
    if (draft?.specification.chartType === chartType) setDraft(null);
    setNotice(`${chartName(chartType)} removed from this review.`);
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <div className={styles.topbarCopy}>
          <strong>{project.name}</strong>
          <span>Recommended Charts</span>
        </div>
        <div className={styles.stepper} aria-label="Project workflow">
          <span>Data</span>
          <b aria-current="step">Recommend</b>
          <span>Design</span>
        </div>
        <form action={signOutAction} className={styles.sessionAction}>
          <button type="submit">Sign out</button>
        </form>
      </header>

      <section className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>Deterministic smart start</span>
          <h1>Strong options. Clear reasons.</h1>
          <p>
            Ranked from the structure of your normalized data, then previewed
            with <strong>{brandPack.name}</strong>. The data version stays
            immutable while the design remains yours to accept or reject.
          </p>
        </div>
        <dl className={styles.heroStats}>
          <div>
            <dt>Rows analyzed</dt>
            <dd>{response.profile.rowCount}</dd>
          </div>
          <div>
            <dt>Suggestions</dt>
            <dd>{response.recommendations.length}</dd>
          </div>
          <div>
            <dt>Brand version</dt>
            <dd>v{brandPack.version}</dd>
          </div>
        </dl>
      </section>

      <section
        className={styles.boundaryBar}
        aria-label="Data and design status"
      >
        <div>
          <span className={styles.boundaryIcon} aria-hidden="true">
            01
          </span>
          <p>
            <b>Data is fixed</b>
            <small>
              Version {response.datasetVersionId.slice(0, 8)} ·{" "}
              {response.profile.sampleSize} rows sampled
            </small>
          </p>
        </div>
        <span className={styles.boundaryArrow} aria-hidden="true">
          →
        </span>
        <div>
          <span className={styles.boundaryIcon} aria-hidden="true">
            02
          </span>
          <p>
            <b>Design is applied</b>
            <small>
              {brandPack.chartDefaults.preset} preset · rules{" "}
              {response.rulesVersion}
            </small>
          </p>
        </div>
      </section>

      <section className={styles.recommendationSection}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>Recommendation grid</span>
            <h2>Choose the story you want to tell.</h2>
          </div>
          {rejected.length > 0 ? (
            <button
              className={styles.restoreButton}
              onClick={() => {
                setRejected([]);
                setNotice("All ranked recommendations restored.");
              }}
              type="button"
            >
              Restore {rejected.length} rejected
            </button>
          ) : null}
        </div>

        {ranked.length ? (
          <ol className={styles.grid}>
            {ranked.map((candidate) => {
              const specification = getBrandedSpecification(
                candidate.chartType,
              );
              const isSelected = selected === candidate.chartType;
              const isSaved =
                draft?.specification.chartType === candidate.chartType;
              return (
                <li className={styles.gridItem} key={candidate.chartType}>
                  <article className={styles.card} data-selected={isSelected}>
                    <div className={styles.cardTop}>
                      <div className={styles.rank}>
                        <span>
                          #
                          {response.recommendations.findIndex(
                            (item) => item.chartType === candidate.chartType,
                          ) + 1}
                        </span>
                        {candidate === response.recommendations[0] ? (
                          <b>Top match</b>
                        ) : null}
                      </div>
                      <button
                        aria-label={`Reject ${chartName(candidate.chartType)}`}
                        className={styles.rejectButton}
                        onClick={() => rejectChart(candidate.chartType)}
                        type="button"
                      >
                        ×
                      </button>
                    </div>

                    <div className={styles.preview}>
                      {specification ? (
                        <ChartCanvas
                          data={data}
                          label={`${chartName(candidate.chartType)} recommendation preview`}
                          snapshot={createSnapshot(specification)}
                        />
                      ) : (
                        <div className={styles.fallback}>
                          <div
                            className={styles.fallbackBars}
                            aria-hidden="true"
                          >
                            <i />
                            <i />
                            <i />
                            <i />
                          </div>
                          <b>Advanced renderer required</b>
                          <span>
                            Ranked analytically; preview intentionally not
                            substituted.
                          </span>
                        </div>
                      )}
                    </div>

                    <div className={styles.cardBody}>
                      <div className={styles.titleRow}>
                        <div>
                          <span>
                            {specification ? "Preview ready" : "Fallback"}
                          </span>
                          <h3>{chartName(candidate.chartType)}</h3>
                        </div>
                        <strong>{Math.round(candidate.score * 100)}%</strong>
                      </div>
                      <p className={styles.reason}>{candidate.reason}</p>
                      {candidate.warnings.length ? (
                        <ul className={styles.warningList}>
                          {candidate.warnings.map((warning) => (
                            <li key={warning}>{warning}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.clearCheck}>
                          <span aria-hidden="true">✓</span> No data-shape
                          warnings
                        </p>
                      )}
                    </div>

                    <div className={styles.actions}>
                      <button
                        className={styles.primaryAction}
                        disabled={!specification}
                        onClick={() => selectChart(candidate.chartType)}
                        type="button"
                      >
                        Use This Chart
                      </button>
                      {navigation && specification ? (
                        <Link
                          className={styles.secondaryAction}
                          href={`${navigation.editorHref}?datasetVersion=${encodeURIComponent(response.datasetVersionId)}&chartType=${encodeURIComponent(candidate.chartType)}`}
                        >
                          Open in Manual Editor
                        </Link>
                      ) : (
                        <button
                          className={styles.secondaryAction}
                          disabled={!specification}
                          onClick={() =>
                            requestCustomization(candidate.chartType)
                          }
                          type="button"
                        >
                          Open in Manual Editor
                        </button>
                      )}
                      <button
                        className={styles.saveAction}
                        disabled={!specification}
                        onClick={() => saveDraft(candidate.chartType)}
                        type="button"
                      >
                        {isSaved ? "Draft Ready ✓" : "Save Chart Draft"}
                      </button>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className={styles.emptyState}>
            <span aria-hidden="true">↺</span>
            <h3>No suggestions remain.</h3>
            <p>Restore the deterministic ranking or return to Data Setup.</p>
            <button onClick={() => setRejected([])} type="button">
              Restore recommendations
            </button>
          </div>
        )}
      </section>

      <aside className={styles.statusDock} aria-live="polite">
        <div
          className={styles.brandSwatches}
          aria-label={`${brandPack.name} colors`}
        >
          {brandPack.palette.slice(0, 5).map((color) => (
            <i key={color} style={{ background: color }} />
          ))}
        </div>
        <p>
          <b>{draft ? "Draft checkpoint ready" : "Review checkpoint"}</b>
          <span>{notice}</span>
        </p>
        <Link href={navigation?.dataHref ?? `/projects/${project.id}/data`}>
          Back to Data Setup
        </Link>
        {navigation ? (
          <Link href={navigation.projectHref}>Project overview</Link>
        ) : null}
      </aside>
    </main>
  );
}
