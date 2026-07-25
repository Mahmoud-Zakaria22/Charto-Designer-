# Test Plan

## Frontend

- component tests;
- form validation;
- route protection;
- visual regression for hero and chart editor;
- accessibility tests;
- editor state tests.

## Backend

- API contract tests;
- authorization tests;
- upload validation;
- workbook inspection;
- cleaning rule fixtures;
- recommendation rule fixtures;
- export tests;
- provider fallback tests.

## End-to-end journeys

1. Sign in → create project.
2. Configure Brand Pack.
3. Upload simple Excel table.
4. Review and approve cleaning.
5. Generate recommended chart.
6. Edit manually.
7. Save chart.
8. Add to dashboard.
9. Add to PPT template.
10. Export and reopen project.

## Golden reference tests

Capture approved outputs for:

- hero section;
- executive bar chart;
- creative chart;
- dashboard;
- PowerPoint slide;
- transparent PNG.

A release fails when a visual or data change is unexplained.
