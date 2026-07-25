# Deterministic Cleaning Rules

## MVP rules

- entirely empty rows;
- entirely empty columns;
- duplicate rows;
- duplicate headers;
- missing headers;
- leading/trailing whitespace;
- inconsistent casing suggestions;
- numeric values stored as text;
- percentages stored inconsistently;
- malformed dates;
- mixed date formats;
- invalid booleans;
- thousands separators;
- currency symbols;
- impossible null patterns;
- formula/error cells;
- merged-cell warnings;
- hidden-sheet warnings.

## Finding schema

```json
{
  "id": "uuid",
  "rule": "numeric_text",
  "severity": "warning",
  "sheet": "Sales",
  "row": 14,
  "column": "Revenue",
  "originalValue": "$ 2,450",
  "suggestedValue": 2450,
  "explanation": "The value can be normalized to a number.",
  "automatic": false
}
```

## User control

- Preview every change.
- Approve all, approve selected, or reject.
- Explain impact.
- Keep audit history.
- Never hide destructive operations.
