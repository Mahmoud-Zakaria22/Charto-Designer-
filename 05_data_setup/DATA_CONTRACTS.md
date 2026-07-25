# Data Contracts

## Workbook inspection response

```json
{
  "uploadId": "uuid",
  "sheets": [
    {
      "name": "Sales",
      "visible": true,
      "tables": [
        {
          "name": "SalesTable",
          "range": "A1:F500",
          "headerRow": 1,
          "rowCount": 499,
          "columnCount": 6
        }
      ],
      "regions": []
    }
  ]
}
```

## Dataset profile response

```json
{
  "datasetId": "uuid",
  "rowCount": 499,
  "columns": [
    {
      "name": "Revenue",
      "inferredType": "number",
      "nullable": false,
      "missingCount": 0,
      "uniqueCount": 412,
      "min": 1200,
      "max": 250000,
      "sampleValues": [1200, 5000, 7400]
    }
  ],
  "findings": []
}
```

## Separation rule

The design editor receives only:

- dataset ID;
- schema;
- safe sample;
- chart-ready transformed series.

It does not receive workbook parsing logic.
