import type {
  ChartFieldEncoding,
  ChartSpecification,
  DatasetFieldSchema,
  DatasetFieldType,
  EncodingType,
} from "@charto/contracts";

export type ChartBindingIssueCode = "INCOMPATIBLE_FIELD_TYPE" | "UNKNOWN_FIELD";

export interface ChartBindingIssue {
  code: ChartBindingIssueCode;
  field: string;
  path: string;
}

const COMPATIBLE_TYPES: Record<EncodingType, readonly DatasetFieldType[]> = {
  category: ["boolean", "integer", "number", "text"],
  number: ["integer", "number"],
  // Phase 8 preserves normalized date-like values as safe text. A later
  // dataset-contract version can add a native temporal type explicitly.
  temporal: ["text"],
};

interface LocatedEncoding {
  encoding: ChartFieldEncoding;
  path: string;
}

function listEncodings(specification: ChartSpecification): LocatedEncoding[] {
  return [
    { encoding: specification.encoding.x, path: "encoding.x" },
    ...specification.encoding.y.map((encoding, index) => ({
      encoding,
      path: `encoding.y[${index}]`,
    })),
    ...(specification.encoding.series
      ? [
          {
            encoding: specification.encoding.series,
            path: "encoding.series",
          },
        ]
      : []),
  ];
}

export function validateChartDatasetBindings(
  specification: ChartSpecification,
  datasetSchema: readonly DatasetFieldSchema[],
): ChartBindingIssue[] {
  const fields = new Map(datasetSchema.map((field) => [field.name, field]));
  const issues: ChartBindingIssue[] = [];

  for (const located of listEncodings(specification)) {
    const datasetField = fields.get(located.encoding.field);
    if (!datasetField) {
      issues.push({
        code: "UNKNOWN_FIELD",
        field: located.encoding.field,
        path: located.path,
      });
      continue;
    }

    if (
      !COMPATIBLE_TYPES[located.encoding.type].includes(
        datasetField.inferredType,
      )
    ) {
      issues.push({
        code: "INCOMPATIBLE_FIELD_TYPE",
        field: located.encoding.field,
        path: located.path,
      });
    }
  }

  return issues;
}
