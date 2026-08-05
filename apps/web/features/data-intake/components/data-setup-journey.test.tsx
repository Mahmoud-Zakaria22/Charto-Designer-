import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WORKBOOK_FIXTURE } from "@/features/data-intake/test-fixture";

const { inspectBrowserFile, prepareDatasetVersion } = vi.hoisted(() => ({
  inspectBrowserFile: vi.fn(),
  prepareDatasetVersion: vi.fn(),
}));

vi.mock("@/features/data-intake/services/browser-upload", () => ({
  inspectBrowserFile,
}));
vi.mock("@/features/data-intake/services/dataset-version", () => ({
  prepareDatasetVersion,
}));

import { DataSetupJourney } from "./data-setup-journey";

const project = {
  id: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
  name: "Quarterly Story",
};

describe("Data Setup customer journey", () => {
  beforeEach(() => {
    inspectBrowserFile.mockReset();
    inspectBrowserFile.mockImplementation(
      async (
        _projectId: string,
        _file: File,
        onStage: (stage: string) => void,
      ) => {
        for (const stage of ["hashing", "grant", "uploading", "inspecting"]) {
          onStage(stage);
        }
        return WORKBOOK_FIXTURE;
      },
    );
    prepareDatasetVersion.mockReset();
    prepareDatasetVersion.mockResolvedValue({
      datasetVersionId: "10000000-0000-4000-8000-000000000008",
      findingCount: 2,
      keptSourceValueCount: 2,
      rowCount: 3,
    });
  });

  it("creates a reviewed dataset version and opens real charts", async () => {
    render(<DataSetupJourney project={project} />);

    expect(screen.getByText("Copy and Paste")).toBeVisible();
    expect(screen.getByText("Upload Excel or CSV")).toBeVisible();
    expect(screen.getByText("Download Data Template")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Choose a file" }));
    const file = new File(["workbook"], "quarterly.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    fireEvent.change(screen.getByLabelText("Excel or CSV file"), {
      target: { files: [file] },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Securely inspect data" }),
    );

    await waitFor(() =>
      expect(screen.getByText(/secure inspection complete/i)).toBeVisible(),
    );
    fireEvent.click(screen.getByRole("button", { name: /review excel/i }));

    expect(screen.getByLabelText("Workbook sheet")).toHaveTextContent(
      "Archive · hidden",
    );
    expect(screen.getByLabelText("Table or range")).toHaveTextContent(
      "SalesTable · Excel table",
    );
    fireEvent.change(screen.getByLabelText("Workbook sheet"), {
      target: { value: "Archive" },
    });
    expect(
      screen.getByRole("table", {
        name: "Bounded server preview for A1:B2",
      }),
    ).toBeVisible();
    fireEvent.change(screen.getByLabelText("Workbook sheet"), {
      target: { value: "Sales" },
    });
    expect(
      screen.getByRole("table", {
        name: "Bounded server preview for A1:C4",
      }),
    ).toBeVisible();

    fireEvent.click(
      screen.getByRole("button", {
        name: /continue to column mapping/i,
      }),
    );
    expect(screen.getByLabelText("Category column")).toHaveValue("1");
    expect(screen.getByLabelText("Revenue integer")).toBeChecked();
    expect(
      screen.getByLabelText("Target integer · blanks detected"),
    ).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: /review profile/i }));
    expect(
      screen.getByRole("table", { name: "Detected column profile" }),
    ).toBeVisible();

    fireEvent.click(
      screen.getByRole("button", {
        name: /continue to cleansing review/i,
      }),
    );
    expect(screen.getByText("No transformations applied")).toBeVisible();
    fireEvent.click(screen.getByLabelText(/i reviewed the selected source/i));
    fireEvent.click(
      screen.getByRole("button", { name: "Create chart-ready dataset" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "Your charts are ready to open.",
      }),
    ).toBeVisible();
    expect(prepareDatasetVersion).toHaveBeenCalledWith(
      project.id,
      expect.objectContaining({
        sourceRange: "A1:C4",
        sourceSheet: "Sales",
        uploadId: WORKBOOK_FIXTURE.uploadId,
      }),
    );
    expect(
      screen.getByRole("link", { name: /open recommended charts/i }),
    ).toHaveAttribute(
      "href",
      `/projects/${project.id}/charts?datasetVersion=10000000-0000-4000-8000-000000000008`,
    );
  });

  it("keeps mappings when moving backward and forward", async () => {
    render(<DataSetupJourney project={project} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose a file" }));
    fireEvent.change(screen.getByLabelText("Excel or CSV file"), {
      target: {
        files: [
          new File(["workbook"], "quarterly.xlsx", {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          }),
        ],
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Securely inspect data" }),
    );
    await screen.findByText(/secure inspection complete/i);
    fireEvent.click(screen.getByRole("button", { name: /review excel/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /continue to column mapping/i,
      }),
    );

    fireEvent.click(screen.getByLabelText("Target integer · blanks detected"));
    expect(
      screen.getByLabelText("Target integer · blanks detected"),
    ).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: /review profile/i }));
    fireEvent.click(screen.getByRole("button", { name: /back to mapping/i }));

    expect(screen.getByLabelText("Revenue integer")).toBeChecked();
    expect(
      screen.getByLabelText("Target integer · blanks detected"),
    ).not.toBeChecked();
  });

  it("sends pasted text unchanged and exposes every template", async () => {
    const { unmount } = render(<DataSetupJourney project={project} />);
    fireEvent.click(screen.getByRole("button", { name: "Paste a table" }));
    const pasted = "Region\tRevenue\nNorth\t120";
    fireEvent.change(screen.getByLabelText("Pasted table"), {
      target: { value: pasted },
    });
    const spreadsheet = screen.getByRole("table", {
      name: "Pasted data spreadsheet preview",
    });
    expect(within(spreadsheet).getByText("Region")).toBeVisible();
    expect(within(spreadsheet).getByText("Revenue")).toBeVisible();
    expect(within(spreadsheet).getByText("North")).toBeVisible();
    expect(screen.getByText("2 rows × 2 columns")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Securely inspect data" }),
    );
    await screen.findByText(/secure inspection complete/i);

    const uploadedFile = inspectBrowserFile.mock.calls[0]?.[1] as File;
    const uploadedText = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(uploadedFile);
    });
    expect(uploadedFile.name).toBe("pasted-data.csv");
    expect(uploadedText).toBe(pasted);

    unmount();
    render(<DataSetupJourney project={project} />);
    fireEvent.click(screen.getByRole("button", { name: "Browse templates" }));
    expect(screen.getAllByRole("link", { name: "Download CSV" })).toHaveLength(
      10,
    );
  });

  it("shows a safe upload failure without losing the selected source", async () => {
    inspectBrowserFile.mockRejectedValueOnce(
      new Error("Macro-enabled workbooks are not supported."),
    );
    render(<DataSetupJourney project={project} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose a file" }));
    const file = new File(["unsafe"], "unsafe.xlsm", {
      type: "application/vnd.ms-excel",
    });
    fireEvent.change(screen.getByLabelText("Excel or CSV file"), {
      target: { files: [file] },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Securely inspect data" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Macro-enabled workbooks are not supported.",
    );
    expect(screen.getByText("unsafe.xlsm")).toBeVisible();
  });
});
