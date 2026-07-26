"use client";

import { useState } from "react";

import { INSIGHT_FIXTURES } from "./fixtures";
import styles from "./insight-panel.module.css";
import type { DeterministicInsightView } from "./types";

interface InsightPanelProps {
  initialInsights?: DeterministicInsightView[];
}

export function InsightPanel({
  initialInsights = INSIGHT_FIXTURES,
}: InsightPanelProps) {
  const [displayText, setDisplayText] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const visible = initialInsights.filter(
    (insight) => !hiddenIds.includes(insight.id),
  );
  const hidden = initialInsights.filter((insight) =>
    hiddenIds.includes(insight.id),
  );

  function restore(insightId: string) {
    setHiddenIds((ids) => ids.filter((id) => id !== insightId));
  }

  return (
    <section aria-label="Deterministic insights" className={styles.panel}>
      <header className={styles.header}>
        <div>
          <span>Charto analysis</span>
          <h1>Deterministic insights</h1>
          <p>Computed from this exact dataset version. AI is disabled.</p>
        </div>
        <strong aria-label="AI status" className={styles.badge}>
          AI disabled
        </strong>
      </header>
      <div className={styles.grid}>
        {visible.map((insight) => {
          const text = displayText[insight.id] ?? insight.text;
          const isEditing = editingId === insight.id;
          const isExpanded = expandedEvidence === insight.id;
          return (
            <article className={styles.card} key={insight.id}>
              <div className={styles.cardTop}>
                <span>{insight.type}</span>
                <strong>
                  {insight.numericValue.toLocaleString("en-US", {
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>
              <h2>{insight.title}</h2>
              {isEditing ? (
                <textarea
                  aria-label={`Edit ${insight.title}`}
                  onChange={(event) =>
                    setDisplayText((copy) => ({
                      ...copy,
                      [insight.id]: event.target.value,
                    }))
                  }
                  value={text}
                />
              ) : (
                <p>{text}</p>
              )}
              <div className={styles.actions}>
                <button
                  aria-label={`${isEditing ? "Save" : "Edit"} ${insight.title} copy`}
                  onClick={() => setEditingId(isEditing ? null : insight.id)}
                >
                  {isEditing ? "Save copy" : "Edit copy"}
                </button>
                <button
                  aria-label={`Hide ${insight.title}`}
                  onClick={() => setHiddenIds((ids) => [...ids, insight.id])}
                >
                  Hide
                </button>
                <button
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedEvidence(isExpanded ? null : insight.id)
                  }
                >
                  Evidence
                </button>
              </div>
              {isExpanded ? (
                <dl className={styles.evidence}>
                  <div>
                    <dt>Dataset version</dt>
                    <dd>{insight.evidence.datasetVersionId}</dd>
                  </div>
                  <div>
                    <dt>Calculation</dt>
                    <dd>{insight.evidence.calculation}</dd>
                  </div>
                  <div>
                    <dt>Fields</dt>
                    <dd>{insight.evidence.fields.join(", ")}</dd>
                  </div>
                  <div>
                    <dt>Rows</dt>
                    <dd>{insight.evidence.rowIndices.join(", ")}</dd>
                  </div>
                  <div>
                    <dt>Values</dt>
                    <dd>{JSON.stringify(insight.evidence.values)}</dd>
                  </div>
                </dl>
              ) : null}
            </article>
          );
        })}
      </div>
      {!visible.length ? (
        <p className={styles.empty}>All insights are hidden.</p>
      ) : null}
      {hidden.length ? (
        <aside className={styles.hidden}>
          <strong>Hidden insights</strong>
          {hidden.map((insight) => (
            <button key={insight.id} onClick={() => restore(insight.id)}>
              Show {insight.title}
            </button>
          ))}
        </aside>
      ) : null}
    </section>
  );
}
