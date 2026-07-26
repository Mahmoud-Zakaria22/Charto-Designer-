import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceState, WorkspaceStateRecord } from "./types";
import { WorkspaceAutosave } from "./workspace-autosave";

const state: WorkspaceState = {
  insights: [],
  location: {
    route: "/projects/11111111-1111-1111-1111-111111111111/data",
    selectedElementId: "revenue",
    selectedPanel: "mapping",
    zoom: 1.25,
  },
  resources: {
    brandPackVersionId: null,
    chartVersionIds: [],
    cleaningRunIds: [],
    dashboardIds: [],
    datasetVersionIds: [],
    exportJobIds: [],
    presentationVersionIds: [],
    uploadIds: [],
  },
  schemaVersion: 1,
};

function record(revision: number): WorkspaceStateRecord {
  return {
    projectId: "11111111-1111-1111-1111-111111111111",
    revision,
    savedAt: "2026-07-26T00:00:00Z",
    savedBy: "22222222-2222-2222-2222-222222222222",
    state,
  };
}

describe("WorkspaceAutosave", () => {
  it("debounces autosave and creates an explicit checkpoint", async () => {
    const save = vi
      .fn()
      .mockResolvedValueOnce(record(1))
      .mockResolvedValueOnce(record(2));
    render(
      <WorkspaceAutosave
        autosaveDelayMs={0}
        initialRevision={0}
        projectId={record(0).projectId}
        save={save}
        state={state}
      />,
    );
    expect(await screen.findByText(/revision 1/)).toBeInTheDocument();
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ expectedRevision: 0, mode: "autosave", state }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Save checkpoint" }));
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedRevision: 1, mode: "checkpoint" }),
    );
    expect(
      await screen.findByText(/Checkpoint saved at revision 2/),
    ).toBeInTheDocument();
  });

  it("surfaces failure and retries the same mutation", async () => {
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(record(1));
    render(
      <WorkspaceAutosave
        autosaveDelayMs={0}
        initialRevision={0}
        projectId={record(0).projectId}
        save={save}
        state={state}
      />,
    );
    expect(await screen.findByText(/Autosave failed/)).toBeInTheDocument();
    const originalPayload = save.mock.calls[0]![0];
    fireEvent.click(screen.getByRole("button", { name: "Retry save" }));
    expect(save.mock.calls[1]![0]).toEqual(originalPayload);
    expect(await screen.findByText(/revision 1/)).toBeInTheDocument();
  });
});
