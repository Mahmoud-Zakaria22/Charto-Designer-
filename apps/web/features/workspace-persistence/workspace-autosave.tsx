"use client";

import { useEffect, useState } from "react";

import type {
  SaveWorkspaceStatePayload,
  WorkspaceState,
  WorkspaceStateRecord,
} from "./types";
import styles from "./workspace-autosave.module.css";

type SaveFunction = (
  payload: SaveWorkspaceStatePayload,
) => Promise<WorkspaceStateRecord>;

interface WorkspaceAutosaveProps {
  autosaveDelayMs?: number;
  initialRevision: number;
  projectId: string;
  save?: SaveFunction;
  state: WorkspaceState;
}

async function saveThroughProjectApi(
  projectId: string,
  payload: SaveWorkspaceStatePayload,
): Promise<WorkspaceStateRecord> {
  const response = await fetch(`/api/projects/${projectId}/workspace-state`, {
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" },
    method: "PUT",
  });
  if (!response.ok) throw new Error("Workspace autosave failed.");
  return (await response.json()) as WorkspaceStateRecord;
}

function mutationId(): string {
  return globalThis.crypto.randomUUID();
}

export function WorkspaceAutosave({
  autosaveDelayMs = 600,
  initialRevision,
  projectId,
  save,
  state,
}: WorkspaceAutosaveProps) {
  const [revision, setRevision] = useState(initialRevision);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">(
    "idle",
  );
  const [message, setMessage] = useState("Autosave ready.");
  const [pending, setPending] = useState<SaveWorkspaceStatePayload | null>(
    null,
  );
  const persist =
    save ?? ((payload) => saveThroughProjectApi(projectId, payload));

  async function send(payload: SaveWorkspaceStatePayload) {
    setPending(payload);
    setStatus("saving");
    setMessage(
      payload.mode === "checkpoint" ? "Saving checkpoint…" : "Autosaving…",
    );
    try {
      const record = await persist(payload);
      setPending(null);
      setRevision(record.revision);
      setStatus("saved");
      setMessage(
        payload.mode === "checkpoint"
          ? `Checkpoint saved at revision ${record.revision}.`
          : `All changes saved at revision ${record.revision}.`,
      );
    } catch {
      setStatus("failed");
      setMessage("Autosave failed. Your local changes are still available.");
    }
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void send({
        clientMutationId: mutationId(),
        expectedRevision: revision,
        mode: "autosave",
        state,
      });
    }, autosaveDelayMs);
    return () => window.clearTimeout(timeout);
    // state is intentionally the autosave trigger; revision is captured per save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosaveDelayMs, state]);

  return (
    <aside aria-label="Workspace persistence" className={styles.status}>
      <span aria-live="polite" data-status={status}>
        {message}
      </span>
      <button
        disabled={status === "saving"}
        onClick={() =>
          void send({
            checkpointLabel: "Manual checkpoint",
            clientMutationId: mutationId(),
            expectedRevision: revision,
            mode: "checkpoint",
            state,
          })
        }
        type="button"
      >
        Save checkpoint
      </button>
      {status === "failed" && pending ? (
        <button onClick={() => void send(pending)} type="button">
          Retry save
        </button>
      ) : null}
    </aside>
  );
}
