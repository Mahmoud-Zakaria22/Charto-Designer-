export const PRESENTATION_DOCUMENT_VERSION = 1 as const;
export const MAX_PRESENTATION_HISTORY = 60;

export type PresentationElementType = "chart" | "icon" | "shape" | "text";
export type ShapeKind = "circle" | "line" | "rectangle";
export type TextAlign = "center" | "left" | "right";

export interface CanvasBounds {
  height: number;
  width: number;
  x: number;
  y: number;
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
