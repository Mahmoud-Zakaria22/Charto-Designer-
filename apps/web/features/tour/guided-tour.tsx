"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useMemo, useState } from "react";

import styles from "./guided-tour.module.css";

interface TourProject {
  id: string;
  name: string;
}

interface GuidedTourProps {
  project: TourProject | null;
}

type TourStep = {
  action: string;
  available: "live" | "preview";
  copyLabel?: string;
  copyValue?: string;
  details: string[];
  eyebrow: string;
  id: string;
  outcome: string;
  route?: "brand" | "charts" | "data" | "project" | "workspace";
  title: string;
  why: string;
};

const EXAMPLE_PROJECT_NAME = "Regional Sales Review";
const EXAMPLE_DESCRIPTION =
  "Compare regional revenue with target and prepare a leadership-ready story.";
const EXAMPLE_PALETTE = "#454565, #2ED0BF, #CC2F67, #FFCB1E";
const EXAMPLE_DATA = `Region\tRevenue\tTarget
North\t120000\t100000
South\t145000\t132000
West\t98000\t105000
East\t131000\t125000`;

const TOUR_STEPS: TourStep[] = [
  {
    action: "Decide the question before touching the controls.",
    available: "live",
    copyLabel: "Copy project brief",
    copyValue: `${EXAMPLE_PROJECT_NAME}\n${EXAMPLE_DESCRIPTION}`,
    details: [
      "Question: Which regions are above or below revenue target?",
      "Audience: Leadership team.",
      "Output: One clear comparison chart and a short presentation.",
    ],
    eyebrow: "Start with intent",
    id: "plan",
    outcome: "You know what the finished story needs to answer.",
    title: "Define one useful question",
    why: "A focused question keeps the project, data mapping, and chart choice aligned.",
  },
  {
    action: "Open My Co-Workspace and create the example project.",
    available: "live",
    copyLabel: "Copy project name",
    copyValue: EXAMPLE_PROJECT_NAME,
    details: [
      `Project name: ${EXAMPLE_PROJECT_NAME}`,
      `Description: ${EXAMPLE_DESCRIPTION}`,
      "A folder is optional. Use “Quarterly reports” if you want to practice organization.",
    ],
    eyebrow: "My Co-Workspace",
    id: "project",
    outcome: "The work has a secure, persistent home.",
    route: "workspace",
    title: "Create or choose a project",
    why: "Projects keep Brand Packs, source data, saved work, and future presentation state together.",
  },
  {
    action: "Open Brand Pack, enter the sample HEX values, and save.",
    available: "live",
    copyLabel: "Copy palette",
    copyValue: EXAMPLE_PALETTE,
    details: [
      "Primary: #454565 — deep slate purple.",
      "Accent: #2ED0BF — aqua teal.",
      "Highlights: #CC2F67 and #FFCB1E.",
      "Choose fonts and chart defaults, then check the live chart and wave previews before saving.",
    ],
    eyebrow: "Brand Pack",
    id: "brand",
    outcome:
      "New visual work has a reusable identity instead of ad-hoc styling.",
    route: "brand",
    title: "Set the visual identity",
    why: "The Brand Pack makes colors, typography, logo, and chart defaults consistent.",
  },
  {
    action:
      "Open Data Setup, choose Copy and Paste, then paste the sample table.",
    available: "live",
    copyLabel: "Copy example table",
    copyValue: EXAMPLE_DATA,
    details: [
      "Copy the tab-separated table below.",
      "Paste it into the input area; it should appear immediately in the spreadsheet preview.",
      "Select “Inspect pasted data,” wait for inspection, then choose “Review data.”",
    ],
    eyebrow: "Data source",
    id: "data",
    outcome:
      "The immutable source is stored and its structure is safely inspected.",
    route: "data",
    title: "Add the example data",
    why: "Charto accepts copy/paste, Excel, CSV, and downloadable templates without silently changing the original.",
  },
  {
    action: "Review the detected range and map what every column means.",
    available: "live",
    details: [
      "Choose Region as the category or label column.",
      "Choose Revenue and Target as value columns.",
      "Leave the optional series column empty.",
      "Review the detected data types and warnings, confirm the review, and create the chart-ready dataset.",
    ],
    eyebrow: "Review and map",
    id: "mapping",
    outcome:
      "Charto knows which field labels rows and which fields contain measures.",
    route: "data",
    title: "Confirm data meaning",
    why: "Mapping describes meaning only; it does not alter values or apply visual styling.",
  },
  {
    action:
      "Compare the ranked options and read the reason for each suggestion.",
    available: "live",
    details: [
      "For Region versus Revenue and Target, begin with a grouped column or bar chart.",
      "Prefer the recommendation that makes above/below-target comparison easiest.",
      "Reject weak options and keep the data binding attached to the reviewed dataset version.",
    ],
    eyebrow: "Recommended charts",
    id: "recommend",
    outcome: "A chart draft is selected for a clear, deterministic reason.",
    route: "charts",
    title: "Choose a recommended chart",
    why: "Recommendations should accelerate a decision, while still explaining why each chart fits the data.",
  },
  {
    action: "Refine the draft without changing the meaning of its data.",
    available: "live",
    details: [
      "Use Auto Design first, then adjust title, legend, labels, axes, colors, and sizing if needed.",
      "Use chart help when a control or chart type is unfamiliar.",
      "Use undo and redo to compare changes safely.",
    ],
    eyebrow: "Manual designer",
    id: "design",
    outcome: "The chart is readable, branded, and presentation-ready.",
    title: "Polish the chart",
    route: "charts",
    why: "Manual controls and Auto Design share one chart specification so changes remain reversible.",
  },
  {
    action: "Save the best chart version and arrange it in a dashboard.",
    available: "preview",
    details: [
      "Name it “Revenue vs target by region.”",
      "Save a version before major design changes.",
      "Add the chosen version to the dashboard and arrange it for the intended audience.",
    ],
    eyebrow: "Guided capability preview",
    id: "save",
    outcome: "You can reopen the exact chart state instead of recreating it.",
    title: "Save and organize the result",
    why: "Versioned saved charts protect decisions and make dashboard assembly repeatable.",
  },
  {
    action:
      "Build the final slide, review insights, and choose the right export.",
    available: "preview",
    details: [
      "Place the chart on a 16:9 slide and add one short takeaway.",
      "Review deterministic insights; treat optional LLM wording as assistance, not the source of truth.",
      "Use PNG for a flat image, editable PPTX for supported native charts, image fallback for advanced charts, or HTML for a browser-ready deliverable.",
    ],
    eyebrow: "Guided capability preview",
    id: "present",
    outcome: "The story is ready to share in the format the audience needs.",
    title: "Present and export",
    why: "The final check connects the original question to an accurate, portable result.",
  },
];

function storageKey(project: TourProject | null): string {
  return `charto:guided-tour:v1:${project?.id ?? "workspace"}`;
}

function resolveRoute(
  route: TourStep["route"],
  project: TourProject | null,
): string | null {
  if (route === "workspace") return "/workspace";
  if (!project) return null;
  if (route === "project") return `/projects/${project.id}`;
  if (route === "brand") return `/projects/${project.id}/brand`;
  if (route === "charts") return `/projects/${project.id}/charts`;
  if (route === "data") return `/projects/${project.id}/data`;
  return null;
}

export function GuidedTour({ project }: GuidedTourProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const activeStep = TOUR_STEPS[activeIndex] ?? TOUR_STEPS[0]!;
  const key = useMemo(() => storageKey(project), [project]);
  const completionPercent = Math.round(
    (completed.length / TOUR_STEPS.length) * 100,
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored) as {
            activeIndex?: number;
            completed?: string[];
          };
          if (
            typeof parsed.activeIndex === "number" &&
            parsed.activeIndex >= 0 &&
            parsed.activeIndex < TOUR_STEPS.length
          ) {
            setActiveIndex(parsed.activeIndex);
          }
          if (Array.isArray(parsed.completed)) {
            setCompleted(
              parsed.completed.filter((id) =>
                TOUR_STEPS.some((step) => step.id === id),
              ),
            );
          }
        }
      } catch {
        window.localStorage.removeItem(key);
      } finally {
        setProgressLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [key]);

  useEffect(() => {
    if (!progressLoaded) return;
    window.localStorage.setItem(
      key,
      JSON.stringify({ activeIndex, completed }),
    );
  }, [activeIndex, completed, key, progressLoaded]);

  function chooseStep(index: number) {
    setActiveIndex(index);
    setCopied(null);
  }

  function finishCurrentAndContinue() {
    setCompleted((current) =>
      current.includes(activeStep.id) ? current : [...current, activeStep.id],
    );
    if (activeIndex < TOUR_STEPS.length - 1) {
      setActiveIndex((current) => current + 1);
      setCopied(null);
    }
  }

  function restart() {
    window.localStorage.removeItem(key);
    setActiveIndex(0);
    setCompleted([]);
    setCopied(null);
  }

  async function copyExample(step: TourStep) {
    if (!step.copyValue) return;
    try {
      await navigator.clipboard.writeText(step.copyValue);
      setCopied(step.id);
    } catch {
      setCopied(null);
    }
  }

  const destination = resolveRoute(activeStep.route, project);
  const allComplete = completed.length === TOUR_STEPS.length;

  return (
    <div className={styles.tourShell}>
      <aside className={styles.tourRail}>
        <div className={styles.progressSummary}>
          <div
            aria-label={`${completionPercent}% of tour complete`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={completionPercent}
            className={styles.progressRing}
            role="progressbar"
            style={
              {
                "--tour-progress": `${completionPercent * 3.6}deg`,
              } as CSSProperties
            }
          >
            <span>{completionPercent}%</span>
          </div>
          <div>
            <strong>Your progress</strong>
            <small>
              {completed.length} of {TOUR_STEPS.length} steps
            </small>
          </div>
        </div>

        <ol className={styles.stepList}>
          {TOUR_STEPS.map((step, index) => {
            const isComplete = completed.includes(step.id);
            return (
              <li key={step.id}>
                <button
                  aria-current={activeIndex === index ? "step" : undefined}
                  data-complete={isComplete}
                  onClick={() => chooseStep(index)}
                  type="button"
                >
                  <span>
                    {isComplete ? "✓" : String(index + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <strong>{step.title}</strong>
                    <small>
                      {step.available === "live"
                        ? "Live now"
                        : "Capability preview"}
                    </small>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <button
          className={styles.restartButton}
          onClick={restart}
          type="button"
        >
          Restart tour
        </button>
      </aside>

      <section className={styles.activeCard} aria-live="polite">
        <header className={styles.stepHeader}>
          <div>
            <span className={styles.stepEyebrow}>{activeStep.eyebrow}</span>
            <p>
              Step {activeIndex + 1} of {TOUR_STEPS.length}
            </p>
          </div>
          <span
            className={
              activeStep.available === "live"
                ? styles.liveBadge
                : styles.previewBadge
            }
          >
            {activeStep.available === "live"
              ? "Available in the app"
              : "Preview of implemented capability"}
          </span>
        </header>

        <h2>{activeStep.title}</h2>
        <p className={styles.why}>{activeStep.why}</p>

        <div className={styles.instruction}>
          <span>What you should do</span>
          <strong>{activeStep.action}</strong>
        </div>

        <ol className={styles.detailList}>
          {activeStep.details.map((detail, index) => (
            <li key={detail}>
              <span>{index + 1}</span>
              <p>{detail}</p>
            </li>
          ))}
        </ol>

        {activeStep.copyValue && (
          <div className={styles.exampleBox}>
            <div>
              <span>Copy-ready example</span>
              <pre>{activeStep.copyValue}</pre>
            </div>
            <button onClick={() => void copyExample(activeStep)} type="button">
              {copied === activeStep.id ? "Copied ✓" : activeStep.copyLabel}
            </button>
          </div>
        )}

        <div className={styles.outcome}>
          <span aria-hidden="true">✓</span>
          <div>
            <strong>Success looks like this</strong>
            <p>{activeStep.outcome}</p>
          </div>
        </div>

        {!project && activeStep.route && activeStep.route !== "workspace" && (
          <p className={styles.projectNotice}>
            Create a project first. Then reopen this tour and Charto will
            connect the project workflow buttons to that project.
          </p>
        )}

        {activeStep.available === "preview" && (
          <p className={styles.previewNotice}>
            This capability is implemented and validated, but its standalone
            screen is currently reserved for visual-test mode. This guide does
            not send you to a route that would be unavailable in normal local
            use.
          </p>
        )}

        <footer className={styles.stepActions}>
          <button
            className={styles.backButton}
            disabled={activeIndex === 0}
            onClick={() => chooseStep(activeIndex - 1)}
            type="button"
          >
            ← Back
          </button>
          <div>
            {destination && (
              <Link className={styles.openLink} href={destination}>
                Open this screen ↗
              </Link>
            )}
            <button
              className={styles.nextButton}
              onClick={finishCurrentAndContinue}
              type="button"
            >
              {activeIndex === TOUR_STEPS.length - 1
                ? completed.includes(activeStep.id)
                  ? "Tour complete ✓"
                  : "Finish tour ✓"
                : "Done — next step →"}
            </button>
          </div>
        </footer>

        {allComplete && (
          <div className={styles.completionBanner} role="status">
            <span aria-hidden="true">★</span>
            <div>
              <strong>You completed the Charto Designer tour.</strong>
              <p>
                Start with a real project when you are ready. Your example and
                the full sequence remain here whenever you need a refresher.
              </p>
            </div>
            <Link href="/workspace">Go to My Co-Workspace</Link>
          </div>
        )}
      </section>

      <aside className={styles.exampleRail}>
        <span className={styles.exampleKicker}>Practice story</span>
        <h3>{EXAMPLE_PROJECT_NAME}</h3>
        <p>{EXAMPLE_DESCRIPTION}</p>
        <dl>
          <div>
            <dt>Current project</dt>
            <dd>{project?.name ?? "Create one in My Co-Workspace"}</dd>
          </div>
          <div>
            <dt>Question</dt>
            <dd>Which regions beat target?</dd>
          </div>
          <div>
            <dt>Suggested visual</dt>
            <dd>Grouped column chart</dd>
          </div>
        </dl>
        <div
          className={styles.miniChart}
          aria-label="Example revenue versus target chart"
          role="img"
        >
          {[78, 92, 61, 84].map((height, index) => (
            <div key={height}>
              <i style={{ height: `${height}%` }} />
              <i style={{ height: `${[65, 82, 67, 75][index]}%` }} />
              <small>{["N", "S", "W", "E"][index]}</small>
            </div>
          ))}
        </div>
        <small className={styles.exampleNote}>
          This small example stays consistent through every tour step, so you
          can focus on learning the workflow.
        </small>
      </aside>
    </div>
  );
}
