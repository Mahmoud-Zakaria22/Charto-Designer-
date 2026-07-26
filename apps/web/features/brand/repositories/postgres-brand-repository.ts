import type { Sql } from "postgres";

import type {
  BrandChartDefaults,
  BrandEditorData,
  BrandLogoMetadata,
  BrandPackInput,
  BrandPackVersion,
  BrandProject,
  BrandTypography,
  LogoPlacement,
} from "@/features/brand/types";
import type { WorkspaceIdentity } from "@/features/workspace/types";

interface BrandProjectRow {
  id: string;
  name: string;
  role: BrandProject["role"];
}

interface BrandPackRow {
  chart_defaults_json: BrandChartDefaults;
  created_at: Date;
  id: string;
  logo_asset_id: string | null;
  logo_mime_type: BrandLogoMetadata["mimeType"] | null;
  logo_original_filename: string | null;
  logo_sha256: string | null;
  logo_size_bytes: number | null;
  logo_placement: LogoPlacement;
  name: string;
  palette_json: string[];
  project_id: string;
  typography_json: BrandTypography;
  version: number;
}

interface BrandVersionRow {
  created_at: Date;
  id: string;
  name: string;
  version: number;
}

export interface AuthorizedBrandLogo {
  bytes: Uint8Array;
  mimeType: BrandLogoMetadata["mimeType"];
  originalFilename: string;
  sha256: string;
}

function mapBrandPack(row: BrandPackRow): BrandPackVersion {
  const logo =
    row.logo_asset_id &&
    row.logo_mime_type &&
    row.logo_original_filename &&
    row.logo_sha256 &&
    row.logo_size_bytes !== null
      ? {
          id: row.logo_asset_id,
          mimeType: row.logo_mime_type,
          originalFilename: row.logo_original_filename,
          sha256: row.logo_sha256,
          sizeBytes: row.logo_size_bytes,
        }
      : null;

  return {
    chartDefaults: row.chart_defaults_json,
    createdAt: row.created_at,
    id: row.id,
    logo,
    logoPlacement: row.logo_placement,
    name: row.name,
    palette: row.palette_json,
    projectId: row.project_id,
    typography: row.typography_json,
    version: row.version,
  };
}

export class PostgresBrandRepository {
  constructor(private readonly sql: Sql) {}

  async getEditorData(
    identity: WorkspaceIdentity,
    projectId: string,
  ): Promise<BrandEditorData | null> {
    const [project] = await this.sql<BrandProjectRow[]>`
      SELECT p.id, p.name, m.role
      FROM projects p
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE p.id = ${projectId}::uuid
        AND p.status = 'active'
    `;
    if (!project) return null;

    const [currentRows, versionRows] = await Promise.all([
      this.sql<BrandPackRow[]>`
        SELECT
          bp.id,
          bp.project_id,
          bp.logo_asset_id,
          bp.version,
          bp.name,
          bp.palette_json,
          bp.typography_json,
          bp.chart_defaults_json,
          bp.logo_placement,
          bp.created_at,
          logo.original_filename AS logo_original_filename,
          logo.mime_type AS logo_mime_type,
          logo.size_bytes AS logo_size_bytes,
          logo.sha256 AS logo_sha256
        FROM brand_pack_versions bp
        JOIN projects p ON p.id = bp.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
        LEFT JOIN brand_logo_assets logo ON logo.id = bp.logo_asset_id
        WHERE bp.project_id = ${projectId}::uuid
        ORDER BY bp.version DESC
        LIMIT 1
      `,
      this.sql<BrandVersionRow[]>`
        SELECT bp.id, bp.name, bp.version, bp.created_at
        FROM brand_pack_versions bp
        JOIN projects p ON p.id = bp.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
        WHERE bp.project_id = ${projectId}::uuid
        ORDER BY bp.version DESC
        LIMIT 8
      `,
    ]);

    return {
      current: currentRows[0] ? mapBrandPack(currentRows[0]) : null,
      project,
      versions: versionRows.map((version) => ({
        createdAt: version.created_at,
        id: version.id,
        name: version.name,
        version: version.version,
      })),
    };
  }

  async saveVersion(
    identity: WorkspaceIdentity,
    projectId: string,
    input: BrandPackInput,
  ): Promise<BrandPackVersion | null> {
    return this.sql.begin(async (transaction) => {
      const [project] = await transaction<BrandProjectRow[]>`
        SELECT p.id, p.name, m.role
        FROM projects p
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        WHERE p.id = ${projectId}::uuid
          AND p.status = 'active'
        FOR UPDATE OF p
      `;
      if (!project) return null;

      let logoAssetId: string | null = null;
      if (input.logo) {
        const [asset] = await transaction<{ id: string }[]>`
          INSERT INTO brand_logo_assets (
            project_id,
            original_filename,
            mime_type,
            size_bytes,
            sha256,
            content
          )
          VALUES (
            ${projectId}::uuid,
            ${input.logo.originalFilename},
            ${input.logo.mimeType},
            ${input.logo.bytes.length},
            ${input.logo.sha256},
            ${input.logo.bytes}
          )
          RETURNING id
        `;
        if (!asset) throw new Error("Brand logo storage failed.");
        logoAssetId = asset.id;
      } else {
        const [previous] = await transaction<
          { logo_asset_id: string | null }[]
        >`
          SELECT logo_asset_id
          FROM brand_pack_versions
          WHERE project_id = ${projectId}::uuid
          ORDER BY version DESC
          LIMIT 1
        `;
        logoAssetId = previous?.logo_asset_id ?? null;
      }

      const [saved] = await transaction<BrandPackRow[]>`
        WITH next_version AS (
          SELECT COALESCE(MAX(version), 0) + 1 AS value
          FROM brand_pack_versions
          WHERE project_id = ${projectId}::uuid
        )
        INSERT INTO brand_pack_versions (
          project_id,
          logo_asset_id,
          version,
          name,
          palette_json,
          typography_json,
          chart_defaults_json,
          logo_placement
        )
        SELECT
          ${projectId}::uuid,
          ${logoAssetId}::uuid,
          next_version.value,
          ${input.name},
          ${transaction.json(input.palette)},
          ${transaction.json({
            bodyFont: input.typography.bodyFont,
            headingFont: input.typography.headingFont,
          })},
          ${transaction.json({
            lockBrandColors: input.chartDefaults.lockBrandColors,
            preset: input.chartDefaults.preset,
            showGrid: input.chartDefaults.showGrid,
            showLabels: input.chartDefaults.showLabels,
            showLegend: input.chartDefaults.showLegend,
          })},
          ${input.logoPlacement}
        FROM next_version
        RETURNING
          id,
          project_id,
          logo_asset_id,
          version,
          name,
          palette_json,
          typography_json,
          chart_defaults_json,
          logo_placement,
          created_at,
          NULL::text AS logo_original_filename,
          NULL::text AS logo_mime_type,
          NULL::int AS logo_size_bytes,
          NULL::text AS logo_sha256
      `;
      if (!saved) throw new Error("Brand Pack version creation failed.");

      await transaction`
        UPDATE projects SET updated_at = NOW() WHERE id = ${projectId}::uuid
      `;

      if (!logoAssetId) return mapBrandPack(saved);
      const [withLogo] = await transaction<BrandPackRow[]>`
        SELECT
          bp.id,
          bp.project_id,
          bp.logo_asset_id,
          bp.version,
          bp.name,
          bp.palette_json,
          bp.typography_json,
          bp.chart_defaults_json,
          bp.logo_placement,
          bp.created_at,
          logo.original_filename AS logo_original_filename,
          logo.mime_type AS logo_mime_type,
          logo.size_bytes AS logo_size_bytes,
          logo.sha256 AS logo_sha256
        FROM brand_pack_versions bp
        JOIN brand_logo_assets logo ON logo.id = bp.logo_asset_id
        WHERE bp.id = ${saved.id}::uuid
      `;
      return withLogo ? mapBrandPack(withLogo) : mapBrandPack(saved);
    });
  }

  async getLogo(
    identity: WorkspaceIdentity,
    projectId: string,
    assetId: string,
  ): Promise<AuthorizedBrandLogo | null> {
    const [asset] = await this.sql<
      Array<{
        content: Uint8Array;
        mime_type: BrandLogoMetadata["mimeType"];
        original_filename: string;
        sha256: string;
      }>
    >`
      SELECT
        logo.content,
        logo.mime_type,
        logo.original_filename,
        logo.sha256
      FROM brand_logo_assets logo
      JOIN projects p ON p.id = logo.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE logo.id = ${assetId}::uuid
        AND logo.project_id = ${projectId}::uuid
    `;
    return asset
      ? {
          bytes: asset.content,
          mimeType: asset.mime_type,
          originalFilename: asset.original_filename,
          sha256: asset.sha256,
        }
      : null;
  }
}
