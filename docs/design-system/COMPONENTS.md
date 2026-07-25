# Charto Component Contract

## Package use

Import components from `@charto/design-system` and load `@charto/design-system/styles.css` once in the consuming application. Wrap the relevant application root with `charto-theme` so the component typography and focus contract are applied.

Phase 2 intentionally contains no upload, data-processing, chart-recommendation, persistence, API, or backend behavior.

## Components

| Component                                                  | Contract                                                                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `BrandLogo`                                                | Approved segmented C mark and Charto Designer wordmark; compact and three size options                         |
| `Button`                                                   | Primary, secondary, ghost, danger, and gold variants; icon, disabled, active, hover, focus, and loading states |
| `Card`, `CardHeader`                                       | Surface, glass, outlined, and navy variants with optional brand accents                                        |
| `TextInput`, `Select`, `TextArea`                          | Required visible label, optional hint/error association, invalid and disabled states                           |
| `Modal`                                                    | Labelled dialog, focus entry and containment, Escape/backdrop close, and focus restoration                     |
| `Tabs`                                                     | Controlled or uncontrolled selection; Arrow Left/Right, Home, and End navigation                               |
| `Sidebar`, `SidebarSection`                                | Responsive left/right panels and structured control groups                                                     |
| `Toolbar`, `ToolbarGroup`, `ToolbarButton`                 | Semantic toolbar grouping with horizontal/vertical orientation and pressed state                               |
| `EmptyState`, `LoadingState`, `ErrorState`, `SuccessState` | Consistent status semantics and optional recovery action                                                       |

## Accessibility baseline

- Interactive controls expose native semantics and never rely on color alone.
- All keyboard targets receive a visible aqua focus outline through `:focus-visible`.
- Modal focus remains within the open dialog and returns to the opening control after close.
- Tabs use roving `tabIndex`, `aria-selected`, linked panels, and conventional arrow-key behavior.
- Field errors use `aria-invalid` and `aria-describedby`.
- Loading and completion feedback use `role="status"`; failures use `role="alert"`.
- Disabled controls remain visually distinct and non-interactive.
- Reduced-motion preferences are honored across every package component.

## Responsive behavior

- Sidebars become full-width stacked panels below the workspace threshold.
- Horizontal toolbars wrap while retaining semantic groups.
- Cards, headers, states, modal footers, and tab controls reduce padding or stack at narrow widths.
- Touch targets remain usable at phone widths.
- Components do not impose a desktop page shell, so later phases can compose them without layout overrides.

## Visual identity rules

- Deep navy owns structure and confidence.
- Aqua indicates selection, focus, and live data.
- Gold is used sparingly for priority and optimistic emphasis.
- Coral calls attention to important editorial or destructive moments.
- Rounded surfaces, soft blue shadows, crisp labels, and restrained transitions preserve the reference character.
- Do not replace the segmented Charto mark or turn the package into a generic neutral component library.

## Verification

Component behavior is covered by Vitest and Testing Library. The static showcase exercises the full token palette and representative responsive compositions without coupling the production package to a documentation framework.
