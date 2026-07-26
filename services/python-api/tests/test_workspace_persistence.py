from __future__ import annotations

import uuid
from datetime import UTC, datetime

from fastapi.testclient import TestClient

from app.api.routes.workspace_state import get_workspace_persistence_repository
from app.data_pipeline.authorization import DataActor
from app.main import app
from app.workspace_persistence.contracts import (
    DuplicateWorkspaceStateRequest,
    SaveWorkspaceStateRequest,
    WorkspaceActivity,
    WorkspaceLocation,
    WorkspaceState,
    WorkspaceStateRecord,
)

USER_ID = uuid.uuid4()
PROJECT_ID = uuid.uuid4()
DESTINATION_ID = uuid.uuid4()
HEADERS = {
    "X-Charto-Internal-Secret": "charto_local_data_api_only",
    "X-Charto-User-Id": str(USER_ID),
}


def _record(project_id: uuid.UUID = PROJECT_ID, revision: int = 1) -> WorkspaceStateRecord:
    return WorkspaceStateRecord(
        project_id=project_id,
        revision=revision,
        saved_at=datetime.now(UTC),
        saved_by=USER_ID,
        state=WorkspaceState(
            location=WorkspaceLocation(
                route=f"/projects/{project_id}/data",
                selected_panel="mapping",
                selected_element_id="column-revenue",
                zoom=1.25,
            )
        ),
    )


class FakeRepository:
    def save(
        self,
        actor: DataActor,
        project_id: uuid.UUID,
        request: SaveWorkspaceStateRequest,
    ) -> WorkspaceStateRecord:
        assert actor.user_id == USER_ID
        assert request.expected_revision == 0
        return _record(project_id)

    def resume(self, actor: DataActor, project_id: uuid.UUID) -> WorkspaceStateRecord:
        assert actor.user_id == USER_ID
        return _record(project_id)

    def duplicate(
        self,
        actor: DataActor,
        source_project_id: uuid.UUID,
        destination_project_id: uuid.UUID,
    ) -> WorkspaceStateRecord:
        assert actor.user_id == USER_ID and source_project_id == PROJECT_ID
        return _record(destination_project_id)

    def activity(
        self, actor: DataActor, project_id: uuid.UUID, limit: int = 100
    ) -> list[WorkspaceActivity]:
        assert actor.user_id == USER_ID and limit == 100
        return [
            WorkspaceActivity(
                action="autosave",
                actor_id=USER_ID,
                created_at=datetime.now(UTC),
                id=uuid.uuid4(),
                metadata={},
                revision=1,
            )
        ]


def test_workspace_state_routes_cover_save_resume_duplicate_and_activity() -> None:
    app.dependency_overrides[get_workspace_persistence_repository] = FakeRepository
    client = TestClient(app)
    payload = {
        "clientMutationId": str(uuid.uuid4()),
        "expectedRevision": 0,
        "state": {
            "location": {
                "route": f"/projects/{PROJECT_ID}/data",
                "selectedPanel": "mapping",
                "zoom": 1.25,
            }
        },
    }
    try:
        assert (
            client.put(f"/v1/projects/{PROJECT_ID}/workspace-state", json=payload).status_code
            == 401
        )
        saved = client.put(
            f"/v1/projects/{PROJECT_ID}/workspace-state",
            headers=HEADERS,
            json=payload,
        )
        assert saved.status_code == 200
        assert saved.json()["state"]["location"]["selectedPanel"] == "mapping"
        resumed = client.get(f"/v1/projects/{PROJECT_ID}/workspace-state", headers=HEADERS)
        assert resumed.status_code == 200
        duplicated = client.post(
            f"/v1/projects/{PROJECT_ID}/workspace-state/duplicate",
            headers=HEADERS,
            json=DuplicateWorkspaceStateRequest(destination_project_id=DESTINATION_ID).model_dump(
                mode="json", by_alias=True
            ),
        )
        assert duplicated.json()["projectId"] == str(DESTINATION_ID)
        activity = client.get(
            f"/v1/projects/{PROJECT_ID}/workspace-state/activity", headers=HEADERS
        )
        assert activity.json()[0]["action"] == "autosave"
    finally:
        app.dependency_overrides.clear()
