import {
  resolveChartStyle,
  type ChartStyleDefaults,
  type ChartStyleOverride,
} from "@charto/contracts";

export const DEFAULT_BRAND_PALETTE = [
  "#014B63",
  "#087F86",
  "#2ED0BF",
  "#FFCB1E",
  "#CC2F67",
  "#FF8707",
] as const;

export const BRAND_HEADING_FONTS = ["Inter Tight", "Inter", "Georgia"] as const;

export const BRAND_BODY_FONTS = ["Inter", "Arial", "Georgia"] as const;

export const BRAND_PRESETS = [
  "executive",
  "editorial",
  "bold",
  "minimal",
] as const;

export const LOGO_PLACEMENTS = [
  "top-left",
  "top-right",
  "footer-left",
  "footer-right",
] as const;

export type BrandHeadingFont = (typeof BRAND_HEADING_FONTS)[number];
export type BrandBodyFont = (typeof BRAND_BODY_FONTS)[number];
export type BrandPreset = (typeof BRAND_PRESETS)[number];
export type LogoPlacement = (typeof LOGO_PLACEMENTS)[number];

export interface BrandTypography {
  bodyFont: BrandBodyFont;
  headingFont: BrandHeadingFont;
}

export interface BrandChartDefaults {
  lockBrandColors: boolean;
  preset: BrandPreset;
  showGrid: boolean;
  showLabels: boolean;
  showLegend: boolean;
}

export interface BrandLogoMetadata {
  id: string;
  mimeType: "image/png" | "image/svg+xml";
  originalFilename: string;
  sha256: string;
  sizeBytes: number;
}

export interface BrandPackVersion {
  chartDefaults: BrandChartDefaults;
  createdAt: Date;
  id: string;
  logo: BrandLogoMetadata | null;
  logoPlacement: LogoPlacement;
  name: string;
  palette: string[];
  projectId: string;
  typography: BrandTypography;
  version: number;
}

export interface BrandProject {
  id: string;
  name: string;
  role: "editor" | "owner" | "viewer";
}

export interface BrandEditorData {
  current: BrandPackVersion | null;
  project: BrandProject;
  versions: Array<
    Pick<BrandPackVersion, "createdAt" | "id" | "name" | "version">
  >;
}

export interface BrandPackInput {
  chartDefaults: BrandChartDefaults;
  logo: ValidatedBrandLogo | null;
  logoPlacement: LogoPlacement;
  name: string;
  palette: string[];
  typography: BrandTypography;
}

export interface ValidatedBrandLogo {
  bytes: Uint8Array;
  mimeType: "image/png" | "image/svg+xml";
  originalFilename: string;
  sha256: string;
}

export type ChartBrandOverride = ChartStyleOverride<BrandPreset>;

export type ResolvedChartBrandDefaults = ChartStyleDefaults<BrandPreset> & {
  palette: string[];
};

export const DEFAULT_BRAND_TYPOGRAPHY: BrandTypography = {
  bodyFont: "Inter",
  headingFont: "Inter Tight",
};

export const DEFAULT_CHART_DEFAULTS: BrandChartDefaults = {
  lockBrandColors: true,
  preset: "executive",
  showGrid: false,
  showLabels: true,
  showLegend: false,
};

export function resolveChartBrandDefaults(
  brandPack: Pick<BrandPackVersion, "chartDefaults" | "palette">,
  override: ChartBrandOverride = {},
): ResolvedChartBrandDefaults {
  return resolveChartStyle(
    {
      ...brandPack.chartDefaults,
      palette: brandPack.palette,
    },
    override,
  );
}
