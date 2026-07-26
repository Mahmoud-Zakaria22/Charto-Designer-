from __future__ import annotations

import uuid

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, OperationalError
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.data_pipeline.authorization import DataActor
from app.workspace_persistence.contracts import (
    SaveWorkspaceStateRequest,
    WorkspaceLocation,
    WorkspaceResourceReferences,
    WorkspaceState,
)
from app.workspace_persistence.errors import WorkspacePersistenceError
from app.workspace_persistence.repository import WorkspacePersistenceRepository


def test_exact_state_autosave_checkpoint_resume_duplicate_and_authorization() -> None:
    engine = get_engine()
    try:
        connection = engine.connect()
    except OperationalError:
        pytest.skip("PostgreSQL is unavailable")
    with connection:
        revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar()
    assert revision == "20260726_0010"

    owner_id, outsider_id = uuid.uuid4(), uuid.uuid4()
    workspace_id = uuid.uuid4()
    source_id, destination_id = uuid.uuid4(), uuid.uuid4()
    chart_version_id = uuid.uuid4()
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
                VALUES (:workspace, 'Persistence fixture', :owner)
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
                VALUES
                  (:source, :workspace, 'Source'),
                  (:destination, :workspace, 'Destination')
                """
            ),
            {
                "destination": destination_id,
                "source": source_id,
                "workspace": workspace_id,
            },
        )
    actor = DataActor(owner_id)
    state = WorkspaceState(
        location=WorkspaceLocation(
            route=f"/projects/{source_id}/data",
            selected_element_id="revenue-column",
            selected_panel="mapping",
            zoom=1.5,
        ),
        resources=WorkspaceResourceReferences(chart_version_ids=[chart_version_id]),
    )
    first_mutation = uuid.uuid4()
    try:
        with Session(engine) as session:
            repository = WorkspacePersistenceRepository(session)
            first = repository.save(
                actor,
                source_id,
                SaveWorkspaceStateRequest(
                    client_mutation_id=first_mutation,
                    expected_revision=0,
                    state=state,
                ),
            )
            assert first.revision == 1
            idempotent = repository.save(
                actor,
                source_id,
                SaveWorkspaceStateRequest(
                    client_mutation_id=first_mutation,
                    expected_revision=0,
                    state=state,
                ),
            )
            assert idempotent.revision == 1
            checkpoint = repository.save(
                actor,
                source_id,
                SaveWorkspaceStateRequest(
                    checkpoint_label="Ready for review",
                    client_mutation_id=uuid.uuid4(),
                    expected_revision=1,
                    mode="checkpoint",
                    state=state,
                ),
            )
            assert checkpoint.revision == 2
            assert repository.resume(actor, source_id).state == state
            duplicated = repository.duplicate(actor, source_id, destination_id)
            assert duplicated.state == state
            assert duplicated.revision == 1
            actions = [event.action for event in repository.activity(actor, source_id)]
            assert {"autosave", "checkpoint", "resume"}.issubset(actions)
            with pytest.raises(WorkspacePersistenceError):
                repository.resume(DataActor(outsider_id), source_id)
            with pytest.raises(WorkspacePersistenceError):
                repository.save(
                    actor,
                    source_id,
                    SaveWorkspaceStateRequest(
                        client_mutation_id=uuid.uuid4(),
                        expected_revision=0,
                        state=state,
                    ),
                )
        with engine.begin() as immutable:
            with pytest.raises(DBAPIError):
                immutable.execute(
                    text(
                        """
                        UPDATE workspace_state_checkpoints
                        SET label = 'tampered'
                        WHERE project_id = :project_id
                        """
                    ),
                    {"project_id": source_id},
                )
    finally:
        with engine.begin() as cleanup:
            cleanup.execute(
                text("DELETE FROM projects WHERE id IN (:source, :destination)"),
                {"destination": destination_id, "source": source_id},
            )
            cleanup.execute(
                text("DELETE FROM app_users WHERE id IN (:owner, :outsider)"),
                {"outsider": outsider_id, "owner": owner_id},
            )
