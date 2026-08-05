export const PRESENTATION_DOCUMENT_VERSION = 1 as const;
export const MAX_PRESENTATION_HISTORY = 60;

export type PresentationElementType = "chart" | "icon" | "shape" | "text";
export type ShapeKind = "circle" | "line" | "rectangle";
export type TextAlign = "center" | "left" | "right";
export type SlotType = "chart" | "image" | "shape" | "text";

export interface CanvasBounds {
  height: number;
  width: number;
  x: number;
  y: number;
}

/**
 * A designer-defined placement region on a template slide, extracted from
 * the imported PPTX (see `EditableSlot` in the Python template importer).
 * Slots are immutable properties of a template version; a presentation
 * copies them onto its own slides at creation time.
 */
export interface TemplateSlot {
  bounds: CanvasBounds;
  id: string;
  name: string;
  placeholder: string | null;
  sampleText: string;
  type: SlotType;
}

/** The full slot layout for one slide of a template version. */
export interface TemplateSlideLayout {
  index: number;
  previewAssetId: string;
  slots: TemplateSlot[];
}

export interface ElementStyle {
  fill: string;
  fontSize: number;
  fontWeight: 400 | 600 | 800;
  textAlign: TextAlign;
  textColor: string;
}

interface BasePresentationElement {
  bounds: CanvasBounds;
  id: string;
  locked: boolean;
  name: string;
  /**
   * The template slot this element is bound to, or null for freeform
   * placement. When set, `document.ts` clamps bounds to the slot's rect
   * and rejects placement of an incompatible element type.
   */
  slotId: string | null;
  style: ElementStyle;
  type: PresentationElementType;
}

export interface ChartPresentationElement extends BasePresentationElement {
  chartVersionId: string;
  type: "chart";
}

export interface IconPresentationElement extends BasePresentationElement {
  icon: "arrow-up" | "check" | "sparkle" | "target";
  type: "icon";
}

export interface ShapePresentationElement extends BasePresentationElement {
  shape: ShapeKind;
  type: "shape";
}

export interface TextPresentationElement extends BasePresentationElement {
  text: string;
  type: "text";
}

export type PresentationElement =
  | ChartPresentationElement
  | IconPresentationElement
  | ShapePresentationElement
  | TextPresentationElement;

export interface PresentationSlide {
  elements: PresentationElement[];
  id: string;
  name: string;
  /** Copied from the source template version's slide layout at creation time. Empty for freeform (non-templated) slides. */
  slots: TemplateSlot[];
  templateSlideIndex: number;
}

export interface PresentationDocument {
  activeSlideId: string;
  id: string;
  projectId: string;
  revision: number;
  slides: PresentationSlide[];
  templateVersionId: string;
  title: string;
  updatedAt: string;
  version: typeof PRESENTATION_DOCUMENT_VERSION;
}

export interface PresentationHistory {
  cursor: number;
  snapshots: PresentationDocument[];
}

export interface PublishedTemplateCatalogItem {
  category: string;
  id: string;
  name: string;
  previewUrl: string;
  slideCount: number;
  tags: string[];
  templateVersionId: string;
}

export interface SavedChartLibraryItem {
  chartType: string;
  chartVersionId: string;
  name: string;
  previewLabel: string;
}
