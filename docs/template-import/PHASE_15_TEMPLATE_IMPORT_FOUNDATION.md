# Phase 15 — Template Import Foundation

## Approved boundary

Phase 15 turns administrator-supplied `.pptx` packages into immutable,
inspectable, versioned template records. It does not provide a user-facing
catalog, slide navigator, editable canvas, presentation document, chart
placement, autosave, or export rendering.

## Import flow

1. A trusted BFF identity calls the administrator route.
2. The database-backed `template_admins` grant is checked.
3. The request body is streamed with the configured 25 MiB limit.
4. The filename and template name are sanitized.
5. The OPC ZIP package is checked before extraction.
6. Presentation order, dimensions, theme, fonts, shapes, placeholders, and
   media are inspected.
7. One bounded SVG structural thumbnail is generated for each slide.
8. The original bytes, media, previews, and final layout metadata are committed
   atomically as a numbered template version.
9. The template aggregate points to the new version in draft state.
10. An administrator may explicitly publish or unpublish it.

## Security and limits

The inspector rejects:

- non-ZIP or incomplete PowerPoint packages;
- absolute, parent-traversal, duplicate, or backslash archive paths;
- encrypted entries;
- macros, ActiveX, and embedded objects;
- external slide targets;
- XML declarations containing DTDs or entities;
- more than 2,000 package parts or 500 slides;
- more than 150 MiB expanded content;
- unsafe compression ratios;
- more than 25 MiB extracted media;
- individual XML parts over 10 MiB.

No original slide text or media is logged. XML is parsed with the standard
library after active declarations are rejected. Preview labels are HTML
escaped.

## Persistence

Migration `20260726_0006` adds:

- `template_admins`;
- `templates`;
- `template_source_assets`;
- immutable `template_versions`;
- `template_media_assets`;
- `template_preview_assets`.

Database triggers reject any update to an original source asset or template
version. A new import for an existing template always appends a version, and an
identical source digest is rejected as a duplicate. Mutable publication state
and the current-version pointer live only on the template aggregate.

The source endpoint returns the exact stored PPTX bytes with their SHA-256
digest as an ETag. Preview endpoints return the generated SVG without exposing
a template catalog.

## Extracted layout contract

Every version records:

- exact EMU and derived-inch slide dimensions;
- ordered slides from `presentation.xml.rels`;
- one preview asset ID per slide;
- editable slots with stable per-slide IDs, name, type, placeholder, sample
  text, and inch-based bounds;
- theme colors plus major/minor Latin fonts;
- media path, MIME type, byte size, and SHA-256.

Slots are classified as text, chart, image, or shape. This is import metadata,
not a mutable presentation document.

## Administrator routes

- `POST /v1/admin/templates?name=...`
- `POST /v1/admin/templates/{template_id}/versions`
- `GET /v1/admin/templates/{template_id}`
- `POST /v1/admin/templates/{template_id}/publish`
- `POST /v1/admin/templates/{template_id}/unpublish`
- `GET /v1/admin/templates/{template_id}/versions/{version}/source`
- `GET /v1/admin/templates/{template_id}/versions/{version}/previews/{slide}`

All routes require both the trusted internal identity headers and an explicit
`template_admins` row. Public catalog access remains Phase 16.

## Real PPTX gate

The integration fixture creates a complete two-slide OPC PowerPoint package
with presentation relationships, 16:9 dimensions, a Charto theme, title and
chart placeholders, a PNG media relationship, slide master, and slide layout.
The live PostgreSQL test imports it through FastAPI, downloads byte-identical
source content, retrieves its preview, appends a revised second version,
publishes/unpublishes it, rejects a non-admin, and proves source/version
immutability at the database trigger.

## Phase 16 handoff

Phase 16 may read published template metadata and preview assets to build the
catalog and canvas. It must create separate persistent presentation documents;
it must never mutate imported template versions or original PPTX bytes.
