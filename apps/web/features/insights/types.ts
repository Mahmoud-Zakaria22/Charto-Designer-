export type InsightType =
  | "absoluteChange"
  | "concentration"
  | "contributionShare"
  | "correlationWarning"
  | "highestValue"
  | "lowestValue"
  | "outlier"
  | "percentageChange"
  | "targetVariance"
  | "topCategory"
  | "topDriver"
  | "trendDirection";

export interface InsightEvidence {
  calculation: string;
  datasetVersionId: string;
  fields: string[];
  labels: string[];
  rowIndices: number[];
  values: Record<string, number>;
}

export interface DeterministicInsightView {
  evidence: InsightEvidence;
  id: string;
  numericValue: number;
  text: string;
  title: string;
  type: InsightType;
}
