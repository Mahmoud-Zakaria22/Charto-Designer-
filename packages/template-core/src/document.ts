import {
  MAX_PRESENTATION_HISTORY,
  type CanvasBounds,
  type PresentationDocument,
  type PresentationElement,
  type PresentationHistory,
} from "./types";

const GRID_INCHES = 0.125;
const MIN_ELEMENT_SIZE = 0.25;

export function clonePresentationDocument(
  document: PresentationDocument,
): PresentationDocument {
  return structuredClone(document);
}

export function snapCanvasValue(value: number): number {
  return Math.round(value / GRID_INCHES) * GRID_INCHES;
}

export function constrainBounds(
  bounds: CanvasBounds,
  slideWidth: number,
  slideHeight: number,
): CanvasBounds {
  const width = Math.min(
    slideWidth,
    Math.max(MIN_ELEMENT_SIZE, snapCanvasValue(bounds.width)),
  );
  const height = Math.min(
    slideHeight,
    Math.max(MIN_ELEMENT_SIZE, snapCanvasValue(bounds.height)),
  );
  return {
    height,
    width,
    x: Math.min(slideWidth - width, Math.max(0, snapCanvasValue(bounds.x))),
    y: Math.min(slideHeight - height, Math.max(0, snapCanvasValue(bounds.y))),
  };
}

export function updatePresentationElement(
  document: PresentationDocument,
  slideId: string,
  elementId: string,
  update: Partial<Pick<PresentationElement, "bounds" | "name" | "style">>,
): PresentationDocument {
  const next = clonePresentationDocument(document);
  const slide = next.slides.find((candidate) => candidate.id === slideId);
  const element = slide?.elements.find(
    (candidate) => candidate.id === elementId,
  );
  if (!element || element.locked) return document;
  if (update.bounds) element.bounds = { ...element.bounds, ...update.bounds };
  if (update.name !== undefined) element.name = update.name;
  if (update.style) element.style = { ...element.style, ...update.style };
  next.revision += 1;
  next.updatedAt = new Date().toISOString();
  return next;
}

export function addPresentationElement(
  document: PresentationDocument,
  slideId: string,
  element: PresentationElement,
): PresentationDocument {
  const next = clonePresentationDocument(document);
  const slide = next.slides.find((candidate) => candidate.id === slideId);
  if (
    !slide ||
    slide.elements.some((candidate) => candidate.id === element.id)
  ) {
    return document;
  }
  slide.elements.push(structuredClone(element));
  next.revision += 1;
  next.updatedAt = new Date().toISOString();
  return next;
}

export function movePresentationLayer(
  document: PresentationDocument,
  slideId: string,
  elementId: string,
  direction: -1 | 1,
): PresentationDocument {
  const next = clonePresentationDocument(document);
  const slide = next.slides.find((candidate) => candidate.id === slideId);
  if (!slide) return document;
  const current = slide.elements.findIndex(
    (element) => element.id === elementId,
  );
  const target = current + direction;
  if (current < 0 || target < 0 || target >= slide.elements.length)
    return document;
  [slide.elements[current], slide.elements[target]] = [
    slide.elements[target]!,
    slide.elements[current]!,
  ];
  next.revision += 1;
  next.updatedAt = new Date().toISOString();
  return next;
}

export function createPresentationHistory(
  initial: PresentationDocument,
): PresentationHistory {
  return { cursor: 0, snapshots: [clonePresentationDocument(initial)] };
}

export function commitPresentation(
  history: PresentationHistory,
  document: PresentationDocument,
): PresentationHistory {
  const branched = history.snapshots.slice(0, history.cursor + 1);
  branched.push(clonePresentationDocument(document));
  const snapshots = branched.slice(-MAX_PRESENTATION_HISTORY);
  return { cursor: snapshots.length - 1, snapshots };
}

export function currentPresentation(
  history: PresentationHistory,
): PresentationDocument {
  const snapshot = history.snapshots[history.cursor];
  if (!snapshot) throw new Error("Presentation history is empty.");
  return clonePresentationDocument(snapshot);
}

export function undoPresentation(
  history: PresentationHistory,
): PresentationHistory {
  return { ...history, cursor: Math.max(0, history.cursor - 1) };
}

export function redoPresentation(
  history: PresentationHistory,
): PresentationHistory {
  return {
    ...history,
    cursor: Math.min(history.snapshots.length - 1, history.cursor + 1),
  };
}
