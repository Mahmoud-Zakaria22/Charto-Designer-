import type { ChartEncoding } from "@charto/contracts";

import type { ManualEditorField } from "./types";

export function validateManualMapping(
  encoding: ChartEncoding,
  fields: ManualEditorField[],
): string[] {
  const issues: string[] = [];
  const fieldMap = new Map(fields.map((field) => [field.name, field]));
  const encoded = [
    encoding.x.field,
    ...encoding.y.map((field) => field.field),
    ...(encoding.series ? [encoding.series.field] : []),
  ];

  if (new Set(encoded).size !== encoded.length) {
    issues.push("Each mapped field must have one role.");
  }
  if (!fieldMap.has(encoding.x.field)) {
    issues.push("Choose a valid X-axis field.");
  }
  if (!encoding.y.length) issues.push("Choose at least one Y-axis measure.");
  for (const measure of encoding.y) {
    const field = fieldMap.get(measure.field);
    if (!field || !["integer", "number"].includes(field.inferredType)) {
      issues.push(`${measure.field} is not a numeric normalized measure.`);
    }
  }
  if (encoding.series) {
    const field = fieldMap.get(encoding.series.field);
    if (!field || field.inferredType !== "text") {
      issues.push("Series must use a normalized categorical field.");
    }
  }
  return issues;
}
