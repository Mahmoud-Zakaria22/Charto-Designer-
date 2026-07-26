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

export type InsightProviderMode = "disabled" | "local" | "remote";

export interface ProviderInsightView {
  approved: boolean;
  model: string;
  provider: Exclude<InsightProviderMode, "disabled">;
  providerText: string;
  providerTitle: string;
  source: DeterministicInsightView;
}
