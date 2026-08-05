import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  brandGet: vi.fn(),
  brandSave: vi.fn(),
  chartCreate: vi.fn(),
  chartList: vi.fn(),
  chartSave: vi.fn(),
  createDashboard: vi.fn(),
  createProject: vi.fn(),
  findDashboard: vi.fn(),
  getDashboard: vi.fn(),
  getOverview: vi.fn(),
  requestDataApi: vi.fn(),
  resolveDataset: vi.fn(),
  saveDashboard: vi.fn(),
  storeSignedOriginal: vi.fn(),
}));

vi.mock("@/lib/database/client", () => ({
  getDatabaseClient: vi.fn(() => ({})),
}));
vi.mock("@/lib/data-api/client", () => ({
  requestDataApi: mocks.requestDataApi,
  storeSignedOriginal: mocks.storeSignedOriginal,
}));
vi.mock(
  "@/features/workspace/repositories/postgres-workspace-repository",
  () => ({
    PostgresWorkspaceRepository: class {
      createProject = mocks.createProject;
      getOverview = mocks.getOverview;
    },
  }),
);
vi.mock(
  "@/features/recommended-charts/repositories/postgres-chart-workflow-repository",
  () => ({
    PostgresChartWorkflowRepository: class {
      resolveDatasetVersionId = mocks.resolveDataset;
    },
  }),
);
vi.mock("@/features/brand/repositories/postgres-brand-repository", () => ({
  PostgresBrandRepository: class {
    getEditorData = mocks.brandGet;
    saveVersion = mocks.brandSave;
  },
}));
vi.mock(
  "@/features/saved-charts/repositories/postgres-chart-repository",
  () => ({
    PostgresChartRepository: class {
      createChart = mocks.chartCreate;
      createDashboard = mocks.createDashboard;
      findDashboardByTitle = mocks.findDashboard;
      getDashboard = mocks.getDashboard;
      listCharts = mocks.chartList;
      saveDashboardItems = mocks.saveDashboard;
      saveVersion = mocks.chartSave;
    },
  }),
);

import { createDemoCharts } from "./fixture";
import { provisionDemoProject } from "./service";

const IDENTITY = {
  email: "demo-owner@example.test",
  userId: "00000000-0000-4000-8000-000000000001",
};
const PROJECT_ID = "10000000-0000-4000-8000-000000000001";
const DATASET_ID = "20000000-0000-4000-8000-000000000001";
const RUN_ID = "30000000-0000-4000-8000-000000000001";
const VERSION_ID = "40000000-0000-4000-8000-000000000001";
const DASHBOARD_ID = "50000000-0000-4000-8000-000000000001";

function uuid(index: number): string {
  return `60000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

function savedCharts(datasetVersionId = VERSION_ID, versionOffset = 20) {
  return createDemoCharts(datasetVersionId).map((definition, index) => ({
    currentVersion: {
      datasetVersionId,
      editorState: definition.editorState,
      id: uuid(index + versionOffset),
      specification: definition.specification,
    },
    id: uuid(index + 1),
    name: definition.name,
  }));
}

function numericVersion(datasetVersionId = VERSION_ID) {
  return {
    datasetVersionId,
    preview: [],
    rowCount: 24,
    schema: [
      {
        inferredType: "text",
        name: "Month",
        nullable: false,
        sourceName: "Month",
      },
      {
        inferredType: "text",
        name: "Region",
        nullable: false,
        sourceName: "Region",
      },
      ...[
        "Revenue",
        "Profit",
        "Margin",
        "CustomerSatisfaction",
        "MarketShare",
        "MarketingSpend",
        "Conversions",
        "GrowthRate",
        "RiskScore",
        "NPS",
      ].map((name) => ({
        inferredType: "number",
        name,
        nullable: false,
        sourceName: name,
      })),
    ],
    version: 1,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getOverview.mockResolvedValue({ projects: [] });
  mocks.createProject.mockResolvedValue(PROJECT_ID);
  mocks.resolveDataset.mockResolvedValue(null);
  mocks.brandGet.mockResolvedValue({ current: null, project: {} });
  mocks.brandSave.mockResolvedValue({ id: uuid(90) });
  mocks.chartCreate.mockResolvedValue(uuid(91));
  mocks.chartSave.mockResolvedValue(uuid(98));
  mocks.chartList
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce(savedCharts());
  mocks.findDashboard.mockResolvedValue(null);
  mocks.createDashboard.mockResolvedValue(DASHBOARD_ID);
  mocks.getDashboard
    .mockResolvedValueOnce({ id: DASHBOARD_ID, items: [] })
    .mockResolvedValueOnce({
      id: DASHBOARD_ID,
      items: savedCharts().map((chart) => ({
        chartVersionId: chart.currentVersion.id,
      })),
    });
  mocks.saveDashboard.mockResolvedValue(true);
  mocks.storeSignedOriginal.mockResolvedValue({});
  mocks.requestDataApi.mockImplementation((path: string) => {
    if (path.endsWith("/uploads")) {
      return {
        expiresAt: "2026-07-30T12:00:00+00:00",
        requiredMethod: "PUT",
        uploadId: uuid(92),
        uploadUrl: `/v1/uploads/${uuid(92)}/content?token=${"x".repeat(32)}`,
      };
    }
    if (path.endsWith("/inspect")) return {};
    if (path.endsWith("/datasets")) return { datasetId: DATASET_ID };
    if (path.endsWith("/cleaning-runs")) {
      return {
        cleaningRunId: RUN_ID,
        findings: [
          {
            actionable: true,
            destructive: false,
            id: uuid(97),
            suggestedAction: "convert_number",
          },
        ],
      };
    }
    if (path.endsWith("/approve")) {
      return { datasetVersionId: VERSION_ID };
    }
    throw new Error(`Unexpected data API path: ${path}`);
  });
});

describe("provisionDemoProject", () => {
  it("creates the complete demo through existing authorized services", async () => {
    await expect(provisionDemoProject(IDENTITY)).resolves.toEqual({
      chartCount: 8,
      dashboardId: DASHBOARD_ID,
      datasetVersionId: VERSION_ID,
      projectId: PROJECT_ID,
    });

    expect(mocks.createProject).toHaveBeenCalledOnce();
    expect(mocks.storeSignedOriginal).toHaveBeenCalledOnce();
    expect(mocks.chartCreate).toHaveBeenCalledTimes(8);
    expect(mocks.requestDataApi).toHaveBeenCalledWith(
      `/v1/cleaning-runs/${RUN_ID}/approve`,
      IDENTITY,
      expect.objectContaining({
        body: expect.stringContaining(`"approvedFindingIds":["${uuid(97)}"]`),
      }),
    );
    expect(mocks.brandSave).toHaveBeenCalledWith(
      IDENTITY,
      PROJECT_ID,
      expect.objectContaining({ name: "Northstar Executive Brand" }),
    );
    expect(mocks.saveDashboard).toHaveBeenCalledWith(
      IDENTITY,
      DASHBOARD_ID,
      "two",
      expect.arrayContaining([
        expect.objectContaining({ height: 2, position: 0, width: 2 }),
        expect.objectContaining({ position: 7 }),
      ]),
    );
  });

  it("reopens a complete demo without duplicating durable records", async () => {
    const charts = savedCharts();
    mocks.getOverview.mockResolvedValue({
      projects: [
        {
          description:
            "Client demo · A presentation-ready growth story with prepared data, Brand Pack, saved charts, and an executive dashboard.",
          id: PROJECT_ID,
          name: "Charto Executive Showcase",
        },
      ],
    });
    mocks.resolveDataset.mockResolvedValue(VERSION_ID);
    mocks.brandGet.mockResolvedValue({
      current: { id: uuid(95) },
      project: {},
    });
    mocks.chartList.mockReset();
    mocks.chartList.mockResolvedValueOnce(charts).mockResolvedValueOnce(charts);
    mocks.findDashboard.mockResolvedValue({
      id: DASHBOARD_ID,
      items: charts.map((chart, index) => ({
        chartVersionId: chart.currentVersion.id,
        position: index,
      })),
    });
    mocks.requestDataApi.mockImplementation((path: string) => {
      if (path === `/v1/dataset-versions/${VERSION_ID}`) {
        return numericVersion();
      }
      throw new Error(`Unexpected data API path: ${path}`);
    });

    await expect(provisionDemoProject(IDENTITY)).resolves.toMatchObject({
      chartCount: 8,
      projectId: PROJECT_ID,
    });
    expect(mocks.createProject).not.toHaveBeenCalled();
    expect(mocks.requestDataApi).toHaveBeenCalledOnce();
    expect(mocks.brandSave).not.toHaveBeenCalled();
    expect(mocks.chartCreate).not.toHaveBeenCalled();
    expect(mocks.createDashboard).not.toHaveBeenCalled();
    expect(mocks.saveDashboard).not.toHaveBeenCalled();
  });

  it("repairs a text-only demo with a new numeric version and current chart versions", async () => {
    const oldVersionId = "70000000-0000-4000-8000-000000000001";
    const oldCharts = savedCharts(oldVersionId, 40);
    const repairedCharts = savedCharts(VERSION_ID, 60);
    mocks.getOverview.mockResolvedValue({
      projects: [
        {
          description:
            "Client demo · A presentation-ready growth story with prepared data, Brand Pack, saved charts, and an executive dashboard.",
          id: PROJECT_ID,
          name: "Charto Executive Showcase",
        },
      ],
    });
    mocks.resolveDataset.mockResolvedValue(oldVersionId);
    mocks.brandGet.mockResolvedValue({
      current: { id: uuid(95) },
      project: {},
    });
    mocks.chartList.mockReset();
    mocks.chartList
      .mockResolvedValueOnce(oldCharts)
      .mockResolvedValueOnce(repairedCharts);
    mocks.findDashboard.mockResolvedValue({
      id: DASHBOARD_ID,
      items: oldCharts.map((chart, index) => ({
        chartVersionId: chart.currentVersion.id,
        position: index,
      })),
    });
    mocks.requestDataApi.mockImplementation((path: string) => {
      if (path === `/v1/dataset-versions/${oldVersionId}`) {
        return {
          ...numericVersion(oldVersionId),
          schema: numericVersion(oldVersionId).schema.map((field) => ({
            ...field,
            inferredType: "text",
          })),
        };
      }
      if (path.endsWith("/uploads")) {
        return {
          expiresAt: "2026-07-30T12:00:00+00:00",
          requiredMethod: "PUT",
          uploadId: uuid(92),
          uploadUrl: `/v1/uploads/${uuid(92)}/content?token=${"x".repeat(32)}`,
        };
      }
      if (path.endsWith("/inspect")) return {};
      if (path.endsWith("/datasets")) return { datasetId: DATASET_ID };
      if (path.endsWith("/cleaning-runs")) {
        return {
          cleaningRunId: RUN_ID,
          findings: [
            {
              actionable: true,
              destructive: false,
              id: uuid(97),
              suggestedAction: "convert_number",
            },
          ],
        };
      }
      if (path.endsWith("/approve")) {
        return { datasetVersionId: VERSION_ID };
      }
      throw new Error(`Unexpected data API path: ${path}`);
    });

    await expect(provisionDemoProject(IDENTITY)).resolves.toMatchObject({
      chartCount: 8,
      datasetVersionId: VERSION_ID,
    });
    expect(mocks.chartCreate).not.toHaveBeenCalled();
    expect(mocks.chartSave).toHaveBeenCalledTimes(8);
    expect(mocks.chartSave).toHaveBeenCalledWith(
      IDENTITY,
      oldCharts[0]?.id,
      expect.objectContaining({ datasetVersionId: VERSION_ID }),
    );
    expect(mocks.saveDashboard).toHaveBeenCalledWith(
      IDENTITY,
      DASHBOARD_ID,
      "two",
      expect.arrayContaining([
        expect.objectContaining({
          chartVersionId: repairedCharts[0]?.currentVersion.id,
          position: 0,
        }),
      ]),
    );
  });
});
