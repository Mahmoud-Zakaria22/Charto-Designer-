# Product Requirements

## Product promise

Charto Designer turns spreadsheet data into professional, on-brand charts, dashboards, and editable presentation slides.

## Primary user journey

1. User views the interactive landing page.
2. User signs in.
3. User creates or opens a project.
4. User creates a Brand Pack.
5. User inserts data by paste, Excel, or CSV.
6. User reviews workbook structure and data quality.
7. User maps fields and approves suggested cleansing.
8. User receives recommended charts.
9. User edits a recommended chart or builds one manually.
10. User saves charts.
11. User creates a dashboard or presentation.
12. User chooses a template and places charts.
13. User optionally generates insights through deterministic Python, an API LLM, or a local LLM.
14. User exports PNG, SVG, PDF, PPTX, or an interactive HTML package.
15. User returns later through My Co-Workspace.

## MVP features

### Authentication and projects

- Email/password authentication.
- Password reset.
- Project creation.
- Project ownership and server-side authorization.
- Recent projects.

### Brand setup

- Transparent PNG/SVG logo upload.
- Primary and secondary colors.
- Typography selection.
- Default chart style.
- Logo placement rules.
- Brand preview.

### Data setup

- Paste table.
- Upload `.xlsx`, `.xls`, or `.csv`.
- Workbook review.
- Sheet and table detection.
- Header detection.
- Column type inference.
- Column mapping.
- Deterministic cleaning findings.
- Downloadable templates by chart family.
- Dataset versioning.

### Chart creation

- Recommended charts.
- Manual chart builder.
- Existing chart settings and element controls.
- Existing visual preset concepts.
- Chart explanation/help.
- Saved chart history.
- Dashboard builder.

### Templates

- PPTX template catalog.
- Template thumbnails.
- Slide layout/slot mapping.
- Editable slide canvas.
- Icons, shapes, and palettes.
- Chart placement.

### Insights

- Python rule-based summary.
- Optional remote LLM.
- Optional local LLM.
- Regenerate, approve, edit, and hide.
- Provider and prompt audit record.

### Workspace

- Projects.
- Folders.
- Dataset versions.
- Chart versions.
- Slide documents.
- Export history.
- Resume state.

## Explicit non-goals for the first release

- Real-time multi-user editing.
- Microservices.
- Automatic destructive data correction.
- Making AI mandatory.
- Replacing the current visual identity.
- Supporting every chart library at the same time.
