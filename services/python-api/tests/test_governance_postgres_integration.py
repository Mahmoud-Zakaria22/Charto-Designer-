from __future__ import annotations

import uuid

import pytest
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.data_pipeline.authorization import DataActor
from app.governance.contracts import RetentionPolicyRequest
from app.governance.repository import GovernanceError, GovernanceRepository


def test_owner_retention_consent_and_complete_project_deletion_are_audited() -> None:
    engine = get_engine()
    try:
        connection = engine.connect()
    except OperationalError:
        pytest.skip("PostgreSQL is unavailable")
    with connection:
        revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar()
    assert revision == "20260726_0010"

    owner_id, outsider_id = uuid.uuid4(), uuid.uuid4()
    workspace_id, project_id = uuid.uuid4(), uuid.uuid4()
    with engine.begin() as setup:
        setup.execute(
            text(
                """
                INSERT INTO app_users (id, email)
                VALUES (:owner, :owner_email), (:outsider, :outsider_email)
                """
            ),
            {
                "outsider": outsider_id,
                "outsider_email": f"{outsider_id}@example.test",
                "owner": owner_id,
                "owner_email": f"{owner_id}@example.test",
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO workspaces (id, name, owner_id)
                VALUES (:workspace, 'Governance fixture', :owner)
                """
            ),
            {"owner": owner_id, "workspace": workspace_id},
        )
        setup.execute(
            text(
                """
                INSERT INTO workspace_memberships (workspace_id, user_id, role)
                VALUES (:workspace, :owner, 'owner')
                """
            ),
            {"owner": owner_id, "workspace": workspace_id},
        )
        setup.execute(
            text(
                """
                INSERT INTO projects (id, workspace_id, name)
                VALUES (:project, :workspace, 'Delete me')
                """
            ),
            {"project": project_id, "workspace": workspace_id},
        )
    try:
        with Session(engine) as session:
            repository = GovernanceRepository(session)
            policy = repository.set_retention(
                DataActor(owner_id),
                project_id,
                RetentionPolicyRequest(
                    export_retention_days=30,
                    llm_consent_required=True,
                    retention_days=180,
                ),
            )
            assert policy.retention_days == 180
            assert policy.llm_consent_required
            with pytest.raises(GovernanceError):
                repository.set_retention(
                    DataActor(outsider_id),
                    project_id,
                    RetentionPolicyRequest(),
                )
            deleted = repository.delete_project(
                DataActor(owner_id),
                project_id,
                f"DELETE {project_id}",
            )
            assert deleted.status == "deleted"
        with engine.connect() as verify:
            assert (
                verify.execute(
                    text("SELECT COUNT(*) FROM projects WHERE id = :id"),
                    {"id": project_id},
                ).scalar_one()
                == 0
            )
            assert (
                verify.execute(
                    text("SELECT COUNT(*) FROM data_deletion_audit WHERE id = :id"),
                    {"id": deleted.audit_id},
                ).scalar_one()
                == 1
            )
    finally:
        with engine.begin() as cleanup:
            cleanup.execute(
                text("DELETE FROM data_deletion_audit WHERE project_id = :project"),
                {"project": project_id},
            )
            cleanup.execute(
                text("DELETE FROM app_users WHERE id IN (:owner, :outsider)"),
                {"outsider": outsider_id, "owner": owner_id},
            )
