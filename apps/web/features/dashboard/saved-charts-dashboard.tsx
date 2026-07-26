"use client";

import Link from "next/link";
import { useState } from "react";

import { BrandLogo } from "@/components/ui/charto";
import { ChartCanvas } from "@/features/chart-editor/chart-canvas";

import {
  DASHBOARD_DATA,
  SAVED_CHART_FIXTURES,
  type SavedChartFixture,
} from "./fixtures";
import styles from "./saved-charts-dashboard.module.css";

type FixtureChart = SavedChartFixture;

export function SavedChartsDashboard() {
  const initialChart = SAVED_CHART_FIXTURES[0]!;
  const [active, setActive] = useState<FixtureChart[]>([
    ...SAVED_CHART_FIXTURES,
  ]);
  const [archived, setArchived] = useState<FixtureChart[]>([]);
  const [dashboard, setDashboard] = useState<FixtureChart[]>([
    ...SAVED_CHART_FIXTURES,
  ]);
  const [layout, setLayout] = useState<"auto" | "four" | "three" | "two">(
    "two",
  );
  const [largeCards, setLargeCards] = useState<string[]>([]);
  const [selected, setSelected] = useState<FixtureChart>(initialChart);
  const [draftName, setDraftName] = useState(initialChart.name);
  const [notice, setNotice] = useState(
    "Saved charts and dashboard layout are ready.",
  );

  function archiveChart(chart: FixtureChart) {
    setActive((items) => items.filter((item) => item.id !== chart.id));
    setArchived((items) => [...items, chart]);
    setDashboard((items) => items.filter((item) => item.id !== chart.id));
    setNotice(`${chart.name} archived without deleting its versions.`);
  }

  function restoreChart(chart: FixtureChart) {
    setArchived((items) => items.filter((item) => item.id !== chart.id));
    setActive((items) => [...items, chart]);
    setNotice(`${chart.name} restored.`);
  }

  function move(chartId: string, direction: -1 | 1) {
    setDashboard((items) => {
      const current = items.findIndex((item) => item.id === chartId);
      const target = current + direction;
      if (current < 0 || target < 0 || target >= items.length) return items;
      const next = [...items];
      [next[current], next[target]] = [next[target]!, next[current]!];
      return next;
    });
    setNotice("Dashboard order updated.");
  }

  function duplicateChart(chart: FixtureChart) {
    const copy = {
      ...chart,
      id: `${chart.id}-copy-${active.length}`,
      name: `${chart.name} Copy`,
    };
    setActive((items) => [...items, copy]);
    setNotice(`${chart.name} duplicated from its current version.`);
  }

  function renameSelected() {
    const name = draftName.trim();
    if (!name) {
      setNotice("Chart names cannot be empty.");
      return;
    }
    const rename = (chart: FixtureChart) =>
      chart.id === selected.id ? { ...chart, name } : chart;
    setActive((items) => items.map(rename));
    setDashboard((items) => items.map(rename));
    setSelected((chart) => ({ ...chart, name }));
    setNotice(`Chart renamed to ${name}.`);
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <div>
          <strong>Revenue Story</strong>
          <span>Saved Charts & Dashboard</span>
        </div>
        <button
          onClick={() =>
            setNotice(
              `Export manifest ready with ${dashboard.length} exact chart versions.`,
            )
          }
          type="button"
        >
          Export all charts
        </button>
      </header>

      <section className={styles.hero}>
        <div>
          <span>Persistent project history</span>
          <h1>Every version. One clear view.</h1>
          <p>
            Reopen exact chart states, curate a dashboard, and keep every
            revision bound to its immutable normalized dataset.
          </p>
        </div>
        <dl>
          <div>
            <dt>Saved charts</dt>
            <dd>{active.length}</dd>
          </div>
          <div>
            <dt>Versions</dt>
            <dd>
              {active.reduce((total, chart) => total + chart.versions, 0)}
            </dd>
          </div>
          <div>
            <dt>Dashboard</dt>
            <dd>{dashboard.length}</dd>
          </div>
        </dl>
      </section>

      <section className={styles.workspace}>
        <aside className={styles.library}>
          <div className={styles.sectionHeading}>
            <span>Saved chart library</span>
            <h2>Project charts</h2>
          </div>
          <div className={styles.chartList}>
            {active.map((chart) => (
              <article data-selected={selected.id === chart.id} key={chart.id}>
                <button
                  aria-label={`Open saved chart ${chart.name} version ${chart.versions}`}
                  className={styles.chartSelect}
                  onClick={() => {
                    setSelected(chart);
                    setDraftName(chart.name);
                    setNotice(
                      `${chart.name} reopened at version ${chart.versions}.`,
                    );
                  }}
                  type="button"
                >
                  <span>v{chart.versions}</span>
                  <b>{chart.name}</b>
                  <small>{chart.snapshot.specification.chartType}</small>
                </button>
                <div>
                  <button onClick={() => duplicateChart(chart)} type="button">
                    Duplicate
                  </button>
                  <button onClick={() => archiveChart(chart)} type="button">
                    Archive
                  </button>
                </div>
              </article>
            ))}
          </div>
          <form
            className={styles.rename}
            onSubmit={(event) => {
              event.preventDefault();
              renameSelected();
            }}
          >
            <label htmlFor="saved-chart-name">Selected chart name</label>
            <div>
              <input
                id="saved-chart-name"
                onChange={(event) => setDraftName(event.target.value)}
                value={draftName}
              />
              <button type="submit">Rename</button>
            </div>
          </form>
          {archived.length ? (
            <section className={styles.archive}>
              <h3>Archived</h3>
              {archived.map((chart) => (
                <button
                  key={chart.id}
                  onClick={() => restoreChart(chart)}
                  type="button"
                >
                  Restore {chart.name}
                </button>
              ))}
            </section>
          ) : null}
        </aside>

        <section className={styles.dashboard}>
          <div className={styles.dashboardToolbar}>
            <div>
              <span>Board-ready dashboard</span>
              <h2>Executive performance</h2>
            </div>
            <label>
              Layout
              <select
                aria-label="Dashboard layout"
                onChange={(event) => {
                  setLayout(event.target.value as typeof layout);
                  setNotice("Dashboard layout updated.");
                }}
                value={layout}
              >
                <option value="auto">Auto</option>
                <option value="two">2 columns</option>
                <option value="three">3 columns</option>
                <option value="four">4 columns</option>
              </select>
            </label>
            <button
              onClick={() => setNotice("Dashboard state saved and reopenable.")}
              type="button"
            >
              Save dashboard
            </button>
          </div>

          <div className={styles.board} data-layout={layout}>
            {dashboard.map((chart, index) => (
              <article
                data-large={largeCards.includes(chart.id)}
                key={chart.id}
              >
                <header>
                  <div>
                    <b>{chart.name}</b>
                    <span>Exact version {chart.versions}</span>
                  </div>
                  <div>
                    <button
                      aria-label={`Move ${chart.name} left`}
                      disabled={index === 0}
                      onClick={() => move(chart.id, -1)}
                      type="button"
                    >
                      ←
                    </button>
                    <button
                      aria-label={`Move ${chart.name} right`}
                      disabled={index === dashboard.length - 1}
                      onClick={() => move(chart.id, 1)}
                      type="button"
                    >
                      →
                    </button>
                    <button
                      aria-label={`Resize ${chart.name}`}
                      onClick={() =>
                        setLargeCards((items) =>
                          items.includes(chart.id)
                            ? items.filter((id) => id !== chart.id)
                            : [...items, chart.id],
                        )
                      }
                      type="button"
                    >
                      ↔
                    </button>
                  </div>
                </header>
                <div className={styles.chartPreview}>
                  <ChartCanvas
                    data={DASHBOARD_DATA}
                    label={`${chart.name} dashboard chart`}
                    snapshot={chart.snapshot}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      <aside className={styles.status} aria-live="polite">
        <b>{selected.name}</b>
        <span>{notice}</span>
      </aside>
    </main>
  );
}
