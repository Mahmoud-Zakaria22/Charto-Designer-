import type {
  PresentationDocument,
  PublishedTemplateCatalogItem,
  SavedChartLibraryItem,
} from "@charto/template-core";

import {
  createMigrationSnapshot,
  MIGRATION_SAMPLE_DATA,
} from "@/features/chart-editor/sample-data";

import type { ResolvedPresentationChart } from "./presentation-chart-element";

export const TEMPLATE_CATALOG: PublishedTemplateCatalogItem[] = [
  {
    category: "Executive",
    id: "template-quarterly",
    name: "Quarterly Business Review",
    previewUrl: "/template-previews/quarterly-business-review.svg",
    slideCount: 6,
    tags: ["leadership", "performance", "quarterly"],
    templateVersionId: "template-version-quarterly",
  },
  {
    category: "Sales",
    id: "template-sales",
    name: "Sales Performance",
    previewUrl: "/template-previews/sales-performance.svg",
    slideCount: 5,
    tags: ["pipeline", "revenue", "sales"],
    templateVersionId: "template-version-sales",
  },
  {
    category: "Marketing",
    id: "template-campaign",
    name: "Campaign Readout",
    previewUrl: "/template-previews/campaign-readout.svg",
    slideCount: 4,
    tags: ["campaign", "marketing", "roi"],
    templateVersionId: "template-version-campaign",
  },
];

export const SAVED_CHART_LIBRARY: SavedChartLibraryItem[] = [
  {
    chartType: "bar",
    chartVersionId: "chart-version-revenue",
    name: "Revenue momentum",
    previewLabel: "FY revenue · Bar",
  },
  {
    chartType: "line",
    chartVersionId: "chart-version-growth",
    name: "Growth trajectory",
    previewLabel: "Monthly growth · Line",
  },
];

/** Resolved specification + data for each `SAVED_CHART_LIBRARY` entry, reusing the chart-editor's real sample-data generators rather than inventing new fixture data. */
export const PRESENTATION_CHART_DATA: Record<
  string,
  ResolvedPresentationChart
> = {
  "chart-version-growth": {
    data: MIGRATION_SAMPLE_DATA,
    snapshot: createMigrationSnapshot("line"),
  },
  "chart-version-revenue": {
    data: MIGRATION_SAMPLE_DATA,
    snapshot: createMigrationSnapshot("bar"),
  },
};

export function createFixturePresentation(
  template: PublishedTemplateCatalogItem = TEMPLATE_CATALOG[0]!,
): PresentationDocument {
  return {
    activeSlideId: "slide-cover",
    id: "presentation-revenue-story",
    projectId: "project-revenue-story",
    revision: 1,
    slides: [
      {
        elements: [
          {
            bounds: { height: 1.25, width: 7.5, x: 0.75, y: 0.75 },
            id: "title",
            locked: false,
            name: "Executive title",
            slotId: null,
            style: {
              fill: "transparent",
              fontSize: 34,
              fontWeight: 800,
              textAlign: "left",
              textColor: "#014B63",
            },
            text: "Revenue momentum",
            type: "text",
          },
          {
            bounds: { height: 4.25, width: 7.5, x: 0.75, y: 2 },
            chartVersionId: "chart-version-revenue",
            id: "hero-chart",
            locked: false,
            name: "Revenue momentum",
            slotId: null,
            style: {
              fill: "#FFFFFF",
              fontSize: 16,
              fontWeight: 600,
              textAlign: "left",
              textColor: "#014B63",
            },
            type: "chart",
          },
          {
            bounds: { height: 7.5, width: 0.25, x: 12.75, y: 0 },
            id: "accent",
            locked: false,
            name: "Brand accent",
            shape: "rectangle",
            slotId: null,
            style: {
              fill: "#FFCB1E",
              fontSize: 16,
              fontWeight: 400,
              textAlign: "center",
              textColor: "#014B63",
            },
            type: "shape",
          },
        ],
        id: "slide-cover",
        name: "Executive overview",
        slots: [],
        templateSlideIndex: 0,
      },
      {
        elements: [],
        id: "slide-detail",
        name: "Performance detail",
        slots: [],
        templateSlideIndex: 1,
      },
    ],
    templateVersionId: template.templateVersionId,
    title: "Revenue Story",
    updatedAt: "2026-07-26T10:00:00.000Z",
    version: 1,
  };
}
