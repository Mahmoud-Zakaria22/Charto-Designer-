"use client";

import type { ChartDataTable, ChartEditorSnapshot } from "@charto/chart-core";
import type { ChartType, DatasetFieldSchema } from "@charto/contracts";
import Link from "next/link";
import type { CSSProperties } from "react";

import { BrandLogo } from "@/components/ui/charto";
import { ChartCanvas } from "@/features/chart-editor/chart-canvas";
import { createDemoProjectAction } from "@/features/workspace/actions";
import { SubmitButton } from "@/features/workspace/components/submit-button";

import { DEMO_NUMERIC_FIELDS } from "./fixture";
import { DemoChartExportActions } from "./export-actions";
import styles from "./showcase.module.css";

interface DemoShowcaseChart {
  chartId: string;
  chartType: ChartType;
  chartVersionId: string;
  insight: string;
  name: string;
  snapshot: ChartEditorSnapshot;
  subtitle: string;
}

interface DemoProjectShowcaseProps {
  brand: {
    name: string;
    palette: string[];
    version: number;
  };
  charts: DemoShowcaseChart[];
  dashboardTitle: string;
  data: ChartDataTable;
  fields: DatasetFieldSchema[];
  project: {
    id: string;
    name: string;
  };
}

const FEATURED_TYPES = new Set<ChartType>(["area", "radar"]);

function chartTypeName(chartType: ChartType): string {
  return chartType
    .replace(/([a-z])([A-Z])/gu, "$1 $2")
    .replace(/^./u, (value) => value.toUpperCase());
}

export function DemoProjectShowcase({
  brand,
  charts,
  dashboardTitle,
  data,
  fields,
  project,
}: DemoProjectShowcaseProps) {
  const dataReady =
    data.rows.length >= 24 &&
    DEMO_NUMERIC_FIELDS.every((field) =>
      data.rows.every((row) => typeof row[field] === "number"),
    );
  const visibleFields = fields.slice(0, 12);

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <div>
          <strong>{project.name}</strong>
          <span>Prepared client showcase</span>
        </div>
        <nav aria-label="Showcase navigation">
          <a href="#brand-kit">Brand</a>
          <a href="#prepared-data">Data</a>
          <a href="#saved-charts">Charts</a>
          <a href="#export-demo">Export</a>
        </nav>
      </header>

      {!dataReady ? (
        <section className={styles.repairNotice} role="alert">
          <div>
            <span>Demo data upgrade required</span>
            <strong>
              The first demo version kept CSV measures as text, so its chart
              marks cannot render.
            </strong>
            <p>
              Repair creates a new immutable numeric dataset version, reconnects
              all eight saved charts, and refreshes this dashboard without
              deleting the original source.
            </p>
          </div>
          <form action={createDemoProjectAction}>
            <SubmitButton pendingLabel="Repairing demo data…">
              Repair demo and reload <span aria-hidden="true">→</span>
            </SubmitButton>
          </form>
        </section>
      ) : null}

      <section className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>Presentation-ready demo</span>
          <h1>A complete story, ready before the meeting starts.</h1>
          <p>
            {dashboardTitle} combines prepared normalized data, saved chart
            versions, responsive design, and two deliberate color modes. Open
            any chart in the editor to demonstrate how the story can be polished
            without changing its data.
          </p>
          <div className={styles.heroActions}>
            <a href="#brand-kit">
              Start the guided demo <span aria-hidden="true">→</span>
            </a>
            <Link href={`/projects/${project.id}`}>Project overview</Link>
          </div>
        </div>
        <dl>
          <div>
            <dt>Saved charts</dt>
            <dd>{charts.length}</dd>
          </div>
          <div>
            <dt>Data rows</dt>
            <dd>{data.rows.length}</dd>
          </div>
          <div>
            <dt>Brand version</dt>
            <dd>v{brand.version}</dd>
          </div>
        </dl>
      </section>

      <nav aria-label="Client demo steps" className={styles.stepRail}>
        <a href="#brand-kit">
          <b>01</b>
          <span>Brand Kit</span>
          <small>Confirm the visual identity</small>
        </a>
        <a href="#prepared-data">
          <b>02</b>
          <span>Prepared data</span>
          <small>Inspect the real embedded rows</small>
        </a>
        <a href="#saved-charts">
          <b>03</b>
          <span>Chart story</span>
          <small>Present and polish eight charts</small>
        </a>
        <a href="#export-demo">
          <b>04</b>
          <span>Export</span>
          <small>Download PNG or PowerPoint</small>
        </a>
      </nav>

      <section
        aria-labelledby="brand-kit-title"
        className={styles.brandSection}
        id="brand-kit"
      >
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>01 · Brand Kit fit</span>
            <h2 id="brand-kit-title">Begin with one clear visual identity.</h2>
          </div>
          <p>
            This prepared Brand Pack is already linked to the saved charts.
            Alternative palettes stay chart-specific and never overwrite it.
          </p>
        </div>
        <div className={styles.brandBar}>
          <div>
            <span>Applied Brand Pack</span>
            <b>{brand.name}</b>
          </div>
          <div className={styles.swatches}>
            {brand.palette.map((color) => (
              <i key={color} style={{ background: color }} title={color} />
            ))}
          </div>
          <div className={styles.brandTypography}>
            <span>Typography</span>
            <b>Inter Tight + Inter</b>
          </div>
          <Link href={`/projects/${project.id}/brand`}>
            Open Brand Pack editor <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="prepared-data-title"
        className={styles.dataSection}
        id="prepared-data"
      >
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>02 · Prepared data</span>
            <h2 id="prepared-data-title">
              Real regional performance data, embedded.
            </h2>
          </div>
          <p>
            Twenty-four records cover six months and four regions. The numeric
            fields are normalized and every chart below is bound to this exact
            immutable version.
          </p>
        </div>
        <div className={styles.dataSummary}>
          <div>
            <span>Rows</span>
            <b>{data.rows.length}</b>
          </div>
          <div>
            <span>Columns</span>
            <b>{fields.length}</b>
          </div>
          <div>
            <span>Numeric measures</span>
            <b>
              {
                fields.filter((field) =>
                  ["integer", "number"].includes(field.inferredType),
                ).length
              }
            </b>
          </div>
          <div>
            <span>Dataset</span>
            <b>{data.datasetVersionId.slice(0, 8)}</b>
          </div>
        </div>
        <div className={styles.tableShell}>
          <table>
            <thead>
              <tr>
                <th aria-label="Row number">#</th>
                {visibleFields.map((field) => (
                  <th key={field.name}>
                    <span>{field.sourceName}</span>
                    <small>{field.inferredType}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  <th scope="row">{rowIndex + 1}</th>
                  {visibleFields.map((field) => (
                    <td key={field.name}>
                      {row[field.name] === null
                        ? "—"
                        : String(row[field.name] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.continueRow}>
          <span>
            Source values stay immutable; approved numeric conversions are
            auditable.
          </span>
          <a href="#saved-charts">
            Continue to chart story <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <section
        aria-labelledby="demo-board-title"
        className={styles.board}
        id="saved-charts"
      >
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>Saved chart dashboard</span>
            <h2 id="demo-board-title">{dashboardTitle}</h2>
          </div>
          <p>
            Every card is bound to the same immutable dataset version and uses a
            saved, reopenable chart specification.
          </p>
        </div>

        <div className={styles.grid}>
          {charts.map((chart) => {
            const palette =
              chart.snapshot.specification.style.palette ?? brand.palette;
            const alternative =
              chart.snapshot.specification.style.lockBrandColors === false;
            return (
              <article
                className={styles.chartCard}
                data-featured={FEATURED_TYPES.has(chart.chartType)}
                key={chart.chartId}
                style={
                  {
                    "--demo-accent": palette[0] ?? brand.palette[0],
                    "--demo-accent-2":
                      palette[1] ?? brand.palette[1] ?? brand.palette[0],
                  } as CSSProperties
                }
              >
                <header>
                  <div>
                    <span>{chartTypeName(chart.chartType)}</span>
                    <h3>{chart.name}</h3>
                    <p>{chart.subtitle}</p>
                  </div>
                  <b>{alternative ? "Alternative palette" : "Brand linked"}</b>
                </header>
                <div className={styles.canvas}>
                  <ChartCanvas
                    data={data}
                    label={`${chart.name} saved demo chart`}
                    snapshot={chart.snapshot}
                  />
                </div>
                <footer>
                  <p>{chart.insight}</p>
                  <div>
                    <Link
                      href={`/projects/${project.id}/charts/editor?datasetVersion=${encodeURIComponent(
                        chart.snapshot.specification.datasetVersionId,
                      )}&chartType=${encodeURIComponent(chart.chartType)}`}
                    >
                      Polish this chart <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </footer>
                <DemoChartExportActions
                  chartId={chart.chartId}
                  name={chart.name}
                  projectId={project.id}
                  snapshot={chart.snapshot}
                />
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="export-demo-title"
        className={styles.exportSection}
        id="export-demo"
      >
        <div>
          <span className={styles.eyebrow}>04 · Export for the client</span>
          <h2 id="export-demo-title">Finish with a file they can use.</h2>
          <p>
            Every chart card includes direct PNG, transparent PNG, and
            PowerPoint actions. Supported Office chart families stay editable;
            advanced designs use the documented high-resolution image fallback.
          </p>
        </div>
        <dl>
          <div>
            <dt>PNG</dt>
            <dd>1600 × 900 slide-ready image</dd>
          </div>
          <div>
            <dt>Transparent PNG</dt>
            <dd>Clean placement on any slide color</dd>
          </div>
          <div>
            <dt>PowerPoint</dt>
            <dd>Editable when native support is available</dd>
          </div>
        </dl>
        <a href="#saved-charts">
          Choose a chart to export <span aria-hidden="true">↑</span>
        </a>
      </section>
    </main>
  );
}
