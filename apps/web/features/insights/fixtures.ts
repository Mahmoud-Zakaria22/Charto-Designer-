import type { DeterministicInsightView } from "./types";

const datasetVersionId = "50000000-0000-0000-0000-000000000001";

export const INSIGHT_FIXTURES: DeterministicInsightView[] = [
  {
    evidence: {
      calculation: "highest(revenue)",
      datasetVersionId,
      fields: ["month", "revenue"],
      labels: ["Jul"],
      rowIndices: [6],
      values: { value: 100 },
    },
    id: "highest-jul",
    numericValue: 100,
    text: "Jul has the highest value at 100.00.",
    title: "Highest value",
    type: "highestValue",
  },
  {
    evidence: {
      calculation: "last - first",
      datasetVersionId,
      fields: ["month", "revenue"],
      labels: ["Jan", "Jul"],
      rowIndices: [0, 6],
      values: { change: 90, first: 10, last: 100 },
    },
    id: "change-jan-jul",
    numericValue: 90,
    text: "Revenue changed by +90.00 from Jan to Jul.",
    title: "Absolute change",
    type: "absoluteChange",
  },
  {
    evidence: {
      calculation: "Pearson correlation; warning threshold abs(r) >= 0.8",
      datasetVersionId,
      fields: ["revenue", "marketDemand"],
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"],
      rowIndices: [0, 1, 2, 3, 4, 5, 6],
      values: { correlation: 1 },
    },
    id: "correlation-demand",
    numericValue: 1,
    text: "Revenue and market demand have a strong positive correlation; correlation is not causation.",
    title: "Correlation warning",
    type: "correlationWarning",
  },
];
