export const brandColors = {
  deepNavy: "#014b63",
  teal: "#087f86",
  aqua: "#2ed0bf",
  gold: "#ffcb1e",
  coral: "#cc2f67",
  ink: "#102033",
  muted: "#6b7890",
  orange: "#ff8707",
} as const;

export const semanticColors = {
  page: "#f4f4f2",
  surface: "#ffffff",
  surfaceSoft: "#eef3fa",
  surfaceGlass: "rgba(255, 255, 255, 0.78)",
  border: "rgba(16, 32, 51, 0.12)",
  borderStrong: "rgba(1, 75, 99, 0.28)",
  success: brandColors.teal,
  warning: brandColors.gold,
  danger: brandColors.coral,
  information: brandColors.deepNavy,
} as const;

export const typography = {
  fontFamily: {
    sans: '"Inter", "Segoe UI", Arial, sans-serif',
    display: '"Inter Tight", "Inter", "Segoe UI", Arial, sans-serif',
    mono: '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
  },
  fontSize: {
    xs: "0.75rem",
    sm: "0.875rem",
    md: "1rem",
    lg: "1.125rem",
    xl: "1.375rem",
    "2xl": "1.75rem",
    "3xl": "2.25rem",
    display: "clamp(2.75rem, 7vw, 5.5rem)",
  },
  lineHeight: {
    tight: 1.05,
    heading: 1.18,
    body: 1.55,
  },
  fontWeight: {
    regular: 400,
    medium: 600,
    bold: 750,
    black: 900,
  },
} as const;

export const spacing = {
  0: "0",
  1: "0.125rem",
  2: "0.25rem",
  3: "0.375rem",
  4: "0.5rem",
  6: "0.75rem",
  8: "1rem",
  10: "1.25rem",
  12: "1.5rem",
  16: "2rem",
  20: "2.5rem",
  24: "3rem",
  32: "4rem",
  40: "5rem",
} as const;

export const radii = {
  xs: "0.375rem",
  sm: "0.625rem",
  md: "0.875rem",
  lg: "1.25rem",
  xl: "1.75rem",
  hero: "2.125rem",
  pill: "999px",
} as const;

export const shadows = {
  xs: "0 2px 8px rgba(20, 40, 80, 0.08)",
  sm: "0 8px 20px rgba(20, 40, 80, 0.1)",
  md: "0 14px 34px rgba(20, 40, 80, 0.12)",
  lg: "0 24px 70px rgba(20, 40, 80, 0.14)",
  focus: "0 0 0 4px rgba(46, 208, 191, 0.28)",
  coral: "0 14px 34px rgba(204, 47, 103, 0.2)",
} as const;

export const motion = {
  duration: {
    instant: "80ms",
    fast: "120ms",
    standard: "180ms",
    deliberate: "350ms",
    showcase: "500ms",
  },
  easing: {
    standard: "cubic-bezier(0.2, 0, 0, 1)",
    emphasized: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
} as const;

export const breakpoints = {
  compact: 620,
  mobile: 720,
  content: 780,
  tablet: 820,
  workspace: 960,
  wide: 1150,
} as const;

export type BrandColorName = keyof typeof brandColors;
