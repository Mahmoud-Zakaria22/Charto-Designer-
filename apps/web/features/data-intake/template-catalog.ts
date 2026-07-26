export interface DataTemplate {
  description: string;
  file: string;
  name: string;
}

export const DATA_TEMPLATES: DataTemplate[] = [
  {
    description: "Compare one or more measures across named groups.",
    file: "category-comparison.csv",
    name: "Category comparison",
  },
  {
    description: "Track one or more measures across dates or periods.",
    file: "time-series.csv",
    name: "Time series",
  },
  {
    description: "Compare several measures across the same categories.",
    file: "multi-series.csv",
    name: "Multi-series",
  },
  {
    description: "Show how categories contribute to a total.",
    file: "part-to-whole.csv",
    name: "Part-to-whole",
  },
  {
    description: "Capture observations for a frequency distribution.",
    file: "distribution.csv",
    name: "Distribution",
  },
  {
    description: "Compare two numeric variables observation by observation.",
    file: "correlation.csv",
    name: "Correlation",
  },
  {
    description: "Track current performance against a target.",
    file: "kpi-vs-target.csv",
    name: "KPI vs target",
  },
  {
    description: "Explain positive and negative changes from a starting value.",
    file: "waterfall.csv",
    name: "Waterfall",
  },
  {
    description: "Describe flows between a source and a destination.",
    file: "sankey-network.csv",
    name: "Sankey or network",
  },
  {
    description: "Rank causes with values and cumulative contribution.",
    file: "pareto.csv",
    name: "Pareto",
  },
];
