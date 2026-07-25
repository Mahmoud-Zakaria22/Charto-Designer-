# Template and Presentation Engine Plan

## User expectation

PPTX files placed in the application template folder must appear as professional selectable templates, not as raw downloads.

## Import pipeline

1. Admin uploads PPTX.
2. Store original file.
3. Extract slide count, size, theme, fonts, and media.
4. Render slide previews.
5. Identify or manually define editable slots.
6. Save layout JSON.
7. Publish template version.

## Template representation

```json
{
  "templateId": "uuid",
  "sourcePptxAssetId": "uuid",
  "slideSize": {"width": 13.333, "height": 7.5},
  "slides": [
    {
      "index": 0,
      "previewAssetId": "uuid",
      "slots": [
        {"id": "title", "type": "text", "x": 0.7, "y": 0.4, "w": 6, "h": 0.6},
        {"id": "chart", "type": "chart", "x": 0.7, "y": 1.4, "w": 8, "h": 4.8},
        {"id": "insight", "type": "text", "x": 9.1, "y": 1.4, "w": 3.4, "h": 3}
      ]
    }
  ]
}
```

## Editor

- slide navigator;
- zoom;
- snapping;
- guides;
- layers;
- drag/drop;
- resize;
- alignment;
- undo/redo;
- brand palette;
- chart library;
- icons/shapes;
- text controls.

## Export strategy

- Native editable PowerPoint charts for supported types.
- Vector SVG where safe.
- High-resolution PNG fallback for complex types.
- Preserve aspect ratio.
- Record export warnings.
- Keep template source immutable.
