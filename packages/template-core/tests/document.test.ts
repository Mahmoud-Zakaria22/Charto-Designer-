import { describe, expect, it } from "vitest";

import {
  MAX_PRESENTATION_HISTORY,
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
  type TextPresentationElement,
} from "../src";

const element: TextPresentationElement = {
  bounds: { height: 0.7, width: 4, x: 0.6, y: 0.4 },
  id: "title",
  locked: false,
  name: "Title",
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

function document(): PresentationDocument {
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
