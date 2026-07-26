# Phase 17 Golden Export Approval

The approved deterministic digests are stored in
`services/python-api/tests/golden/export_sha256.json` and enforced by
`test_approved_golden_export_hashes`.

The gate covers PNG, SVG, PDF, editable native-chart PPTX, advanced-chart PPTX
image fallback, and self-contained HTML using the same fixed chart source,
800×450 geometry, Charto brand palette, and normalized dataset rows.

Structural assertions additionally verify:

- PNG dimensions and RGBA transparency;
- valid PDF header/trailer;
- editable PPTX chart relationship, chart XML, and embedded `.xlsx`;
- absence of fallback media for supported charts;
- 2400×1350 image media and warning text for advanced charts;
- multiple exact-version dashboard cards and no external HTML script source.

Any intentional rendering change must be visually/structurally reviewed and
the manifest updated in the same checkpoint. An unexplained digest change
fails Phase 17.
