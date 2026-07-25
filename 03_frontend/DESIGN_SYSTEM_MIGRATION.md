# Design System Migration

## Existing Charto palette

- Deep navy: `#014b63`
- Teal: `#087f86`
- Aqua: `#2ed0bf`
- Gold: `#ffcb1e`
- Coral: `#cc2f67`
- Ink: `#102033`
- Muted: `#6b7890`

These values are already central to the inspiration file and must remain the default Charto identity.

## Token groups

```text
color.brand.*
color.semantic.*
surface.*
border.*
shadow.*
radius.*
space.*
font.*
motion.*
chart.*
```

## Required component states

Every component must include:

- default;
- hover;
- focus-visible;
- active;
- disabled;
- loading;
- empty;
- error;
- success.

## Hero preservation acceptance criteria

- Same logo asset or exact approved replacement.
- Same general two-column balance.
- Same premium motion character.
- Same hero chart concept.
- No generic SaaS-template replacement.
- Responsive without clipping.
- Reduced-motion mode.
- Lighthouse accessibility target.
