"use client";

import { useState } from "react";

import type {
  DeterministicInsightView,
  InsightProviderMode,
  ProviderInsightView,
} from "./types";
import styles from "./provider-controls.module.css";

interface InsightProviderControlsProps {
  initialInsights: DeterministicInsightView[];
}

export function InsightProviderControls({
  initialInsights,
}: InsightProviderControlsProps) {
  const [mode, setMode] = useState<InsightProviderMode>("disabled");
  const [consented, setConsented] = useState(false);
  const [generated, setGenerated] = useState<ProviderInsightView[]>([]);
  const [status, setStatus] = useState("Deterministic insights are active.");

  function regenerate() {
    if (mode === "disabled") {
      setGenerated([]);
      setStatus("AI remains disabled. Deterministic insights are unchanged.");
      return;
    }
    if (!consented) {
      setStatus(
        "Consent is required before sending bounded insight summaries.",
      );
      return;
    }
    const provider = mode;
    setGenerated(
      initialInsights.map((source) => ({
        approved: false,
        model:
          provider === "local"
            ? "configured-local-model"
            : "configured-remote-model",
        provider,
        providerText: source.text,
        providerTitle: source.title,
        source,
      })),
    );
    setStatus(
      "Review fixture generated. Production requests use the trusted provider API.",
    );
  }

  return (
    <section aria-label="Optional insight provider" className={styles.panel}>
      <header>
        <div>
          <span>Optional enhancement</span>
          <h2>API and local LLM</h2>
        </div>
        <strong>
          {mode === "disabled" ? "AI disabled" : `${mode} selected`}
        </strong>
      </header>
      <label>
        Provider
        <select
          onChange={(event) => {
            setGenerated([]);
            setMode(event.target.value as InsightProviderMode);
          }}
          value={mode}
        >
          <option value="disabled">Disabled</option>
          <option value="remote">Remote API</option>
          <option value="local">Local endpoint</option>
        </select>
      </label>
      <p className={styles.warning}>
        Providers receive bounded deterministic summaries and evidence, never
        raw uploaded rows. Provider output cannot replace numerical evidence.
      </p>
      <label className={styles.consent}>
        <input
          checked={consented}
          onChange={(event) => setConsented(event.target.checked)}
          type="checkbox"
        />
        I consent to optional provider processing for this regeneration.
      </label>
      <button onClick={regenerate} type="button">
        Regenerate copy
      </button>
      <p aria-live="polite">{status}</p>
      {generated.map((insight, index) => (
        <article className={styles.review} key={insight.source.id}>
          <span>
            {insight.provider} · {insight.model}
          </span>
          <input
            aria-label={`Edit provider title for ${insight.source.title}`}
            onChange={(event) =>
              setGenerated((items) =>
                items.map((item, itemIndex) =>
                  itemIndex === index
                    ? { ...item, providerTitle: event.target.value }
                    : item,
                ),
              )
            }
            value={insight.providerTitle}
          />
          <textarea
            aria-label={`Edit provider copy for ${insight.source.title}`}
            onChange={(event) =>
              setGenerated((items) =>
                items.map((item, itemIndex) =>
                  itemIndex === index
                    ? { ...item, providerText: event.target.value }
                    : item,
                ),
              )
            }
            value={insight.providerText}
          />
          <button
            aria-pressed={insight.approved}
            onClick={() =>
              setGenerated((items) =>
                items.map((item, itemIndex) =>
                  itemIndex === index
                    ? { ...item, approved: !item.approved }
                    : item,
                ),
              )
            }
            type="button"
          >
            {insight.approved ? "Approved" : "Approve copy"}
          </button>
        </article>
      ))}
    </section>
  );
}
