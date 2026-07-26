import { createHash, randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PostgresBrandRepository } from "@/features/brand/repositories/postgres-brand-repository";
import {
  DEFAULT_BRAND_PALETTE,
  DEFAULT_BRAND_TYPOGRAPHY,
  DEFAULT_CHART_DEFAULTS,
  type BrandPackInput,
} from "@/features/brand/types";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import { createDatabaseClient } from "@/lib/database/client";

const sql = createDatabaseClient();
const brandRepository = new PostgresBrandRepository(sql);
const workspaceRepository = new PostgresWorkspaceRepository(sql);
const createdUserIds: string[] = [];

function identity(label: string): WorkspaceIdentity {
  const userId = randomUUID();
  createdUserIds.push(userId);
  return { email: `${label}@example.test`, userId };
}

function brandInput(overrides: Partial<BrandPackInput> = {}): BrandPackInput {
  return {
    chartDefaults: { ...DEFAULT_CHART_DEFAULTS },
    logo: null,
    logoPlacement: "top-left",
    name: "Northwind Brand",
    palette: [...DEFAULT_BRAND_PALETTE],
    typography: { ...DEFAULT_BRAND_TYPOGRAPHY },
    ...overrides,
  };
}

function svgLogo(label: string) {
  const bytes = new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg"><title>${label}</title><path d="M0 0h10v10H0z"/></svg>`,
  );
  return {
    bytes,
    mimeType: "image/svg+xml" as const,
    originalFilename: `${label}.svg`,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

beforeAll(async () => {
  const [migration] = await sql<{ version_num: string }[]>`
    SELECT version_num FROM alembic_version
  `;
  expect(migration?.version_num).toBe("20260726_0007");
});

afterAll(async () => {
  if (createdUserIds.length) {
    await sql`DELETE FROM app_users WHERE id = ANY(${createdUserIds}::uuid[])`;
  }
  await sql.end();
});

describe("PostgresBrandRepository", () => {
  it("enforces membership for Brand Packs and original logo bytes", async () => {
    const owner = identity("brand-owner");
    const outsider = identity("brand-outsider");
    const projectId = await workspaceRepository.createProject(owner, {
      description: "Private identity",
      folderId: null,
      name: "Owner project",
    });
    await workspaceRepository.ensurePersonalWorkspace(outsider);

    const saved = await brandRepository.saveVersion(
      owner,
      projectId,
      brandInput({ logo: svgLogo("owner-logo") }),
    );
    expect(saved?.logo).not.toBeNull();

    await expect(
      brandRepository.getEditorData(outsider, projectId),
    ).resolves.toBeNull();
    await expect(
      brandRepository.saveVersion(
        outsider,
        projectId,
        brandInput({ name: "Unauthorized" }),
      ),
    ).resolves.toBeNull();
    await expect(
      brandRepository.getLogo(outsider, projectId, saved!.logo!.id),
    ).resolves.toBeNull();

    const ownerLogo = await brandRepository.getLogo(
      owner,
      projectId,
      saved!.logo!.id,
    );
    expect(Array.from(ownerLogo!.bytes)).toEqual(
      Array.from(svgLogo("owner-logo").bytes),
    );
    expect(ownerLogo?.sha256).toBe(saved?.logo?.sha256);
  });

  it("persists reusable versions and preserves the original logo", async () => {
    const owner = identity("brand-persistent");
    const projectId = await workspaceRepository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Persistent brand",
    });
    const originalLogo = svgLogo("persistent-logo");
    const first = await brandRepository.saveVersion(
      owner,
      projectId,
      brandInput({ logo: originalLogo }),
    );
    const customPalette = ["#111111", ...DEFAULT_BRAND_PALETTE.slice(1)];
    const second = await brandRepository.saveVersion(
      owner,
      projectId,
      brandInput({
        chartDefaults: { ...DEFAULT_CHART_DEFAULTS, showLegend: true },
        name: "Persistent Brand Revised",
        palette: customPalette,
      }),
    );

    const reopenedRepository = new PostgresBrandRepository(sql);
    const reopened = await reopenedRepository.getEditorData(owner, projectId);

    expect(first?.version).toBe(1);
    expect(second?.version).toBe(2);
    expect(second?.logo?.id).toBe(first?.logo?.id);
    expect(reopened?.current).toEqual(
      expect.objectContaining({
        name: "Persistent Brand Revised",
        palette: customPalette,
        version: 2,
      }),
    );
    expect(reopened?.current?.chartDefaults.showLegend).toBe(true);
    expect(reopened?.versions.map((version) => version.version)).toEqual([
      2, 1,
    ]);

    const reopenedLogo = await reopenedRepository.getLogo(
      owner,
      projectId,
      reopened!.current!.logo!.id,
    );
    expect(Array.from(reopenedLogo!.bytes)).toEqual(
      Array.from(originalLogo.bytes),
    );
  });

  it("keeps Brand Pack settings project-specific", async () => {
    const owner = identity("brand-project-specific");
    const firstProject = await workspaceRepository.createProject(owner, {
      description: "",
      folderId: null,
      name: "First project",
    });
    const secondProject = await workspaceRepository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Second project",
    });

    await brandRepository.saveVersion(
      owner,
      firstProject,
      brandInput({ palette: ["#123456", ...DEFAULT_BRAND_PALETTE.slice(1)] }),
    );
    await brandRepository.saveVersion(
      owner,
      secondProject,
      brandInput({ palette: ["#654321", ...DEFAULT_BRAND_PALETTE.slice(1)] }),
    );

    const first = await brandRepository.getEditorData(owner, firstProject);
    const second = await brandRepository.getEditorData(owner, secondProject);
    expect(first?.current?.palette[0]).toBe("#123456");
    expect(second?.current?.palette[0]).toBe("#654321");
  });
});
