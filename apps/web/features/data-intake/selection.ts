import type {
  ColumnMapping,
  DataSourceOption,
  RegionInspection,
  SheetInspection,
  WorkbookInspection,
} from "@/features/data-intake/types";

export function getSourceOptions(
  inspection: WorkbookInspection,
  sheet: SheetInspection,
): DataSourceOption[] {
  const options: DataSourceOption[] = [
    ...sheet.tables.map((table) => ({
      id: `table:${table.name}:${table.range}`,
      kind: "table" as const,
      label: `${table.name} · Excel table`,
      range: table.range,
    })),
    ...sheet.regions.map((region, index) => ({
      id: `range:${index}:${region.range}`,
      kind: "range" as const,
      label: `${region.range} · Detected range`,
      range: region.range,
    })),
  ];

  for (const namedRange of inspection.namedRanges) {
    for (const destination of namedRange.destinations) {
      const parsed = splitDestination(destination);
      if (
        parsed &&
        parsed.sheetName === sheet.name &&
        sheet.regions.some(
          (region) => normalizeRange(region.range) === parsed.range,
        )
      ) {
        options.push({
          id: `named:${namedRange.name}:${parsed.range}`,
          kind: "named-range",
          label: `${namedRange.name} · Named range`,
          range: parsed.range,
        });
      }
    }
  }

  return options;
}

export function resolveRegion(
  sheet: SheetInspection,
  option: DataSourceOption | undefined,
): RegionInspection | null {
  if (!option) return sheet.regions[0] ?? null;
  const normalized = normalizeRange(option.range);
  return (
    sheet.regions.find(
      (region) => normalizeRange(region.range) === normalized,
    ) ??
    sheet.regions[0] ??
    null
  );
}

export function createDefaultMapping(
  region: RegionInspection | null,
): ColumnMapping {
  if (!region) {
    return {
      categoryColumn: null,
      seriesColumn: null,
      valueColumns: [],
    };
  }
  const category =
    region.columns.find((column) =>
      ["text", "date", "datetime"].includes(column.inferredType),
    ) ?? region.columns[0];
  const values = region.columns
    .filter(
      (column) =>
        ["integer", "number"].includes(column.inferredType) &&
        column.index !== category?.index,
    )
    .map((column) => column.index);
  return {
    categoryColumn: category?.index ?? null,
    seriesColumn: null,
    valueColumns: values,
  };
}

export function mappingStorageKey(
  sheet: SheetInspection | undefined,
  option: DataSourceOption | undefined,
): string {
  return `${sheet?.name ?? "none"}:${option?.id ?? "none"}`;
}

function splitDestination(
  destination: string,
): { range: string; sheetName: string } | null {
  const separator = destination.lastIndexOf("!");
  if (separator < 1) return null;
  return {
    range: normalizeRange(destination.slice(separator + 1)),
    sheetName: destination
      .slice(0, separator)
      .replace(/^'(.*)'$/, "$1")
      .replace(/''/g, "'"),
  };
}

function normalizeRange(value: string): string {
  return value.replaceAll("$", "").toUpperCase();
}
