# Chart Engine Plan

## Core decision

During the first production milestones:

- **Chart.js remains the primary browser engine** because the working prototype already uses it extensively.
- Existing chart logic is extracted into a typed adapter.
- Python does not replace the browser editor.
- Python produces normalized data, recommendations, deterministic insights, and export-ready specifications.

## Advanced Python visualization

Use Plotly for:

- server-generated interactive HTML fragments where needed;
- advanced analytical chart specifications;
- high-resolution PNG/SVG/PDF through Kaleido;
- charts not yet supported by the browser adapter.

Use Matplotlib only for specialized publication-style static output where Plotly is unsuitable.

Do not expose multiple engine choices to normal users. The chart specification selects an implementation internally.

## Package design

```text
packages/chart-core/
├─ src/
│  ├─ contracts.ts
│  ├─ registry.ts
│  ├─ recommendations.ts
│  ├─ themes/
│  ├─ adapters/
│  │  ├─ chartjs.ts
│  │  └─ plotly.ts
│  ├─ controls/
│  └─ validation/
```

## Preserve from the prototype

- standard chart types;
- creative chart types;
- chart help metadata;
- auto-design behavior;
- executive/creative presets;
- color style;
- shadow style;
- label shape;
- label shadow;
- column shape and width;
- grid, labels, and legend toggles;
- chart element eye controls;
- native editable PPT support where possible;
- high-resolution fallback for unsupported PPT-native charts.

## Chart recommendation pipeline

Python extracts features:

- number of rows;
- number of numeric fields;
- categorical cardinality;
- time/date presence;
- ordered categories;
- positive/negative values;
- target fields;
- part-to-whole suitability;
- distribution suitability;
- correlation suitability.

Rules produce ranked candidates:

```json
[
  {
    "chartType": "line",
    "score": 0.94,
    "reason": "A date field and one continuous measure were detected.",
    "warnings": []
  }
]
```

## Chart quality gates

- no unreadable label collisions;
- palette contrast checked;
- zero/negative behavior correct;
- axes and units correct;
- dense charts simplify automatically;
- no misleading truncation by default;
- export matches editor preview.
