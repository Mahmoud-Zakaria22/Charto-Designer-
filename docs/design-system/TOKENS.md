# Charto Design Tokens

## Purpose

These tokens translate the approved Charto visual language into reusable production values. The protected reference remains the source of truth; this document records the Phase 2 interpretation without changing that source.

## Brand colors

| Token         | Value     | Primary use                              |
| ------------- | --------- | ---------------------------------------- |
| `brand.navy`  | `#014b63` | Brand framing, headings, primary actions |
| `brand.teal`  | `#087f86` | Supporting brand surfaces and gradients  |
| `brand.aqua`  | `#2ed0bf` | Data marks, focus, active selection      |
| `brand.gold`  | `#ffcb1e` | Optimistic highlight and featured action |
| `brand.coral` | `#cc2f67` | Emphasis, danger, editorial accent       |
| `brand.ink`   | `#102033` | Primary text                             |
| `brand.muted` | `#6b7890` | Secondary text                           |

Supporting values preserve the reference surfaces: page `#f4f4f2`, surface `#ffffff`, soft surface `#eef3fa`, deep background `#082e46`, and orange `#ff8707`.

## Semantic mapping

- Primary action: navy background with white text.
- Focus and active selection: aqua, including a three-pixel visible outline.
- Success: teal.
- Warning or featured highlight: gold.
- Error or destructive action: coral.
- Body text: ink; supporting copy: muted.

Semantic colors never replace the brand tokens. They map interface intent onto the approved palette so future themes can remain predictable.

## Typography

- UI and body: `Inter`, then `Segoe UI`, Arial, sans-serif.
- Display: `Inter Tight`, then the UI stack.
- Data and token values: `SFMono-Regular`, Consolas, `Liberation Mono`, monospace.
- Strong negative tracking is reserved for large display headings.
- Body copy uses comfortable line height and avoids muted text below practical readability.

No webfont is bundled in Phase 2. Applications may load approved Inter files later while retaining the system fallbacks.

## Space scale

The package exports a compact `0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40` scale. CSS variables use the matching `--charto-space-*` names. Components use this scale for gaps and padding so workspace density and landing-page rhythm remain related.

## Radius scale

| Name   | Value   | Use                                 |
| ------ | ------- | ----------------------------------- |
| `xs`   | `6px`   | Small controls                      |
| `sm`   | `10px`  | Fields and compact cards            |
| `md`   | `14px`  | Standard component surfaces         |
| `lg`   | `20px`  | Content cards                       |
| `xl`   | `28px`  | Large panels                        |
| `hero` | `34px`  | Hero-scale visual surfaces          |
| `pill` | `999px` | Buttons, badges, segmented controls |

## Elevation

The reference shadow character is soft and blue-biased rather than neutral black. The production scale progresses from `0 2px 8px rgba(20, 40, 80, 0.08)` to the reference hero shadow `0 24px 70px rgba(20, 40, 80, 0.14)`.

## Motion

- Fast: `120ms` for small state acknowledgement.
- Standard: `180ms` for hover, press, and focus transitions.
- Deliberate: `350ms` for larger entrances.
- Standard easing: `cubic-bezier(0.2, 0, 0, 1)`.
- Emphasized easing: `cubic-bezier(0.22, 1, 0.36, 1)`.

Motion communicates hierarchy but is never required to understand state. Under `prefers-reduced-motion: reduce`, durations collapse to `0.01ms`, iteration is limited, smooth scrolling is disabled, and hover transforms are removed.

## Responsive breakpoints

The TypeScript token set records the reference-aligned breakpoints at `620`, `720`, `780`, `820`, `960`, and `1150` pixels. The base components adapt at `960px` and `620px`; composed views can use the additional reference thresholds when their content requires them.

## Source locations

- TypeScript values: `packages/design-system/src/tokens.ts`
- CSS custom properties: `packages/design-system/src/styles.css`
- Visual inspection surface: `packages/design-system/showcase/index.html`
