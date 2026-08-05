"use client";

import {
  addPresentationElement,
  commitPresentation,
  constrainBounds,
  createPresentationHistory,
  currentPresentation,
  movePresentationLayer,
  redoPresentation,
  undoPresentation,
  updatePresentationElement,
  type PresentationDocument,
  type PresentationElement,
  type PublishedTemplateCatalogItem,
  type SavedChartLibraryItem,
} from "@charto/template-core";
import { useEffect, useRef, useState } from "react";

import {
  createFixturePresentation,
  PRESENTATION_CHART_DATA,
  SAVED_CHART_LIBRARY,
  TEMPLATE_CATALOG,
} from "./fixtures";
import {
  PresentationChartElement,
  type ResolvedPresentationChart,
} from "./presentation-chart-element";
import styles from "./presentation-workspace.module.css";

const SLIDE_WIDTH = 13.333;
const SLIDE_HEIGHT = 7.5;
const BRAND_COLORS = ["#014B63", "#087F86", "#2ED0BF", "#FFCB1E", "#CC2F67"];

interface PresentationWorkspaceProps {
  /** Resolved specification + bound data rows for each placeable chartVersionId, keyed by that id. */
  chartData?: Record<string, ResolvedPresentationChart>;
  initialDocument?: PresentationDocument;
  onAutosave?: (document: PresentationDocument) => Promise<void> | void;
  savedCharts?: SavedChartLibraryItem[];
  templates?: PublishedTemplateCatalogItem[];
}

function elementBase(id: string, name: string) {
  return {
    bounds: { height: 1, width: 2.5, x: 1, y: 1 },
    id,
    slotId: null,
    locked: false,
    name,
    style: {
      fill: "#FFCB1E",
      fontSize: 18,
      fontWeight: 600 as const,
      textAlign: "left" as const,
      textColor: "#014B63",
    },
  };
}

export function PresentationWorkspace({
  chartData = PRESENTATION_CHART_DATA,
  initialDocument,
  onAutosave,
  savedCharts = SAVED_CHART_LIBRARY,
  templates = TEMPLATE_CATALOG,
}: PresentationWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedTemplate, setSelectedTemplate] = useState(templates[0]!);
  const [history, setHistory] = useState(() =>
    initialDocument ? createPresentationHistory(initialDocument) : null,
  );
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    null,
  );
  const [saveStatus, setSaveStatus] = useState("All changes saved");
  const idCounter = useRef(0);
  const dragRef = useRef<{
    element: PresentationElement;
    mode: "move" | "resize";
    startX: number;
    startY: number;
  } | null>(null);

  const document = history ? currentPresentation(history) : null;
  const activeSlide = document?.slides.find(
    (slide) => slide.id === document.activeSlideId,
  );
  const selectedElement = activeSlide?.elements.find(
    (element) => element.id === selectedElementId,
  );
  const categories = [
    "All",
    ...new Set(templates.map((item) => item.category)),
  ];
  const visibleTemplates = templates.filter(
    (item) =>
      (category === "All" || item.category === category) &&
      `${item.name} ${item.tags.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  useEffect(() => {
    if (!document || document.revision <= 1) return;
    const timeout = window.setTimeout(async () => {
      await onAutosave?.(document);
      setSaveStatus(`Saved revision ${document.revision}`);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [document?.revision, onAutosave]); // eslint-disable-line react-hooks/exhaustive-deps

  function commit(next: PresentationDocument) {
    if (!history || next === document) return;
    setSaveStatus("Saving…");
    setHistory(commitPresentation(history, next));
  }

  function nextElementId(prefix: string) {
    idCounter.current += 1;
    return `${prefix}-${idCounter.current}`;
  }

  function updateElement(
    elementId: string,
    update: Parameters<typeof updatePresentationElement>[3],
  ) {
    if (!document || !activeSlide) return;
    commit(
      updatePresentationElement(document, activeSlide.id, elementId, update),
    );
  }

  function createPresentation() {
    setHistory(
      createPresentationHistory(createFixturePresentation(selectedTemplate)),
    );
    setSelectedElementId(null);
  }

  function addElement(element: PresentationElement) {
    if (!document || !activeSlide) return;
    commit(addPresentationElement(document, activeSlide.id, element));
    setSelectedElementId(element.id);
  }

  function addText() {
    const id = nextElementId("text");
    addElement({
      ...elementBase(id, "Text block"),
      text: "Add your story",
      type: "text",
    });
  }

  function addShape() {
    const id = nextElementId("shape");
    addElement({
      ...elementBase(id, "Rectangle"),
      shape: "rectangle",
      type: "shape",
    });
  }

  function addIcon() {
    const id = nextElementId("icon");
    addElement({
      ...elementBase(id, "Insight marker"),
      icon: "sparkle",
      type: "icon",
    });
  }

  function addChart(chart: SavedChartLibraryItem) {
    const id = nextElementId("chart");
    addElement({
      ...elementBase(id, chart.name),
      bounds: { height: 3, width: 5.5, x: 3.75, y: 2 },
      chartVersionId: chart.chartVersionId,
      type: "chart",
    });
  }

  function beginPointer(
    event: React.PointerEvent,
    element: PresentationElement,
    mode: "move" | "resize",
  ) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedElementId(element.id);
    dragRef.current = {
      element: structuredClone(element),
      mode,
      startX: event.clientX,
      startY: event.clientY,
    };
  }

  function endPointer(event: React.PointerEvent, elementId: string) {
    const drag = dragRef.current;
    if (!drag) return;
    const canvas = event.currentTarget.closest(`.${styles.canvas}`);
    if (!(canvas instanceof HTMLElement)) return;
    const dx =
      ((event.clientX - drag.startX) / canvas.clientWidth) * SLIDE_WIDTH;
    const dy =
      ((event.clientY - drag.startY) / canvas.clientHeight) * SLIDE_HEIGHT;
    const next =
      drag.mode === "move"
        ? {
            ...drag.element.bounds,
            x: drag.element.bounds.x + dx,
            y: drag.element.bounds.y + dy,
          }
        : {
            ...drag.element.bounds,
            width: drag.element.bounds.width + dx,
            height: drag.element.bounds.height + dy,
          };
    updateElement(elementId, {
      bounds: constrainBounds(next, SLIDE_WIDTH, SLIDE_HEIGHT),
    });
    dragRef.current = null;
  }

  if (!history || !document || !activeSlide) {
    return (
      <main className={styles.catalog}>
        <header>
          <span>Charto Designer</span>
          <strong>Presentation templates</strong>
          <p>
            Choose a published, versioned starting point for your data story.
          </p>
        </header>
        <div className={styles.filters}>
          <input
            aria-label="Search templates"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search templates"
            value={query}
          />
          {categories.map((item) => (
            <button
              aria-pressed={category === item}
              key={item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <section className={styles.catalogGrid}>
          {visibleTemplates.map((template) => (
            <article
              className={
                selectedTemplate.id === template.id
                  ? styles.templateSelected
                  : ""
              }
              key={template.id}
            >
              <button
                aria-label={`Preview ${template.name}`}
                className={styles.preview}
                onClick={() => setSelectedTemplate(template)}
              >
                <span>{template.category}</span>
                <b>{template.name}</b>
                <small>{template.slideCount} slides</small>
              </button>
              <div>
                {template.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>
          ))}
        </section>
        <button className={styles.primary} onClick={createPresentation}>
          Create presentation
        </button>
      </main>
    );
  }

  return (
    <main className={styles.workspace}>
      <header className={styles.toolbar}>
        <div>
          <b>Charto</b>
          <span>{document.title}</span>
        </div>
        <div>
          <button
            aria-label="Undo"
            disabled={history.cursor === 0}
            onClick={() => setHistory(undoPresentation(history))}
          >
            ↶
          </button>
          <button
            aria-label="Redo"
            disabled={history.cursor === history.snapshots.length - 1}
            onClick={() => setHistory(redoPresentation(history))}
          >
            ↷
          </button>
          <span aria-live="polite">{saveStatus}</span>
        </div>
      </header>
      <aside aria-label="Slide navigator" className={styles.slides}>
        {document.slides.map((slide, index) => (
          <button
            aria-current={slide.id === document.activeSlideId}
            key={slide.id}
            onClick={() => {
              const next = structuredClone(document);
              next.activeSlideId = slide.id;
              setHistory(commitPresentation(history, next));
              setSelectedElementId(null);
            }}
          >
            <span>{index + 1}</span>
            <b>{slide.name}</b>
          </button>
        ))}
      </aside>
      <section className={styles.stage}>
        <div
          aria-label={`Slide canvas: ${activeSlide.name}`}
          className={styles.canvas}
          style={{ aspectRatio: `${SLIDE_WIDTH} / ${SLIDE_HEIGHT}` }}
        >
          {activeSlide.elements.map((element, index) => (
            <div
              aria-label={element.name}
              className={`${styles.element} ${
                selectedElementId === element.id ? styles.selected : ""
              }`}
              key={element.id}
              onPointerDown={(event) => beginPointer(event, element, "move")}
              onPointerUp={(event) => endPointer(event, element.id)}
              role="button"
              style={{
                background:
                  element.type === "text" ? "transparent" : element.style.fill,
                color: element.style.textColor,
                fontSize: `${element.style.fontSize}px`,
                fontWeight: element.style.fontWeight,
                height: `${(element.bounds.height / SLIDE_HEIGHT) * 100}%`,
                left: `${(element.bounds.x / SLIDE_WIDTH) * 100}%`,
                textAlign: element.style.textAlign,
                top: `${(element.bounds.y / SLIDE_HEIGHT) * 100}%`,
                width: `${(element.bounds.width / SLIDE_WIDTH) * 100}%`,
                zIndex: index + 1,
              }}
              tabIndex={0}
            >
              {element.type === "text" && element.text}
              {element.type === "chart" && (
                <PresentationChartElement
                  chart={chartData[element.chartVersionId]}
                />
              )}
              {element.type === "icon" && "✦"}
              {selectedElementId === element.id && (
                <button
                  aria-label={`Resize ${element.name}`}
                  className={styles.resize}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    beginPointer(event, element, "resize");
                  }}
                  onPointerUp={(event) => {
                    event.stopPropagation();
                    endPointer(event, element.id);
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </section>
      <aside className={styles.inspector}>
        <div className={styles.addRow}>
          <button onClick={addText}>Text</button>
          <button onClick={addShape}>Shape</button>
          <button onClick={addIcon}>Icon</button>
        </div>
        <h2>Saved charts</h2>
        {savedCharts.map((chart) => (
          <button
            className={styles.libraryItem}
            key={chart.chartVersionId}
            onClick={() => addChart(chart)}
          >
            <b>{chart.name}</b>
            <span>{chart.previewLabel}</span>
          </button>
        ))}
        <h2>Design</h2>
        <div className={styles.swatches}>
          {BRAND_COLORS.map((color) => (
            <button
              aria-label={`Apply brand color ${color}`}
              disabled={!selectedElement}
              key={color}
              onClick={() =>
                selectedElement &&
                updateElement(selectedElement.id, {
                  style: { ...selectedElement.style, fill: color },
                })
              }
              style={{ background: color }}
            />
          ))}
        </div>
        {selectedElement?.type === "text" && (
          <label>
            Text size
            <input
              aria-label="Text size"
              max={72}
              min={10}
              onChange={(event) =>
                updateElement(selectedElement.id, {
                  style: {
                    ...selectedElement.style,
                    fontSize: Number(event.target.value),
                  },
                })
              }
              type="number"
              value={selectedElement.style.fontSize}
            />
          </label>
        )}
        <h2>Layers</h2>
        {[...activeSlide.elements].reverse().map((element) => (
          <div className={styles.layer} key={element.id}>
            <button onClick={() => setSelectedElementId(element.id)}>
              {element.name}
            </button>
            <button
              aria-label={`Bring ${element.name} forward`}
              onClick={() =>
                commit(
                  movePresentationLayer(
                    document,
                    activeSlide.id,
                    element.id,
                    1,
                  ),
                )
              }
            >
              ↑
            </button>
          </div>
        ))}
        {selectedElement && (
          <div className={styles.nudges}>
            <button
              onClick={() =>
                updateElement(selectedElement.id, {
                  bounds: constrainBounds(
                    {
                      ...selectedElement.bounds,
                      x: selectedElement.bounds.x + 0.125,
                    },
                    SLIDE_WIDTH,
                    SLIDE_HEIGHT,
                  ),
                })
              }
            >
              Move right
            </button>
            <button
              onClick={() =>
                updateElement(selectedElement.id, {
                  bounds: constrainBounds(
                    {
                      ...selectedElement.bounds,
                      width: selectedElement.bounds.width + 0.25,
                    },
                    SLIDE_WIDTH,
                    SLIDE_HEIGHT,
                  ),
                })
              }
            >
              Grow
            </button>
          </div>
        )}
      </aside>
    </main>
  );
}
