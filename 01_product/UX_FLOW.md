# UX Flow and Screen Inventory

## Public experience

### `/`

Preserve the inspiration hero concept:

- fixed top bar;
- Charto Designer logo;
- existing premium palette;
- animated visual treatment;
- hero chart showcase;
- primary CTA;
- secondary explanation CTA.

### `/login`

- email;
- password;
- forgot password;
- social login only if configured;
- validation and loading states.

## Authenticated experience

### `/workspace`

- recent projects;
- project folders;
- new project;
- search;
- archived items.

### `/projects/[projectId]/brand`

- logo uploader;
- palette;
- typography;
- default chart styling;
- preview.

### `/projects/[projectId]/data`

A dedicated data area. Do not merge this into the design editor.

Substeps:

1. source selection;
2. file upload/paste;
3. workbook review;
4. table/sheet/column selection;
5. data profile;
6. cleansing findings;
7. field mapping;
8. save normalized dataset.

### `/projects/[projectId]/charts/recommended`

- recommended chart cards;
- recommendation reason;
- deterministic highlights;
- optional AI insight;
- open in editor.

### `/projects/[projectId]/charts/editor/[chartId]`

- left controls;
- center preview;
- right data/insights panel;
- undo/redo;
- chart element visibility;
- save version;
- export;
- add to dashboard;
- add to presentation.

### `/projects/[projectId]/templates`

- template catalog;
- PPT previews;
- template filters;
- select template.

### `/projects/[projectId]/presentations/[documentId]`

- slide navigator;
- editable canvas;
- asset panel;
- saved charts;
- icons/shapes;
- brand colors;
- text inspector;
- export.

### `/projects/[projectId]/dashboard`

- saved chart grid;
- layout options;
- title and metadata;
- export.

### `/settings/insights`

- deterministic mode;
- API provider settings;
- local LLM endpoint settings;
- model availability test;
- privacy warning;
- default insight style.
