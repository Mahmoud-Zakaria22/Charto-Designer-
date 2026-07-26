from __future__ import annotations

import json
import uuid
from typing import Any

from sqlalchemy import text
from sqlalchemy.engine import RowMapping
from sqlalchemy.orm import Session

from app.data_pipeline.authorization import DataActor
from app.workspace_persistence.contracts import (
    SaveWorkspaceStateRequest,
    WorkspaceActivity,
    WorkspaceState,
    WorkspaceStateRecord,
)
from app.workspace_persistence.errors import WorkspacePersistenceError


class WorkspacePersistenceRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def save(
        self,
        actor: DataActor,
        project_id: uuid.UUID,
        request: SaveWorkspaceStateRequest,
    ) -> WorkspaceStateRecord:
        self._require_access(actor, project_id, write=True)
        row = (
            self.session.execute(
                text(
                    """
                    SELECT project_id, revision, state_json, last_mutation_id,
                           updated_at, updated_by
                    FROM project_workspace_states
                    WHERE project_id = :project_id
                    FOR UPDATE
                    """
                ),
                {"project_id": project_id},
            )
            .mappings()
            .one_or_none()
        )
        if row is not None and row["last_mutation_id"] == request.client_mutation_id:
            return self._record(row)
        current_revision = int(row["revision"]) if row else 0
        if current_revision != request.expected_revision:
            raise WorkspacePersistenceError(
                "WORKSPACE_STATE_CONFLICT",
                f"Expected revision {request.expected_revision}, current revision is "
                f"{current_revision}.",
                409,
            )
        revision = current_revision + 1
        serialized = request.state.model_dump_json(by_alias=True)
        saved = (
            self.session.execute(
                text(
                    """
                    INSERT INTO project_workspace_states (
                      project_id, revision, state_json, last_mutation_id,
                      updated_by
                    )
                    VALUES (
                      :project_id, :revision, CAST(:state AS jsonb),
                      :mutation_id, :actor_id
                    )
                    ON CONFLICT (project_id) DO UPDATE
                    SET revision = EXCLUDED.revision,
                        state_json = EXCLUDED.state_json,
                        last_mutation_id = EXCLUDED.last_mutation_id,
                        updated_by = EXCLUDED.updated_by,
                        updated_at = NOW()
                    RETURNING project_id, revision, state_json, last_mutation_id,
                              updated_at, updated_by
                    """
                ),
                {
                    "actor_id": actor.user_id,
                    "mutation_id": request.client_mutation_id,
                    "project_id": project_id,
                    "revision": revision,
                    "state": serialized,
                },
            )
            .mappings()
            .one()
        )
        if request.mode == "checkpoint":
            self.session.execute(
                text(
                    """
                    INSERT INTO workspace_state_checkpoints (
                      project_id, revision, state_json, label, created_by
                    )
                    VALUES (
                      :project_id, :revision, CAST(:state AS jsonb),
                      :label, :actor_id
                    )
                    """
                ),
                {
                    "actor_id": actor.user_id,
                    "label": request.checkpoint_label or f"Checkpoint {revision}",
                    "project_id": project_id,
                    "revision": revision,
                    "state": serialized,
                },
            )
        self._activity(
            actor,
            project_id,
            request.mode,
            revision,
            {"clientMutationId": str(request.client_mutation_id)},
        )
        self.session.commit()
        return self._record(saved)

    def resume(self, actor: DataActor, project_id: uuid.UUID) -> WorkspaceStateRecord:
        self._require_access(actor, project_id)
        row = (
            self.session.execute(
                text(
                    """
                    SELECT project_id, revision, state_json, last_mutation_id,
                           updated_at, updated_by
                    FROM project_workspace_states
                    WHERE project_id = :project_id
                    """
                ),
                {"project_id": project_id},
            )
            .mappings()
            .one_or_none()
        )
        if row is None:
            raise WorkspacePersistenceError(
                "WORKSPACE_STATE_NOT_FOUND", "No saved workspace state exists.", 404
            )
        self._activity(actor, project_id, "resume", int(row["revision"]), {})
        self.session.commit()
        return self._record(row)

    def duplicate(
        self,
        actor: DataActor,
        source_project_id: uuid.UUID,
        destination_project_id: uuid.UUID,
    ) -> WorkspaceStateRecord:
        self._require_access(actor, source_project_id, write=True)
        self._require_access(actor, destination_project_id, write=True)
        source = self.resume(actor, source_project_id)
        mutation_id = uuid.uuid4()
        saved = (
            self.session.execute(
                text(
                    """
                    INSERT INTO project_workspace_states (
                      project_id, revision, state_json, last_mutation_id, updated_by
                    )
                    VALUES (
                      :project_id, 1, CAST(:state AS jsonb), :mutation_id, :actor_id
                    )
                    ON CONFLICT (project_id) DO NOTHING
                    RETURNING project_id, revision, state_json, last_mutation_id,
                              updated_at, updated_by
                    """
                ),
                {
                    "actor_id": actor.user_id,
                    "mutation_id": mutation_id,
                    "project_id": destination_project_id,
                    "state": source.state.model_dump_json(by_alias=True),
                },
            )
            .mappings()
            .one_or_none()
        )
        if saved is None:
            raise WorkspacePersistenceError(
                "WORKSPACE_STATE_CONFLICT",
                "The destination already has saved workspace state.",
                409,
            )
        self._activity(
            actor,
            destination_project_id,
            "duplicate",
            1,
            {"sourceProjectId": str(source_project_id)},
        )
        self.session.commit()
        return self._record(saved)

    def activity(
        self, actor: DataActor, project_id: uuid.UUID, limit: int = 100
    ) -> list[WorkspaceActivity]:
        self._require_access(actor, project_id)
        rows = (
            self.session.execute(
                text(
                    """
                    SELECT id, action, actor_id, revision, created_at, metadata_json
                    FROM project_activity_events
                    WHERE project_id = :project_id
                    ORDER BY created_at DESC, id
                    LIMIT :limit
                    """
                ),
                {"limit": min(max(limit, 1), 100), "project_id": project_id},
            )
            .mappings()
            .all()
        )
        return [
            WorkspaceActivity(
                action=row["action"],
                actor_id=row["actor_id"],
                created_at=row["created_at"],
                id=row["id"],
                metadata=dict(row["metadata_json"]),
                revision=row["revision"],
            )
            for row in rows
        ]

    def _require_access(
        self, actor: DataActor, project_id: uuid.UUID, *, write: bool = False
    ) -> None:
        role = self.session.execute(
            text(
                """
                SELECT m.role
                FROM projects p
                JOIN workspace_memberships m ON m.workspace_id = p.workspace_id
                WHERE p.id = :project_id
                  AND p.status = 'active'
                  AND m.user_id = :user_id
                """
            ),
            {"project_id": project_id, "user_id": actor.user_id},
        ).scalar_one_or_none()
        allowed_roles = {"owner", "editor"} if write else {"owner", "editor", "viewer"}
        if role not in allowed_roles:
            raise WorkspacePersistenceError(
                "WORKSPACE_STATE_NOT_FOUND", "Project workspace state not found.", 404
            )

    def _activity(
        self,
        actor: DataActor,
        project_id: uuid.UUID,
        action: str,
        revision: int,
        metadata: dict[str, Any],
    ) -> None:
        self.session.execute(
            text(
                """
                INSERT INTO project_activity_events (
                  project_id, action, actor_id, revision, metadata_json
                )
                VALUES (
                  :project_id, :action, :actor_id, :revision,
                  CAST(:metadata AS jsonb)
                )
                """
            ),
            {
                "action": action,
                "actor_id": actor.user_id,
                "metadata": json.dumps(metadata, separators=(",", ":"), sort_keys=True),
                "project_id": project_id,
                "revision": revision,
            },
        )

    @staticmethod
    def _record(row: RowMapping) -> WorkspaceStateRecord:
        return WorkspaceStateRecord(
            project_id=row["project_id"],
            revision=row["revision"],
            saved_at=row["updated_at"],
            saved_by=row["updated_by"],
            state=WorkspaceState.model_validate(row["state_json"]),
        )
