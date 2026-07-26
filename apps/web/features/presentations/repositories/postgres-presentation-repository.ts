import type {
  PresentationDocument,
  PresentationElement,
  PublishedTemplateCatalogItem,
} from "@charto/template-core";
import type { Sql } from "postgres";

import type { WorkspaceIdentity } from "@/features/workspace/types";

interface PresentationRow {
  created_at: Date;
  document_json: unknown;
  id: string;
  project_id: string;
  template_version_id: string;
  title: string;
  updated_at: Date;
  version: number;
  version_id: string;
}

export interface ReopenedPresentation {
  createdAt: Date;
  document: PresentationDocument;
  id: string;
  projectId: string;
  templateVersionId: string;
  title: string;
  updatedAt: Date;
  version: number;
  versionId: string;
}

function isElement(value: unknown): value is PresentationElement {
  if (!value || typeof value !== "object") return false;
  const element = value as Record<string, unknown>;
  const bounds = element.bounds as Record<string, unknown> | undefined;
  const style = element.style as Record<string, unknown> | undefined;
  return (
    ["chart", "icon", "shape", "text"].includes(String(element.type)) &&
    typeof element.id === "string" &&
    typeof element.name === "string" &&
    typeof element.locked === "boolean" &&
    !!bounds &&
    ["height", "width", "x", "y"].every(
      (key) => typeof bounds[key] === "number" && Number.isFinite(bounds[key]),
    ) &&
    !!style &&
    typeof style.fill === "string" &&
    typeof style.fontSize === "number" &&
    typeof style.textColor === "string" &&
    (element.type !== "chart" || typeof element.chartVersionId === "string") &&
    (element.type !== "text" || typeof element.text === "string")
  );
}

export function parsePresentationDocument(
  value: unknown,
): PresentationDocument {
  if (!value || typeof value !== "object") {
    throw new Error("Presentation document must be an object.");
  }
  const document = value as Record<string, unknown>;
  if (
    document.version !== 1 ||
    typeof document.id !== "string" ||
    typeof document.projectId !== "string" ||
    typeof document.templateVersionId !== "string" ||
    typeof document.title !== "string" ||
    typeof document.activeSlideId !== "string" ||
    typeof document.revision !== "number" ||
    !Array.isArray(document.slides) ||
    !document.slides.length
  ) {
    throw new Error("Presentation document contract is invalid.");
  }
  for (const candidate of document.slides) {
    if (!candidate || typeof candidate !== "object") {
      throw new Error("Presentation slide contract is invalid.");
    }
    const slide = candidate as Record<string, unknown>;
    if (
      typeof slide.id !== "string" ||
      typeof slide.name !== "string" ||
      typeof slide.templateSlideIndex !== "number" ||
      !Array.isArray(slide.elements) ||
      !slide.elements.every(isElement)
    ) {
      throw new Error("Presentation slide contract is invalid.");
    }
  }
  if (
    !(document.slides as Array<{ id: string }>).some(
      (slide) => slide.id === document.activeSlideId,
    )
  ) {
    throw new Error("Active slide must exist in the document.");
  }
  return structuredClone(value as PresentationDocument);
}

function mapPresentation(row: PresentationRow): ReopenedPresentation {
  return {
    createdAt: row.created_at,
    document: parsePresentationDocument(row.document_json),
    id: row.id,
    projectId: row.project_id,
    templateVersionId: row.template_version_id,
    title: row.title,
    updatedAt: row.updated_at,
    version: row.version,
    versionId: row.version_id,
  };
}

export class PostgresPresentationRepository {
  constructor(private readonly sql: Sql) {}

  async listPublishedTemplates(): Promise<PublishedTemplateCatalogItem[]> {
    const rows = await this.sql<
      Array<{
        category: string;
        id: string;
        name: string;
        preview_id: string | null;
        slide_count: number;
        tags_json: unknown;
        template_version_id: string;
      }>
    >`
      SELECT
        t.id,
        t.name,
        t.category,
        t.tags_json,
        tv.id AS template_version_id,
        tv.slide_count,
        preview.id AS preview_id
      FROM templates t
      JOIN template_versions tv ON tv.id = t.current_version_id
      LEFT JOIN LATERAL (
        SELECT id
        FROM template_preview_assets
        WHERE template_version_id = tv.id
        ORDER BY slide_index
        LIMIT 1
      ) preview ON TRUE
      WHERE t.status = 'published'
      ORDER BY t.name
    `;
    return rows.map((row) => ({
      category: row.category,
      id: row.id,
      name: row.name,
      previewUrl: row.preview_id
        ? `/api/templates/previews/${row.preview_id}`
        : "",
      slideCount: row.slide_count,
      tags: Array.isArray(row.tags_json)
        ? row.tags_json.filter((tag): tag is string => typeof tag === "string")
        : [],
      templateVersionId: row.template_version_id,
    }));
  }

  async createPresentation(
    identity: WorkspaceIdentity,
    projectId: string,
    templateVersionId: string,
    documentValue: unknown,
  ): Promise<string | null> {
    const document = parsePresentationDocument(documentValue);
    if (
      document.projectId !== projectId ||
      document.templateVersionId !== templateVersionId
    ) {
      return null;
    }
    return this.sql.begin(async (transaction) => {
      const chartVersionIds = [
        ...new Set(
          document.slides.flatMap((slide) =>
            slide.elements.flatMap((element) =>
              element.type === "chart" ? [element.chartVersionId] : [],
            ),
          ),
        ),
      ];
      if (chartVersionIds.length) {
        const [valid] = await transaction<{ count: number }[]>`
          SELECT COUNT(*)::int AS count
          FROM chart_versions cv
          JOIN charts c ON c.id = cv.chart_id
          WHERE cv.id = ANY(${chartVersionIds}::uuid[])
            AND c.project_id = ${projectId}::uuid
            AND c.status = 'active'
        `;
        if (!valid || valid.count !== chartVersionIds.length) return null;
      }
      const [presentation] = await transaction<{ id: string }[]>`
        INSERT INTO presentations (
          project_id,
          template_version_id,
          title,
          created_by
        )
        SELECT
          p.id,
          tv.id,
          ${document.title},
          ${identity.userId}::uuid
        FROM projects p
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        JOIN template_versions tv ON tv.id = ${templateVersionId}::uuid
        JOIN templates t
          ON t.id = tv.template_id
          AND t.current_version_id = tv.id
          AND t.status = 'published'
        WHERE p.id = ${projectId}::uuid
          AND p.status = 'active'
        RETURNING id
      `;
      if (!presentation) return null;
      document.id = presentation.id;
      const [version] = await transaction<{ id: string }[]>`
        INSERT INTO presentation_versions (
          presentation_id,
          version,
          document_json,
          created_by
        )
        VALUES (
          ${presentation.id}::uuid,
          1,
          ${transaction.json(document as never)},
          ${identity.userId}::uuid
        )
        RETURNING id
      `;
      if (!version) throw new Error("Presentation version creation failed.");
      await transaction`
        UPDATE presentations
        SET current_version_id = ${version.id}::uuid, updated_at = NOW()
        WHERE id = ${presentation.id}::uuid
      `;
      return presentation.id;
    });
  }

  async autosave(
    identity: WorkspaceIdentity,
    presentationId: string,
    documentValue: unknown,
  ): Promise<string | null> {
    const document = parsePresentationDocument(documentValue);
    return this.sql.begin(async (transaction) => {
      const [presentation] = await transaction<
        Array<{ project_id: string; template_version_id: string }>
      >`
        SELECT p.project_id, p.template_version_id
        FROM presentations p
        JOIN projects project ON project.id = p.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = project.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        WHERE p.id = ${presentationId}::uuid
        FOR UPDATE OF p
      `;
      if (
        !presentation ||
        document.id !== presentationId ||
        document.projectId !== presentation.project_id ||
        document.templateVersionId !== presentation.template_version_id
      ) {
        return null;
      }
      const chartVersionIds = document.slides.flatMap((slide) =>
        slide.elements.flatMap((element) =>
          element.type === "chart" ? [element.chartVersionId] : [],
        ),
      );
      const uniqueIds = [...new Set(chartVersionIds)];
      if (uniqueIds.length) {
        const [valid] = await transaction<{ count: number }[]>`
          SELECT COUNT(*)::int AS count
          FROM chart_versions cv
          JOIN charts c ON c.id = cv.chart_id
          WHERE cv.id = ANY(${uniqueIds}::uuid[])
            AND c.project_id = ${presentation.project_id}::uuid
            AND c.status = 'active'
        `;
        if (!valid || valid.count !== uniqueIds.length) return null;
      }
      const [next] = await transaction<{ version: number }[]>`
        SELECT COALESCE(MAX(version), 0)::int + 1 AS version
        FROM presentation_versions
        WHERE presentation_id = ${presentationId}::uuid
      `;
      if (!next) return null;
      const [version] = await transaction<{ id: string }[]>`
        INSERT INTO presentation_versions (
          presentation_id,
          version,
          document_json,
          created_by
        )
        VALUES (
          ${presentationId}::uuid,
          ${next.version},
          ${transaction.json(document as never)},
          ${identity.userId}::uuid
        )
        RETURNING id
      `;
      if (!version) return null;
      await transaction`
        UPDATE presentations
        SET
          current_version_id = ${version.id}::uuid,
          title = ${document.title},
          updated_at = NOW()
        WHERE id = ${presentationId}::uuid
      `;
      return version.id;
    });
  }

  async reopen(
    identity: WorkspaceIdentity,
    presentationId: string,
  ): Promise<ReopenedPresentation | null> {
    const [row] = await this.sql<PresentationRow[]>`
      SELECT
        p.id,
        p.project_id,
        p.template_version_id,
        p.title,
        p.created_at,
        p.updated_at,
        pv.id AS version_id,
        pv.version,
        pv.document_json
      FROM presentations p
      JOIN presentation_versions pv ON pv.id = p.current_version_id
      JOIN projects project ON project.id = p.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = project.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE p.id = ${presentationId}::uuid
    `;
    return row ? mapPresentation(row) : null;
  }
}
