import type { ChartPreset } from "@charto/contracts";

import type { ChartPresetDefinition } from "./types";

export const CHART_PRESET_DEFINITIONS = {
  glassAqua: {
    background:
      "linear-gradient(135deg, rgba(46,208,191,.18), rgba(1,75,99,.08))",
    dark: false,
    id: "glassAqua",
    name: "Glass Aqua",
    palette: ["#014B63", "#087F86", "#2ED0BF", "#CC2F67", "#FF8707", "#FFCB1E"],
  },
  executive: {
    background: "#FFFFFF",
    dark: false,
    id: "executive",
    name: "Executive",
    palette: ["#0A2540", "#1D4E89", "#2C7BE5", "#B8860B", "#D4A017", "#607080"],
  },
  editorial: {
    background: "#FFFFFF",
    dark: false,
    id: "editorial",
    name: "Editorial",
    palette: ["#1A1A1A", "#CC2F67", "#E8956B", "#2B5D8F", "#6BA368", "#F5C842"],
  },
  fintech: {
    background: "#131A2E",
    dark: true,
    id: "fintech",
    name: "Fintech",
    palette: ["#2ED0BF", "#087F86", "#0FF5D8", "#CC2F67", "#FF4D6A", "#FFCB1E"],
  },
  pastelModern: {
    background: "#FCF8FB",
    dark: false,
    id: "pastelModern",
    name: "Pastel Modern",
    palette: ["#F4A4B4", "#A4C4F4", "#A4EDD4", "#D4A4F4", "#F4D4A4", "#F4F4A4"],
  },
  darkGlow: {
    background: "#060D1A",
    dark: true,
    id: "darkGlow",
    name: "Dark Glow",
    palette: ["#2ED0BF", "#CC2F67", "#FFCB1E", "#A78BFA", "#60A5FA", "#34D399"],
  },
  printMinimal: {
    background: "#FFFFFF",
    dark: false,
    id: "printMinimal",
    name: "Print Minimal",
    palette: ["#1A1A1A", "#444444", "#777777", "#AAAAAA", "#CC2F67", "#FFCB1E"],
  },
  boldPop: {
    background: "#FFF8F4",
    dark: false,
    id: "boldPop",
    name: "Bold Pop",
    palette: ["#CC2F67", "#FF8707", "#FFCB1E", "#014B63", "#2ED0BF", "#7C3AED"],
  },
  creativeLab: {
    background: "#071427",
    dark: true,
    id: "creativeLab",
    name: "Creative Lab",
    palette: ["#2ED0BF", "#FFCB1E", "#CC2F67", "#A78BFA", "#FF8707", "#60A5FA"],
  },
} as const satisfies Record<string, ChartPresetDefinition>;

export function getChartPreset(
  preset: ChartPreset | undefined,
): ChartPresetDefinition {
  if (preset === "bold") return CHART_PRESET_DEFINITIONS.boldPop;
  if (preset === "minimal") return CHART_PRESET_DEFINITIONS.printMinimal;
  return (
    CHART_PRESET_DEFINITIONS[preset as keyof typeof CHART_PRESET_DEFINITIONS] ??
    CHART_PRESET_DEFINITIONS.executive
  );
}
