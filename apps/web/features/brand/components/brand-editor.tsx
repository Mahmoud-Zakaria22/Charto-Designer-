"use client";

import {
  type ChangeEvent,
  type CSSProperties,
  useActionState,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  saveBrandPackAction,
  type SaveBrandPackState,
} from "@/features/brand/actions";
import { BrandSubmitButton } from "@/features/brand/components/brand-submit-button";
import { BrandWavePreview } from "@/features/brand/components/brand-wave-preview";
import {
  BRAND_BODY_FONTS,
  BRAND_HEADING_FONTS,
  BRAND_PRESETS,
  DEFAULT_BRAND_PALETTE,
  DEFAULT_BRAND_TYPOGRAPHY,
  DEFAULT_CHART_DEFAULTS,
  LOGO_PLACEMENTS,
  type BrandEditorData,
  type LogoPlacement,
} from "@/features/brand/types";

import styles from "./brand-editor.module.css";

interface BrandEditorProps {
  data: BrandEditorData;
}

type PreviewStyle = CSSProperties & {
  "--brand-body-font": string;
  "--brand-heading-font": string;
  "--brand-primary": string;
  "--brand-secondary": string;
};

const placementLabels: Record<LogoPlacement, string> = {
  "footer-left": "Footer left",
  "footer-right": "Footer right",
  "top-left": "Top left",
  "top-right": "Top right",
};

const initialSaveBrandPackState = {
  message: "",
  status: "idle",
} satisfies SaveBrandPackState;
const completeHexColor = /^#[0-9A-F]{6}$/u;

export function BrandEditor({ data }: BrandEditorProps) {
  const current = data.current;
  const canEdit = data.project.role !== "viewer";
  const [saveState, formAction] = useActionState(
    saveBrandPackAction,
    initialSaveBrandPackState,
  );
  const [name, setName] = useState(
    current?.name ?? `${data.project.name} Brand`,
  );
  const [palette, setPalette] = useState<string[]>([
    ...(current?.palette ?? DEFAULT_BRAND_PALETTE),
  ]);
  const [paletteInputs, setPaletteInputs] = useState<string[]>([
    ...(current?.palette ?? DEFAULT_BRAND_PALETTE),
  ]);
  const [headingFont, setHeadingFont] = useState(
    current?.typography.headingFont ?? DEFAULT_BRAND_TYPOGRAPHY.headingFont,
  );
  const [bodyFont, setBodyFont] = useState(
    current?.typography.bodyFont ?? DEFAULT_BRAND_TYPOGRAPHY.bodyFont,
  );
  const [preset, setPreset] = useState(
    current?.chartDefaults.preset ?? DEFAULT_CHART_DEFAULTS.preset,
  );
  const [showLegend, setShowLegend] = useState(
    current?.chartDefaults.showLegend ?? DEFAULT_CHART_DEFAULTS.showLegend,
  );
  const [showLabels, setShowLabels] = useState(
    current?.chartDefaults.showLabels ?? DEFAULT_CHART_DEFAULTS.showLabels,
  );
  const [showGrid, setShowGrid] = useState(
    current?.chartDefaults.showGrid ?? DEFAULT_CHART_DEFAULTS.showGrid,
  );
  const [lockBrandColors, setLockBrandColors] = useState(
    current?.chartDefaults.lockBrandColors ??
      DEFAULT_CHART_DEFAULTS.lockBrandColors,
  );
  const [logoPlacement, setLogoPlacement] = useState<LogoPlacement>(
    current?.logoPlacement ?? "top-left",
  );
  const [previewLogoUrl, setPreviewLogoUrl] = useState<string | null>(
    current?.logo
      ? `/projects/${data.project.id}/brand/logo/${current.logo.id}`
      : null,
  );
  const [selectedLogoName, setSelectedLogoName] = useState(
    current?.logo?.originalFilename ?? "",
  );
  const [useChartOverride, setUseChartOverride] = useState(false);
  const [chartOverride, setChartOverride] = useState("#6A4BBC");

  useEffect(
    () => () => {
      if (previewLogoUrl?.startsWith("blob:"))
        URL.revokeObjectURL(previewLogoUrl);
    },
    [previewLogoUrl],
  );

  const previewPalette = useMemo(
    () => (useChartOverride ? [chartOverride, ...palette.slice(1)] : palette),
    [chartOverride, palette, useChartOverride],
  );

  const previewStyle: PreviewStyle = {
    "--brand-body-font":
      bodyFont === "Georgia"
        ? "Georgia, serif"
        : `${bodyFont}, Arial, sans-serif`,
    "--brand-heading-font":
      headingFont === "Georgia"
        ? "Georgia, serif"
        : `${headingFont}, Inter, Arial, sans-serif`,
    "--brand-primary": previewPalette[0] ?? DEFAULT_BRAND_PALETTE[0],
    "--brand-secondary": previewPalette[1] ?? DEFAULT_BRAND_PALETTE[1],
  };

  function updatePalette(index: number, color: string) {
    const normalized = color.toUpperCase();
    setPalette((existing) =>
      existing.map((value, colorIndex) =>
        colorIndex === index ? normalized : value,
      ),
    );
    setPaletteInputs((existing) =>
      existing.map((value, colorIndex) =>
        colorIndex === index ? normalized : value,
      ),
    );
  }

  function updatePaletteCode(index: number, value: string) {
    let normalized = value.trim().toUpperCase();
    if (normalized && !normalized.startsWith("#")) {
      normalized = `#${normalized}`;
    }
    setPaletteInputs((existing) =>
      existing.map((color, colorIndex) =>
        colorIndex === index ? normalized : color,
      ),
    );
    if (completeHexColor.test(normalized)) {
      setPalette((existing) =>
        existing.map((color, colorIndex) =>
          colorIndex === index ? normalized : color,
        ),
      );
    }
  }

  function selectLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPreviewLogoUrl((previous) => {
      if (previous?.startsWith("blob:")) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });
    setSelectedLogoName(file.name);
  }

  return (
    <form action={formAction} className={styles.editor}>
      <input name="projectId" type="hidden" value={data.project.id} />

      <section className={styles.controls} aria-label="Brand Pack controls">
        <div className={styles.controlIntro}>
          <span>Brand foundation</span>
          <h2>Make every chart feel unmistakably yours.</h2>
          <p>
            Save creates an immutable version. Your latest version becomes the
            project default when you return.
          </p>
        </div>

        <fieldset disabled={!canEdit}>
          <legend>Identity</legend>
          <label>
            <span>Brand Pack name</span>
            <input
              maxLength={80}
              name="name"
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </label>

          <label className={styles.logoUpload}>
            <span>Transparent logo</span>
            <input
              accept=".png,.svg,image/png,image/svg+xml"
              aria-label="Transparent logo upload"
              name="logo"
              onChange={selectLogo}
              type="file"
            />
            <small>
              PNG with alpha transparency or safe SVG, up to 2 MB. Leaving this
              empty preserves the current original.
            </small>
            {selectedLogoName && <strong>{selectedLogoName}</strong>}
          </label>

          <label>
            <span>Logo placement</span>
            <select
              name="logoPlacement"
              onChange={(event) =>
                setLogoPlacement(event.target.value as LogoPlacement)
              }
              value={logoPlacement}
            >
              {LOGO_PLACEMENTS.map((placement) => (
                <option key={placement} value={placement}>
                  {placementLabels[placement]}
                </option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset disabled={!canEdit}>
          <legend>Palette</legend>
          <p className={styles.fieldsetHint}>
            Pick visually or enter an exact six-digit HEX code such as #454565.
            Valid codes update every preview instantly.
          </p>
          <div className={styles.paletteControls}>
            {paletteInputs.map((inputValue, index) => (
              <div className={styles.paletteCard} key={index}>
                <label htmlFor={`brand-color-picker-${index}`}>
                  Color {index + 1}
                </label>
                <div className={styles.paletteInputRow}>
                  <input
                    aria-label={`Choose brand color ${index + 1} visually`}
                    id={`brand-color-picker-${index}`}
                    onChange={(event) =>
                      updatePalette(index, event.target.value)
                    }
                    type="color"
                    value={palette[index]}
                  />
                  <input
                    aria-label={`Brand color ${index + 1}`}
                    autoCapitalize="characters"
                    inputMode="text"
                    maxLength={7}
                    name="palette"
                    onChange={(event) =>
                      updatePaletteCode(index, event.target.value)
                    }
                    pattern="#[0-9A-Fa-f]{6}"
                    placeholder="#454565"
                    required
                    title="Enter six hexadecimal digits, for example #454565"
                    type="text"
                    value={inputValue}
                  />
                </div>
                <small>HEX color code</small>
              </div>
            ))}
          </div>
          <label className={styles.toggle}>
            <input
              checked={lockBrandColors}
              name="lockBrandColors"
              onChange={(event) => setLockBrandColors(event.target.checked)}
              type="checkbox"
            />
            <span>Keep new charts locked to Brand Pack colors by default</span>
          </label>
        </fieldset>

        <fieldset disabled={!canEdit}>
          <legend>Typography</legend>
          <div className={styles.twoColumns}>
            <label>
              <span>Heading font</span>
              <select
                name="headingFont"
                onChange={(event) =>
                  setHeadingFont(
                    event.target.value as (typeof BRAND_HEADING_FONTS)[number],
                  )
                }
                value={headingFont}
              >
                {BRAND_HEADING_FONTS.map((font) => (
                  <option key={font}>{font}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Body font</span>
              <select
                name="bodyFont"
                onChange={(event) =>
                  setBodyFont(
                    event.target.value as (typeof BRAND_BODY_FONTS)[number],
                  )
                }
                value={bodyFont}
              >
                {BRAND_BODY_FONTS.map((font) => (
                  <option key={font}>{font}</option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset disabled={!canEdit}>
          <legend>Chart defaults</legend>
          <label>
            <span>Default visual preset</span>
            <select
              name="preset"
              onChange={(event) =>
                setPreset(event.target.value as (typeof BRAND_PRESETS)[number])
              }
              value={preset}
            >
              {BRAND_PRESETS.map((value) => (
                <option key={value} value={value}>
                  {value[0]?.toUpperCase()}
                  {value.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.toggleGrid}>
            <label className={styles.toggle}>
              <input
                checked={showLabels}
                name="showLabels"
                onChange={(event) => setShowLabels(event.target.checked)}
                type="checkbox"
              />
              <span>Show data labels</span>
            </label>
            <label className={styles.toggle}>
              <input
                checked={showLegend}
                name="showLegend"
                onChange={(event) => setShowLegend(event.target.checked)}
                type="checkbox"
              />
              <span>Show legend</span>
            </label>
            <label className={styles.toggle}>
              <input
                checked={showGrid}
                name="showGrid"
                onChange={(event) => setShowGrid(event.target.checked)}
                type="checkbox"
              />
              <span>Show grid lines</span>
            </label>
          </div>
        </fieldset>

        {!canEdit && (
          <p className={styles.viewerNote}>
            Viewer access can inspect this Brand Pack but cannot create a new
            version.
          </p>
        )}
        <BrandSubmitButton disabled={!canEdit} />
        {saveState.status !== "idle" && (
          <p
            className={
              saveState.status === "success"
                ? styles.successMessage
                : styles.errorMessage
            }
            role={saveState.status === "success" ? "status" : "alert"}
          >
            {saveState.message}
          </p>
        )}
      </section>

      <aside className={styles.previewColumn}>
        <BrandWavePreview colors={previewPalette} />
        <section className={styles.previewShell} style={previewStyle}>
          <div className={styles.previewToolbar}>
            <span>Live brand preview</span>
            <strong>{preset}</strong>
          </div>
          <article className={styles.previewCard}>
            {previewLogoUrl ? (
              <div
                className={`${styles.previewLogo} ${styles[logoPlacement.replace("-", "")]}`}
              >
                {/* A normal img keeps SVG/PNG alpha intact on the checkerboard. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={`${name} logo preview`} src={previewLogoUrl} />
              </div>
            ) : (
              <div
                className={`${styles.previewLogo} ${styles[logoPlacement.replace("-", "")]}`}
              >
                <span aria-hidden="true">Logo</span>
              </div>
            )}
            <div className={styles.previewCopy}>
              <span>Quarterly performance</span>
              <h2>{name || "Your Brand"}</h2>
              <p>Revenue momentum across priority markets</p>
            </div>
            <div
              aria-label="Example branded bar chart"
              className={`${styles.chart} ${showGrid ? styles.withGrid : ""}`}
              role="img"
            >
              {[42, 68, 54, 88, 76, 96].map((height, index) => (
                <div className={styles.barSlot} key={height}>
                  {showLabels && <span>{height}</span>}
                  <i
                    style={{
                      background: previewPalette[index],
                      height: `${height}%`,
                    }}
                  />
                </div>
              ))}
            </div>
            {showLegend && (
              <div className={styles.legend}>
                <span>
                  <i style={{ background: previewPalette[0] }} /> Actual
                </span>
                <span>
                  <i style={{ background: previewPalette[2] }} /> Forecast
                </span>
              </div>
            )}
          </article>
        </section>

        <section className={styles.overrideCard}>
          <span className={styles.previewKicker}>Chart-level freedom</span>
          <h3>Brand by default. Flexible by choice.</h3>
          <p>
            This preview-only override demonstrates that a future chart can
            change one color without rewriting the saved Brand Pack.
          </p>
          <label className={styles.toggle}>
            <input
              checked={useChartOverride}
              onChange={(event) => setUseChartOverride(event.target.checked)}
              type="checkbox"
            />
            <span>Preview a chart-level primary-color override</span>
          </label>
          {useChartOverride && (
            <label className={styles.overrideColor}>
              <span>Chart-only color</span>
              <input
                aria-label="Chart-only override color"
                onChange={(event) => setChartOverride(event.target.value)}
                type="color"
                value={chartOverride}
              />
              <code>{chartOverride.toUpperCase()}</code>
            </label>
          )}
        </section>

        <section className={styles.versionCard}>
          <div>
            <span className={styles.previewKicker}>Saved history</span>
            <strong>
              {data.versions.length
                ? `${data.versions.length} recent version${data.versions.length === 1 ? "" : "s"}`
                : "No saved versions yet"}
            </strong>
          </div>
          {data.versions.length > 0 && (
            <ol>
              {data.versions.map((version) => (
                <li key={version.id}>
                  <span>v{version.version}</span>
                  <div>
                    <strong>{version.name}</strong>
                    <small>
                      {new Date(version.createdAt).toLocaleDateString("en", {
                        dateStyle: "medium",
                      })}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </form>
  );
}
