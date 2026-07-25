# Export Matrix

| Output | Use | Implementation |
|---|---|---|
| PNG | quick image | browser capture or server renderer |
| SVG | vector chart | Chart.js/Plotly-compatible vector path |
| PDF | document/static | server-side renderer |
| PPTX chart | editable supported charts | PptxGenJS or server-side PPTX builder |
| PPTX image | complex creative charts | high-resolution transparent image |
| HTML | interactive package | self-contained chart spec + runtime |
| Dashboard PDF/PPTX | multiple saved charts | background export job |

## Export validation

- title and subtitle;
- chart data;
- brand colors;
- dimensions;
- transparent/background option;
- fonts;
- labels;
- legend;
- notes/warnings;
- file naming;
- error recovery.
