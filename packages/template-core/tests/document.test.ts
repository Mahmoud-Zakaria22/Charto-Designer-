import { describe, expect, it } from "vitest";

import {
  MAX_PRESENTATION_HISTORY,
  addPresentationElement,
  commitPresentation,
  constrainBounds,
  constrainToSlot,
  createPresentationHistory,
  currentPresentation,
  findPresentationSlot,
  getUnoccupiedSlots,
  isElementCompatibleWithSlot,
  movePresentationLayer,
  redoPresentation,
  undoPresentation,
  updatePresentationElement,
  type ChartPresentationElement,
  type PresentationDocument,
  type PresentationSlide,
  type TemplateSlot,
  type TextPresentationElement,
} from "../src";

const element: TextPresentationElement = {
  bounds: { height: 0.7, width: 4, x: 0.6, y: 0.4 },
  id: "title",
  locked: false,
  name: "Title",
  slotId: null,
  style: {
    fill: "#FFFFFF",
    fontSize: 32,
    fontWeight: 800,
    textAlign: "left",
    textColor: "#014B63",
  },
  text: "Board performance",
  type: "text",
};

const chartSlot: TemplateSlot = {
  bounds: { height: 4, width: 8, x: 1, y: 2 },
  id: "slot-chart",
  name: "Chart",
  placeholder: "Insert chart",
  sampleText: "",
  type: "chart",
};

const textSlot: TemplateSlot = {
  bounds: { height: 1, width: 6, x: 1, y: 0.4 },
  id: "slot-title",
  name: "Title",
  placeholder: "Insert title",
  sampleText: "",
  type: "text",
};

function document(slots: TemplateSlot[] = []): PresentationDocument {
  return {
    activeSlideId: "slide-1",
    id: "presentation-1",
    projectId: "project-1",
    revision: 1,
    slides: [
      {
        elements: [element],
        id: "slide-1",
        name: "Overview",
        slots,
        templateSlideIndex: 0,
      },
    ],
    templateVersionId: "template-version-1",
    title: "Board story",
    updatedAt: "2026-07-26T00:00:00.000Z",
    version: 1,
  };
}

describe("presentation document state", () => {
  it("snaps and constrains dragged or resized bounds", () => {
    expect(
      constrainBounds(
        { height: 1.02, width: 3.91, x: 12.9, y: -1 },
        13.333,
        7.5,
      ),
    ).toEqual({ height: 1, width: 3.875, x: 9.458, y: 0 });
  });

  it("updates elements immutably and orders layers", () => {
    const original = document();
    const added = addPresentationElement(original, "slide-1", {
      ...element,
      id: "subtitle",
      name: "Subtitle",
    });
    const moved = movePresentationLayer(added, "slide-1", "subtitle", -1);
    const updated = updatePresentationElement(moved, "slide-1", "subtitle", {
      bounds: { ...element.bounds, x: 2 },
    });

    expect(original.slides[0]?.elements).toHaveLength(1);
    expect(updated.slides[0]?.elements.map(({ id }) => id)).toEqual([
      "subtitle",
      "title",
    ]);
    expect(updated.slides[0]?.elements[0]?.bounds.x).toBe(2);
  });

  it("keeps bounded branching undo and redo history", () => {
    let history = createPresentationHistory(document());
    for (let index = 0; index < 70; index += 1) {
      const current = currentPresentation(history);
      current.title = `Revision ${index}`;
      history = commitPresentation(history, current);
    }
    expect(history.snapshots).toHaveLength(MAX_PRESENTATION_HISTORY);
    history = undoPresentation(history);
    expect(currentPresentation(history).title).toBe("Revision 68");
    history = redoPresentation(history);
    expect(currentPresentation(history).title).toBe("Revision 69");
  });
});

describe("slot-constrained placement", () => {
  it("reports slot/element type compatibility", () => {
    expect(isElementCompatibleWithSlot("chart", "chart")).toBe(true);
    expect(isElementCompatibleWithSlot("text", "chart")).toBe(false);
    expect(isElementCompatibleWithSlot("icon", "shape")).toBe(true);
    expect(isElementCompatibleWithSlot("chart", "image")).toBe(false);
  });

  it("clamps bounds to the slot rect rather than the whole slide", () => {
    expect(
      constrainToSlot({ height: 10, width: 10, x: 0, y: 0 }, chartSlot),
    ).toEqual({ height: 4, width: 8, x: 1, y: 2 });
  });

  it("finds a slot by id and lists unoccupied slots", () => {
    const slide: PresentationSlide = {
      elements: [{ ...element, slotId: "slot-title" }],
      id: "slide-1",
      name: "Overview",
      slots: [chartSlot, textSlot],
      templateSlideIndex: 0,
    };
    expect(findPresentationSlot(slide, "slot-chart")).toEqual(chartSlot);
    expect(findPresentationSlot(slide, "missing")).toBeUndefined();
    expect(getUnoccupiedSlots(slide)).toEqual([chartSlot]);
  });

  it("clamps a new element's bounds to its slot on add", () => {
    const chartElement: ChartPresentationElement = {
      bounds: { height: 10, width: 10, x: 0, y: 0 },
      chartVersionId: "chart-version-1",
      id: "chart-1",
      locked: false,
      name: "Revenue",
      slotId: "slot-chart",
      style: element.style,
      type: "chart",
    };
    const next = addPresentationElement(
      document([chartSlot]),
      "slide-1",
      chartElement,
    );
    expect(next.slides[0]?.elements[1]?.bounds).toEqual(chartSlot.bounds);
  });

  it("rejects placing an element into an incompatible slot", () => {
    const chartElement: ChartPresentationElement = {
      bounds: { height: 1, width: 1, x: 0, y: 0 },
      chartVersionId: "chart-version-1",
      id: "chart-1",
      locked: false,
      name: "Revenue",
      slotId: "slot-title",
      style: element.style,
      type: "chart",
    };
    const original = document([textSlot]);
    const next = addPresentationElement(original, "slide-1", chartElement);
    expect(next).toBe(original);
  });

  it("rejects placing an element into a slot that does not exist on the slide", () => {
    const chartElement: ChartPresentationElement = {
      bounds: { height: 1, width: 1, x: 0, y: 0 },
      chartVersionId: "chart-version-1",
      id: "chart-1",
      locked: false,
      name: "Revenue",
      slotId: "missing-slot",
      style: element.style,
      type: "chart",
    };
    const original = document([chartSlot]);
    const next = addPresentationElement(original, "slide-1", chartElement);
    expect(next).toBe(original);
  });

  it("keeps a slot-bound element's updates clamped to the slot", () => {
    const withSlot = document([chartSlot, textSlot]);
    withSlot.slides[0]!.elements[0]!.slotId = "slot-title";
    const updated = updatePresentationElement(withSlot, "slide-1", "title", {
      bounds: { height: 20, width: 20, x: 0, y: 0 },
    });
    expect(updated.slides[0]?.elements[0]?.bounds).toEqual(textSlot.bounds);
  });
});
