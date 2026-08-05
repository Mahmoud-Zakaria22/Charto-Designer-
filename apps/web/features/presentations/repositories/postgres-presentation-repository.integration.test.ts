import { createHash, randomUUID } from "node:crypto";

import type { ChartSpecification } from "@charto/contracts";
import type { PresentationDocument } from "@charto/template-core";
import { afterAll, beforeAll, expect, it } from "vitest";

import { PostgresChartRepository } from "@/features/saved-charts/repositories/postgres-chart-repository";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import { createDatabaseClient } from "@/lib/database/client";

import {
  PostgresPresentationRepository,
  parseTemplateSlideLayouts,
} from "./postgres-presentation-repository";

const sql = createDatabaseClient();
const workspaceRepository = new PostgresWorkspaceRepository(sql);
const chartRepository = new PostgresChartRepository(sql);
const repository = new PostgresPresentationRepository(sql);
const userIds: string[] = [];
const templateIds: string[] = [];

function identity(label: string): WorkspaceIdentity {
  const userId = randomUUID();
  userIds.push(userId);
  return { email: `${label}@example.test`, userId };
}

const TEMPLATE_LAYOUT = {
  slides: [
    {
      index: 0,
      previewAssetId: randomUUID(),
      slots: [
        {
          height: 1,
          id: "slide-slot-1",
          name: "Title 1",
          placeholder: "title",
          sampleText: "Quarterly performance",
          type: "text",
          width: 6,
          x: 1,
          y: 0.4,
        },
        {
          height: 4,
          id: "slide-slot-2",
          name: "Content Placeholder 2",
          placeholder: "chart",
          sampleText: "",
          type: "chart",
          width: 8,
          x: 1,
          y: 2,
        },
      ],
    },
    { index: 1, previewAssetId: randomUUID(), slots: [] },
  ],
};

async function createTemplate(
  owner: WorkspaceIdentity,
  status: "draft" | "published" = "published",
) {
  const source = Buffer.from("phase-16-template");
  const hash = createHash("sha256").update(source).digest("hex");
  const [template] = await sql<{ id: string }[]>`
    INSERT INTO templates (name, status, category, tags_json, created_by)
    VALUES (
      'Executive Review',
      ${status},
      'Executive',
      ${sql.json(["leadership", "quarterly"])},
      ${owner.userId}::uuid
    )
    RETURNING id
  `;
  templateIds.push(template!.id);
  const [asset] = await sql<{ id: string }[]>`
    INSERT INTO template_source_assets (
      template_id, original_filename, size_bytes, sha256, content, created_by
    )
    VALUES (
      ${template!.id}::uuid, 'review.pptx', ${source.byteLength}, ${hash},
      ${source}, ${owner.userId}::uuid
    )
    RETURNING id
  `;
  const [version] = await sql<{ id: string }[]>`
    INSERT INTO template_versions (
      template_id, source_asset_id, version, slide_count,
      slide_width_emu, slide_height_emu, theme_json, layout_json, created_by
    )
    VALUES (
      ${template!.id}::uuid, ${asset!.id}::uuid, 1, 2,
      12192000, 6858000, ${sql.json({ colors: ["#014B63"] })},
      ${sql.json(TEMPLATE_LAYOUT)},
      ${owner.userId}::uuid
    )
    RETURNING id
  `;
  await sql`
    UPDATE templates SET current_version_id = ${version!.id}::uuid
    WHERE id = ${template!.id}::uuid
  `;
  return version!.id;
}

async function createChart(
  owner: WorkspaceIdentity,
  projectId: string,
): Promise<string> {
  const source = Buffer.from("period,revenue\nQ1,10\nQ2,15\n");
  const hash = createHash("sha256").update(source).digest("hex");
  const [upload] = await sql<{ id: string }[]>`
    INSERT INTO data_uploads (
      project_id, original_filename, extension, declared_mime_type,
      detected_mime_type, size_bytes, sha256, status, content, stored_at, inspected_at
    )
    VALUES (
      ${projectId}::uuid, 'presentation.csv', '.csv', 'text/csv', 'text/csv',
      ${source.byteLength}, ${hash}, 'inspected', ${source}, NOW(), NOW()
    )
    RETURNING id
  `;
  const [dataset] = await sql<{ id: string }[]>`
    INSERT INTO datasets (
      project_id, upload_id, source_sheet, source_range, header_row,
      mapping_json, created_by
    )
    VALUES (
      ${projectId}::uuid, ${upload!.id}::uuid, 'CSV', 'A1:B3', 1,
      ${sql.json({ period: "period", revenue: "revenue" })},
      ${owner.userId}::uuid
    )
    RETURNING id
  `;
  const [run] = await sql<{ id: string }[]>`
    INSERT INTO cleaning_runs (
      dataset_id, rules_version, input_sha256, findings_json, decisions_json,
      status, created_by, completed_at
    )
    VALUES (
      ${dataset!.id}::uuid, '1', ${hash}, ${sql.json([])}, ${sql.json([])},
      'completed', ${owner.userId}::uuid, NOW()
    )
    RETURNING id
  `;
  const [version] = await sql<{ id: string }[]>`
    INSERT INTO dataset_versions (
      dataset_id, cleaning_run_id, version, schema_json, row_count,
      parquet_content, parquet_sha256, created_by
    )
    VALUES (
      ${dataset!.id}::uuid, ${run!.id}::uuid, 1,
      ${sql.json({ fields: [{ name: "period" }, { name: "revenue" }] })},
      2, ${Buffer.from("parquet")}, ${hash}, ${owner.userId}::uuid
    )
    RETURNING id
  `;
  const specification: ChartSpecification = {
    chartType: "bar",
    content: { insight: "", subtitle: "", title: "Revenue" },
    datasetVersionId: version!.id,
    encoding: {
      series: null,
      x: { field: "period", type: "category" },
      y: [{ field: "revenue", type: "number" }],
    },
    style: {
      palette: ["#014B63"],
      preset: "executive",
      showGrid: true,
      showLabels: true,
      showLegend: false,
    },
    version: 1,
  };
  const chartId = await chartRepository.createChart(owner, projectId, {
    datasetVersionId: version!.id,
    editorState: {},
    name: "Revenue",
    specification,
  });
  const charts = await chartRepository.listCharts(owner, projectId);
  return charts.find((chart) => chart.id === chartId)!.currentVersion.id;
}

function document(
  projectId: string,
  templateVersionId: string,
  chartVersionId: string,
): PresentationDocument {
  return {
    activeSlideId: "slide-1",
    id: "pending",
    projectId,
    revision: 1,
    slides: [
      {
        elements: [
          {
            bounds: { height: 3, width: 5, x: 1, y: 1 },
            chartVersionId,
            id: "chart-1",
            locked: false,
            name: "Revenue",
            slotId: null,
            style: {
              fill: "#FFFFFF",
              fontSize: 16,
              fontWeight: 600,
              textAlign: "left",
              textColor: "#014B63",
            },
            type: "chart",
          },
        ],
        id: "slide-1",
        name: "Overview",
        slots: [],
        templateSlideIndex: 0,
      },
    ],
    templateVersionId,
    title: "Executive Review",
    updatedAt: "2026-07-26T10:00:00.000Z",
    version: 1,
  };
}

beforeAll(async () => {
  const [migration] = await sql<{ version_num: string }[]>`
    SELECT version_num FROM alembic_version
  `;
  expect(migration?.version_num).toBe("20260726_0010");
  await sql`
    DELETE FROM presentations
    WHERE created_by IN (
      SELECT id FROM app_users WHERE email LIKE '%presentation-%@example.test'
    )
  `;
  await sql`
    DELETE FROM templates
    WHERE created_by IN (
      SELECT id FROM app_users WHERE email LIKE '%presentation-%@example.test'
    )
  `;
  await sql`
    DELETE FROM projects
    WHERE workspace_id IN (
      SELECT workspace_id
      FROM workspace_memberships
      WHERE user_id IN (
        SELECT id FROM app_users WHERE email LIKE '%presentation-%@example.test'
      )
    )
  `;
  await sql`
    DELETE FROM app_users WHERE email LIKE '%presentation-%@example.test'
  `;
});

afterAll(async () => {
  if (userIds.length) {
    await sql`
      DELETE FROM presentations
      WHERE project_id IN (
        SELECT p.id
        FROM projects p
        JOIN workspace_memberships m ON m.workspace_id = p.workspace_id
        WHERE m.user_id = ANY(${userIds}::uuid[])
      )
    `;
  }
  if (templateIds.length) {
    await sql`DELETE FROM templates WHERE id = ANY(${templateIds}::uuid[])`;
  }
  if (userIds.length) {
    await sql`
      DELETE FROM projects
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_memberships
        WHERE user_id = ANY(${userIds}::uuid[])
      )
    `;
    await sql`DELETE FROM app_users WHERE id = ANY(${userIds}::uuid[])`;
  }
  await sql.end();
});

it("catalogs published templates and reopens the exact autosaved document", async () => {
  const owner = identity("presentation-owner");
  const projectId = await workspaceRepository.createProject(owner, {
    description: "Presentation persistence",
    folderId: null,
    name: "Revenue Story",
  });
  const templateVersionId = await createTemplate(owner);
  const chartVersionId = await createChart(owner, projectId);
  const catalog = await repository.listPublishedTemplates();
  expect(
    catalog.some((item) => item.templateVersionId === templateVersionId),
  ).toBe(true);

  const initial = document(projectId, templateVersionId, chartVersionId);
  const presentationId = await repository.createPresentation(
    owner,
    projectId,
    templateVersionId,
    initial,
  );
  expect(presentationId).not.toBeNull();

  const persisted = structuredClone(initial);
  persisted.id = presentationId!;
  persisted.revision = 2;
  persisted.slides[0]!.elements[0]!.bounds.x = 2.125;
  persisted.slides[0]!.elements.push({
    ...persisted.slides[0]!.elements[0]!,
    id: "chart-copy",
    name: "Revenue copy",
  });
  const versionId = await repository.autosave(
    owner,
    presentationId!,
    persisted,
  );
  const reopened = await repository.reopen(owner, presentationId!);
  expect(reopened?.versionId).toBe(versionId);
  expect(reopened?.version).toBe(2);
  expect(reopened?.document).toEqual(persisted);

  await expect(
    sql`
      UPDATE presentation_versions
      SET document_json = ${sql.json({ replaced: true })}
      WHERE id = ${versionId}::uuid
    `,
  ).rejects.toThrow(/immutable/);
});

it("rejects unauthorized reopen and foreign chart bindings", async () => {
  const owner = identity("private-presentation-owner");
  const outsider = identity("private-presentation-outsider");
  const projectId = await workspaceRepository.createProject(owner, {
    description: "",
    folderId: null,
    name: "Private presentation",
  });
  await workspaceRepository.ensurePersonalWorkspace(outsider);
  const templateVersionId = await createTemplate(owner);
  const chartVersionId = await createChart(owner, projectId);
  const initial = document(projectId, templateVersionId, chartVersionId);
  const presentationId = await repository.createPresentation(
    owner,
    projectId,
    templateVersionId,
    initial,
  );
  initial.id = presentationId!;
  const chartElement = initial.slides[0]!.elements[0]!;
  if (chartElement.type !== "chart") throw new Error("Expected chart fixture.");
  chartElement.chartVersionId = randomUUID();
  await expect(
    repository.reopen(outsider, presentationId!),
  ).resolves.toBeNull();
  await expect(
    repository.autosave(owner, presentationId!, initial),
  ).resolves.toBeNull();
});

it("reads real slot geometry only for a published template's current version", async () => {
  const owner = identity("presentation-slots-owner");
  await workspaceRepository.ensurePersonalWorkspace(owner);
  const publishedVersionId = await createTemplate(owner, "published");
  const draftVersionId = await createTemplate(owner, "draft");

  const layout = await repository.getTemplateVersionLayout(publishedVersionId);
  expect(layout).toEqual([
    {
      index: 0,
      previewAssetId: TEMPLATE_LAYOUT.slides[0]!.previewAssetId,
      slots: [
        {
          bounds: { height: 1, width: 6, x: 1, y: 0.4 },
          id: "slide-slot-1",
          name: "Title 1",
          placeholder: "title",
          sampleText: "Quarterly performance",
          type: "text",
        },
        {
          bounds: { height: 4, width: 8, x: 1, y: 2 },
          id: "slide-slot-2",
          name: "Content Placeholder 2",
          placeholder: "chart",
          sampleText: "",
          type: "chart",
        },
      ],
    },
    {
      index: 1,
      previewAssetId: TEMPLATE_LAYOUT.slides[1]!.previewAssetId,
      slots: [],
    },
  ]);

  await expect(
    repository.getTemplateVersionLayout(draftVersionId),
  ).resolves.toBeNull();
  await expect(
    repository.getTemplateVersionLayout(randomUUID()),
  ).resolves.toBeNull();
});

it("drops malformed slot entries instead of failing the whole layout", () => {
  expect(
    parseTemplateSlideLayouts({
      slides: [
        {
          index: 0,
          previewAssetId: "preview-1",
          slots: [
            {
              id: "ok",
              name: "Ok",
              placeholder: null,
              sampleText: "",
              type: "text",
              x: 1,
              y: 1,
              width: 2,
              height: 1,
            },
            {
              id: "bad-type",
              name: "Bad",
              placeholder: null,
              sampleText: "",
              type: "video",
              x: 0,
              y: 0,
              width: 1,
              height: 1,
            },
            "not-an-object",
            { id: "missing-fields" },
          ],
        },
        { index: 1, previewAssetId: "preview-2" },
        "not-a-slide",
      ],
    }),
  ).toEqual([
    {
      index: 0,
      previewAssetId: "preview-1",
      slots: [
        {
          bounds: { height: 1, width: 2, x: 1, y: 1 },
          id: "ok",
          name: "Ok",
          placeholder: null,
          sampleText: "",
          type: "text",
        },
      ],
    },
  ]);
  expect(parseTemplateSlideLayouts(null)).toEqual([]);
  expect(parseTemplateSlideLayouts({ slides: "not-an-array" })).toEqual([]);
});
