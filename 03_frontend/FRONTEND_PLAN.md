# Frontend Execution Plan

## Technology

- Next.js App Router
- React
- TypeScript
- CSS Modules or Tailwind with explicit design tokens
- Zustand for complex editor state
- TanStack Query for API state
- React Hook Form + Zod
- dnd-kit for canvas placement and sortable assets
- Chart.js through `packages/chart-core`

## Migration rule

Do not paste the 19,000-line HTML into a React component.

Instead:

1. Inventory the existing visual sections.
2. Extract tokens.
3. extract reusable components;
4. port one feature at a time;
5. compare visually;
6. keep the inspiration file untouched.

## Preserve from inspiration

- logo lockup;
- fixed top navigation;
- hero composition;
- hero animation language;
- navy/teal/aqua/gold/coral palette;
- chart showcase;
- rounded/glass card language;
- editor toolbar concepts;
- undo/redo;
- command input concept;
- chart element controls;
- chart help;
- auto-design;
- dashboard builder;
- saved charts;
- export controls.

## Component map

```text
PublicHero
BrandLogo
HeroChartShowcase
AppShell
WorkspaceSidebar
ProjectHeader
BrandPackEditor
DataSourceChooser
WorkbookReview
DataProfilePanel
CleaningReview
RecommendedChartGrid
ChartEditorShell
ChartControlPanel
ChartStage
ChartInsightPanel
SavedChartDrawer
DashboardBuilder
TemplateCatalog
PresentationCanvas
ExportDialog
```

## State ownership

- Server data: TanStack Query.
- Editor transient state: Zustand.
- Form state: React Hook Form.
- URL state: route/search parameters.
- Do not duplicate server resources in multiple stores.

## Frontend delivery order

1. Design tokens and shell.
2. Landing hero.
3. Login and workspace.
4. Brand setup.
5. Data intake screens using mocked contracts.
6. Recommended charts.
7. Manual editor.
8. Saved charts/dashboard.
9. Templates/presentation canvas.
10. Export and insight settings.
