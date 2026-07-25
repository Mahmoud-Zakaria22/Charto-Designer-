# Visual Reference and Preservation Guide

## Evidence index

The screenshots below were rendered directly from the protected HTML at 1600 × 1000. They are evidence, not redesign proposals.

| State | Evidence |
|---|---|
| Landing hero | [01_landing_hero.png](screenshots/01_landing_hero.png) |
| Brand Elements | [02_brand_elements.png](screenshots/02_brand_elements.png) |
| Add Data | [03_add_data.png](screenshots/03_add_data.png) |
| Resources | [04_resources.png](screenshots/04_resources.png) |
| Chart workspace | [05_chart_workspace.png](screenshots/05_chart_workspace.png) |
| Chart Help | [06_chart_help.png](screenshots/06_chart_help.png) |
| Data Manager | [07_data_manager.png](screenshots/07_data_manager.png) |
| Element controls | [08_element_controls.png](screenshots/08_element_controls.png) |
| Dashboard builder | [09_dashboard_builder.png](screenshots/09_dashboard_builder.png) |

### Landing hero

![Landing hero](screenshots/01_landing_hero.png)

### Chart workspace

![Chart workspace](screenshots/05_chart_workspace.png)

### Dashboard builder

![Dashboard builder](screenshots/09_dashboard_builder.png)

The screenshot capture also proves that the prototype’s logo image path is unresolved: Chrome displays the `Charto Designer logo` alt text.

## Logo and identity

The customer-journey map is the authoritative visual evidence for the logo:

- segmented circular “C” mark;
- deep navy left segments;
- aqua/teal right/bottom segments;
- small gold dot above and aqua dot below;
- “Charto” in deep navy;
- “Designer” in teal;
- clean geometric sans-serif treatment.

The HTML references this missing relative asset:

`Design elements and branding/ChatGPT Image May 8, 2026, 07_40_39 PM (1).png`

Phase 2 must use an approved, repository-owned SVG or transparent PNG and retain the mark’s proportions and two-line wordmark. It must not copy the broken path or redraw the logo casually.

## Exact color inventory

### Canonical six-color chart palette in the HTML

| Role | Hex |
|---|---|
| Deep navy | `#014B63` |
| Teal | `#087F86` |
| Aqua | `#2ED0BF` |
| Coral | `#CC2F67` |
| Orange | `#FF8707` |
| Gold | `#FFCB1E` |

The customer-journey Brand System panel shows the same palette without orange: `#014B63`, `#087F86`, `#2ED0BF`, `#FFCB1E`, `#CC2F67`.

### Semantic/supporting tokens in the HTML

| Token/use | Hex/value |
|---|---|
| Logo navy | `#013C5A` |
| Logo aqua | `#26E1CC` |
| Deep secondary | `#082E46` |
| Primary ink, early token | `#102033` |
| Main text, active landing token | `#162A35` |
| Muted, early token | `#6B7890` |
| Muted, active landing token | `#65738A` |
| Page | `#F4F4F2` |
| Surface | `#FFFFFF` |
| Soft surface | `#EEF3FA` |
| Charcoal | `#292B2E` |
| Hairline | `rgba(16, 32, 51, 0.12)` |

The Phase 2 token review must reconcile the two ink/muted definitions rather than selecting one silently.

### Key gradients

- Primary CTA: deep navy → coral.
- Hero headline accent: coral → orange → gold.
- Brand/wave visuals: navy → teal → aqua with coral/gold/orange accents.
- Page background: white → pale cool gray/blue.
- Glass surfaces: translucent white with blur and cool shadows.

## Typography

Primary UI font:

- Inter, then Segoe UI, Arial, sans-serif.

Additional loaded families used by preset/creative treatments:

- Source Serif 4;
- IBM Plex Sans;
- Manrope;
- Space Grotesk;
- Archivo Black;
- Inter Tight.

Monospace inputs/help samples use Consolas/SFMono-compatible stacks.

Visual characteristics to preserve:

- very heavy headline and control weights;
- compact uppercase kickers;
- large negative letter spacing on hero/editor headings;
- small, bold muted metadata;
- rounded, presentation-oriented CTA labels.

## Hero section

### Composition

- Full-height layout below a 76 px translucent top bar.
- Left: badge, oversized two-line headline, lead copy, CTA and three feature cards.
- Right: large circular chart object with surrounding metrics.
- Background: pale neutral/cool gradient with aqua, coral and gold radial light.

### Hero chart design

The hero showcase is a CSS-built presentation object, not the application’s Chart.js canvas. It includes:

- multi-segment donut/pie in navy, teal, aqua, coral, orange and gold;
- broad translucent orbit rings and grid;
- central white pill/toggle with a “C” mark;
- small animated bar shapes;
- orbit labels “Brand” and “Motion”;
- floating cards “94% Ready,” “6 Colors,” and “PPT Export”;
- animated bubbles, lights, sheen and halo;
- “Powered by Analytics team” capsule.

This bespoke composition is a signature visual and should not be replaced with a generic dashboard screenshot.

## Motion and transitions

The HTML defines **67 named CSS keyframes**. Motion is layered rather than using one global animation:

| Motion | Timing/behavior |
|---|---|
| Landing slide entry | `landingSlideIn`, 0.38 s ease, fade + 18 px rise |
| Hero aura | `heroAura`, 16 s alternating drift/rotation |
| Hero glows | `floatGlow`, 6–7 s |
| Badge pulse | `badgePulse`, 1.5 s |
| Start-creativity color wash | `colorWaveBloom`, 0.9 s with five staggered blobs; section changes after 360 ms |
| CTA rings | `ctaRing`, 1.45 s, second ring delayed 0.18 s |
| Hero showcase | breathe/turn/bar/line/donut/pie/orbit/bubble/light animations ranging roughly 1.15–24 s |
| Brand-wave canvas | continuous requestAnimationFrame wave deformation responding to pointer position |
| Chart.js charts | 850 ms `easeOutQuart`; custom-canvas shell uses 900 ms |
| Chart Help | `chartHelpIn`, 0.22 s |
| Data Manager | `dmFade`, 0.18 s |
| Common controls | hover/focus transitions around 0.12–0.35 s |

Preserve the hierarchy:

- slow ambient motion for large background/showcase objects;
- medium chart morphing;
- fast, restrained UI transitions;
- direct pointer response in Brand Elements;
- motion that communicates state rather than decorative noise.

### Motion defects/gaps

- Reduced motion statically renders the brand-wave canvas and disables one hover transform, but most CSS animations continue.
- `paletteLineDraw`, `paletteSparkRun` and `paletteDotPulse` are referenced without matching keyframes.
- Production must apply a global reduced-motion policy and test it.

## Surface language

- Rounded pills for actions and badges.
- 8–14 px control radii inside the editor.
- Larger 28–34 px glass cards on marketing surfaces.
- Cool, wide shadows such as `0 24px 70px rgba(20,40,80,.14)`.
- Translucent white panels with `backdrop-filter: blur(...)`.
- Strong navy headings and muted blue-gray body text.
- Aqua for positive/growth/interaction, gold for attention, coral for alerts/highlight.
- Dense but orderly editor with pale blue-gray workspace background.

## Journey-map visual direction

The customer-journey image adds a polished target composition:

- hero dashboard titled “Sales Performance Overview”;
- KPI cards for revenue, orders, average order value and growth;
- revenue trend, category donut and regional horizontal bars;
- one-line insight bar;
- Brand System card with palette, gradients and semantic accent usage;
- nine numbered user-flow cards;
- Key Build Modules list.

The nine intended journey stages are:

1. Landing & Login;
2. Brand Setup;
3. Insert Data;
4. Auto Charts;
5. Manual Charts;
6. Controls, Dashboard & Export;
7. Templates & Design Elements;
8. API & Local LLM Insights;
9. My Co-Workspace.

The image is a product-direction reference. It must not be mistaken for proof that authentication, persistence, cleansing or LLM integration already works.

## Responsive behavior

- At 1150 px, landing grids collapse to one column, the top bar becomes sticky and hero height becomes content-driven.
- At 720 px, most nav links hide, landing gutters reduce and data/resource grids become single-column.
- At 960 px, the studio becomes flow-based, rail becomes horizontal, left panel spans full width and inspector moves below.
- Data modals collapse at 820/780/620 px.
- The editable HTML export collapses to one column at 980 px and has print-only chart output.

## Visual preservation checklist

- [ ] Approved Charto logo asset and wordmark.
- [ ] Exact canonical palette and semantic color mapping.
- [ ] Hero copy hierarchy and circular chart showcase.
- [ ] Premium glass/soft-shadow surface system.
- [ ] Brand-wave interaction.
- [ ] Dense three-zone editor.
- [ ] Nine design presets with recognizable identities.
- [ ] Chart thumbnails grouped by intent.
- [ ] On-canvas element eyes.
- [ ] Chart Doctor, Help and Data Manager modal language.
- [ ] Transparent export affordances.
- [ ] Dashboard board typography, accent rule and chart cards.
- [ ] Responsive layouts and reduced-motion equivalent states.

## Reference integrity

The source reference hashes recorded at the start of Phase 0 must remain unchanged after documentation and status updates. Any future visual regression baseline must name the source hash and browser/viewport used to create it.
