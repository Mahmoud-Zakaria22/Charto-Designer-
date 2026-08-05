import {
  MAX_PRESENTATION_HISTORY,
  type CanvasBounds,
  type PresentationDocument,
  type PresentationElement,
  type PresentationElementType,
  type PresentationHistory,
  type PresentationSlide,
  type SlotType,
  type TemplateSlot,
} from "./types";

const GRID_INCHES = 0.125;
const MIN_ELEMENT_SIZE = 0.25;

/**
 * Which element types may occupy which slot types. Image slots have no
 * compatible element type yet — Charto has no image-upload element kind —
 * so image slots remain unfillable until that element type exists.
 */
export const SLOT_COMPATIBLE_ELEMENT_TYPES: Readonly<
  Record<SlotType, readonly PresentationElementType[]>
> = {
  chart: ["chart"],
  image: [],
  shape: ["icon", "shape"],
  text: ["text"],
};

export function isElementCompatibleWithSlot(
  elementType: PresentationElementType,
  slotType: SlotType,
): boolean {
  return SLOT_COMPATIBLE_ELEMENT_TYPES[slotType].includes(elementType);
}

export function findPresentationSlot(
  slide: PresentationSlide,
  slotId: string,
): TemplateSlot | undefined {
  return slide.slots.find((slot) => slot.id === slotId);
}

/** Slots on this slide with no element currently bound to them. */
export function getUnoccupiedSlots(slide: PresentationSlide): TemplateSlot[] {
  const occupied = new Set(
    slide.elements
      .map((element) => element.slotId)
      .filter((slotId): slotId is string => slotId !== null),
  );
  return slide.slots.filter((slot) => !occupied.has(slot.id));
}

export function clonePresentationDocument(
  document: PresentationDocument,
): PresentationDocument {
  return structuredClone(document);
}

export function snapCanvasValue(value: number): number {
  return Math.round(value / GRID_INCHES) * GRID_INCHES;
}

/** Rounds to 1/10,000th of an inch — enough precision for EMU-derived slot geometry, without floating-point drift artifacts (e.g. `0.4 - 1 + 1` rendering as `0.3999999999999999`). */
function roundInches(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function clampBoundsWithin(
  bounds: CanvasBounds,
  region: CanvasBounds,
): CanvasBounds {
  const width = Math.min(
    region.width,
    Math.max(MIN_ELEMENT_SIZE, snapCanvasValue(bounds.width)),
  );
  const height = Math.min(
    region.height,
    Math.max(MIN_ELEMENT_SIZE, snapCanvasValue(bounds.height)),
  );
  return {
    height: roundInches(height),
    width: roundInches(width),
    x: roundInches(
      Math.min(
        region.x + region.width - width,
        Math.max(region.x, snapCanvasValue(bounds.x)),
      ),
    ),
    y: roundInches(
      Math.min(
        region.y + region.height - height,
        Math.max(region.y, snapCanvasValue(bounds.y)),
      ),
    ),
  };
}

export function constrainBounds(
  bounds: CanvasBounds,
  slideWidth: number,
  slideHeight: number,
): CanvasBounds {
  return clampBoundsWithin(bounds, {
    height: slideHeight,
    width: slideWidth,
    x: 0,
    y: 0,
  });
}

/** Clamps bounds to a slot's rect instead of the whole slide. */
export function constrainToSlot(
  bounds: CanvasBounds,
  slot: TemplateSlot,
): CanvasBounds {
  return clampBoundsWithin(bounds, slot.bounds);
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
  if (!slide || !element || element.locked) return document;
  if (update.bounds) {
    const merged = { ...element.bounds, ...update.bounds };
    const slot = element.slotId
      ? findPresentationSlot(slide, element.slotId)
      : undefined;
    element.bounds = slot ? constrainToSlot(merged, slot) : merged;
  }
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
  const placed = structuredClone(element);
  if (placed.slotId) {
    const slot = findPresentationSlot(slide, placed.slotId);
    if (!slot || !isElementCompatibleWithSlot(placed.type, slot.type)) {
      return document;
    }
    placed.bounds = constrainToSlot(placed.bounds, slot);
  }
  slide.elements.push(placed);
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
