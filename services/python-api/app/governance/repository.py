from __future__ import annotations

import uuid

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.data_pipeline.authorization import DataActor
from app.governance.contracts import (
    DeleteProjectDataResponse,
    RetentionPolicy,
    RetentionPolicyRequest,
)


class GovernanceError(Exception):
    def __init__(self, code: str, message: str, status_code: int) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


class GovernanceRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def set_retention(
        self,
        actor: DataActor,
        project_id: uuid.UUID,
        request: RetentionPolicyRequest,
    ) -> RetentionPolicy:
        self._require_owner(actor, project_id)
        row = (
            self.session.execute(
                text(
                    """
                    INSERT INTO project_retention_policies (
                      project_id, retention_days, export_retention_days,
                      llm_consent_required, updated_by
                    )
                    VALUES (
                      :project_id, :retention_days, :export_retention_days,
                      :llm_consent_required, :updated_by
                    )
                    ON CONFLICT (project_id) DO UPDATE
                    SET retention_days = EXCLUDED.retention_days,
                        export_retention_days = EXCLUDED.export_retention_days,
                        llm_consent_required = EXCLUDED.llm_consent_required,
                        updated_by = EXCLUDED.updated_by,
                        updated_at = NOW()
                    RETURNING *
                    """
                ),
                {
                    **request.model_dump(),
                    "project_id": project_id,
                    "updated_by": actor.user_id,
                },
            )
            .mappings()
            .one()
        )
        self.session.commit()
        return RetentionPolicy.model_validate(row)

    def delete_project(
        self,
        actor: DataActor,
        project_id: uuid.UUID,
        confirmation: str,
    ) -> DeleteProjectDataResponse:
        self._require_owner(actor, project_id)
        if not uuid.UUID(confirmation.removeprefix("DELETE ")) == project_id:
            raise GovernanceError(
                "DELETION_CONFIRMATION_INVALID",
                "Type DELETE followed by the exact project ID.",
                400,
            )
        audit_id = uuid.uuid4()
        self.session.execute(
            text(
                """
                INSERT INTO data_deletion_audit (
                  id, project_id, requested_by, deletion_scope
                )
                VALUES (:id, :project_id, :requested_by, 'complete-project')
                """
            ),
            {
                "id": audit_id,
                "project_id": project_id,
                "requested_by": actor.user_id,
            },
        )
        self.session.execute(
            text("DELETE FROM projects WHERE id = :project_id"),
            {"project_id": project_id},
        )
        self.session.commit()
        return DeleteProjectDataResponse(audit_id=audit_id, project_id=project_id)

    def _require_owner(self, actor: DataActor, project_id: uuid.UUID) -> None:
        role = self.session.execute(
            text(
                """
                SELECT m.role
                FROM projects p
                JOIN workspace_memberships m ON m.workspace_id = p.workspace_id
                WHERE p.id = :project_id AND m.user_id = :user_id
                """
            ),
            {"project_id": project_id, "user_id": actor.user_id},
        ).scalar_one_or_none()
        if role != "owner":
            raise GovernanceError("PROJECT_NOT_FOUND", "Project not found.", 404)
