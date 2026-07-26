from __future__ import annotations

import hashlib
import logging
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, OperationalError

from app.core.database import get_engine
from app.main import app


def test_authorized_cleaning_decisions_create_reopenable_immutable_versions(
    caplog: pytest.LogCaptureFixture,
) -> None:
    engine = get_engine()
    try:
        connection = engine.connect()
    except OperationalError:
        pytest.skip("PostgreSQL is not available for the integration fixture")
    connection.close()

    user_id = uuid.uuid4()
    outsider_id = uuid.uuid4()
    workspace_id = uuid.uuid4()
    project_id = uuid.uuid4()
    raw_marker = f"SENSITIVE_DATASET_{uuid.uuid4().hex}"
    content = (f'Category,Amount,Formula\n {raw_marker} ,"$1,200",=1+1\nSouth,90,true\n').encode()
    checksum = hashlib.sha256(content).hexdigest()

    with engine.begin() as setup:
        setup.execute(
            text(
                """
                INSERT INTO app_users (id, email)
                VALUES (:user_id, :email), (:outsider_id, :outsider_email)
                """
            ),
            {
                "user_id": user_id,
                "email": f"{user_id}@example.test",
                "outsider_id": outsider_id,
                "outsider_email": f"{outsider_id}@example.test",
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO workspaces (id, name, owner_id)
                VALUES (:workspace_id, 'Phase 8 fixture', :user_id)
                """
            ),
            {"workspace_id": workspace_id, "user_id": user_id},
        )
        setup.execute(
            text(
                """
                INSERT INTO workspace_memberships (workspace_id, user_id, role)
                VALUES (:workspace_id, :user_id, 'owner')
                """
            ),
            {"workspace_id": workspace_id, "user_id": user_id},
        )
        setup.execute(
            text(
                """
                INSERT INTO projects (id, workspace_id, name)
                VALUES (:project_id, :workspace_id, 'Phase 8 fixture')
                """
            ),
            {"project_id": project_id, "workspace_id": workspace_id},
        )

    client = TestClient(app)
    owner_headers = _headers(user_id)
    outsider_headers = _headers(outsider_id)
    caplog.set_level(logging.INFO)
    try:
        grant = client.post(
            f"/v1/projects/{project_id}/uploads",
            headers=owner_headers,
            json={
                "filename": "cleaning.csv",
                "mimeType": "text/csv",
                "sizeBytes": len(content),
                "sha256": checksum,
            },
        )
        assert grant.status_code == 201
        upload_id = uuid.UUID(grant.json()["uploadId"])
        assert client.put(grant.json()["uploadUrl"], content=content).status_code == 200
        inspection = client.post(
            f"/v1/uploads/{upload_id}/inspect",
            headers=owner_headers,
        )
        assert inspection.status_code == 200
        assert inspection.json()["sheets"][0]["regions"][0]["range"] == "A1:C3"

        created = client.post(
            f"/v1/uploads/{upload_id}/datasets",
            headers=owner_headers,
            json={
                "sourceSheet": "CSV",
                "sourceRange": "A1:C3",
                "headerRow": 1,
                "mapping": {
                    "categoryColumn": 1,
                    "valueColumns": [2],
                    "seriesColumn": None,
                },
            },
        )
        assert created.status_code == 201
        dataset_id = uuid.UUID(created.json()["datasetId"])

        denied = client.post(
            f"/v1/datasets/{dataset_id}/cleaning-runs",
            headers=outsider_headers,
        )
        assert denied.status_code == 404

        first_run = client.post(
            f"/v1/datasets/{dataset_id}/cleaning-runs",
            headers=owner_headers,
        )
        assert first_run.status_code == 201
        first_run_body = first_run.json()
        first_run_id = uuid.UUID(first_run_body["cleaningRunId"])
        assert {finding["rule"] for finding in first_run_body["findings"]} >= {
            "whitespace",
            "currency_symbol",
            "numeric_text",
            "formula_or_error",
        }

        destructive_denied = client.post(
            f"/v1/cleaning-runs/{first_run_id}/approve",
            headers=owner_headers,
            json={
                "approveAll": True,
                "confirmDestructive": False,
            },
        )
        assert destructive_denied.status_code == 409
        assert destructive_denied.json()["detail"]["code"] == "DESTRUCTIVE_CONFIRMATION_REQUIRED"

        first_version = client.post(
            f"/v1/cleaning-runs/{first_run_id}/approve",
            headers=owner_headers,
            json={
                "approveAll": True,
                "confirmDestructive": True,
            },
        )
        assert first_version.status_code == 201
        first_version_body = first_version.json()
        first_version_id = uuid.UUID(first_version_body["datasetVersionId"])
        assert first_version_body["version"] == 1
        assert first_version_body["preview"][0] == [raw_marker, 1200, None]

        second_run = client.post(
            f"/v1/datasets/{dataset_id}/cleaning-runs",
            headers=owner_headers,
        )
        assert second_run.status_code == 201
        second_run_body = second_run.json()
        assert second_run_body["inputSha256"] == first_run_body["inputSha256"]
        second_run_id = uuid.UUID(second_run_body["cleaningRunId"])
        selected_id = next(
            finding["id"]
            for finding in second_run_body["findings"]
            if finding["rule"] == "whitespace"
        )
        rejected_ids = [
            finding["id"]
            for finding in second_run_body["findings"]
            if finding["actionable"] and finding["id"] != selected_id
        ]
        incomplete = client.post(
            f"/v1/cleaning-runs/{second_run_id}/approve",
            headers=owner_headers,
            json={
                "approvedFindingIds": [selected_id],
                "rejectedFindingIds": [],
                "confirmDestructive": False,
            },
        )
        assert incomplete.status_code == 409
        assert incomplete.json()["detail"]["code"] == "CLEANING_DECISIONS_INCOMPLETE"

        second_version = client.post(
            f"/v1/cleaning-runs/{second_run_id}/approve",
            headers=owner_headers,
            json={
                "approvedFindingIds": [selected_id],
                "rejectedFindingIds": rejected_ids,
                "confirmDestructive": False,
            },
        )
        assert second_version.status_code == 201
        assert second_version.json()["version"] == 2

        versions = client.get(
            f"/v1/datasets/{dataset_id}/versions",
            headers=owner_headers,
        )
        reopened = client.get(
            f"/v1/dataset-versions/{first_version_id}",
            headers=owner_headers,
        )
        outsider_reopen = client.get(
            f"/v1/dataset-versions/{first_version_id}",
            headers=outsider_headers,
        )
        assert versions.status_code == 200
        assert [item["version"] for item in versions.json()["versions"]] == [1, 2]
        assert reopened.status_code == 200
        assert reopened.json() == first_version_body
        assert outsider_reopen.status_code == 404

        with engine.begin() as verification:
            original = verification.execute(
                text(
                    """
                    SELECT content, sha256
                    FROM data_uploads
                    WHERE id = :upload_id
                    """
                ),
                {"upload_id": upload_id},
            ).one()
            assert bytes(original.content) == content
            assert original.sha256 == checksum
            assert (
                verification.scalar(
                    text(
                        """
                        SELECT count(*)
                        FROM audit_events
                        WHERE project_id = :project_id
                        """
                    ),
                    {"project_id": project_id},
                )
                == 7
            )

            savepoint = verification.begin_nested()
            with pytest.raises(DBAPIError):
                verification.execute(
                    text(
                        """
                        UPDATE dataset_versions
                        SET parquet_content = :content
                        WHERE id = :version_id
                        """
                    ),
                    {"content": b"replacement", "version_id": first_version_id},
                )
            savepoint.rollback()
    finally:
        with engine.begin() as cleanup:
            cleanup.execute(
                text("DELETE FROM workspaces WHERE id = :workspace_id"),
                {"workspace_id": workspace_id},
            )
            cleanup.execute(
                text("DELETE FROM app_users WHERE id IN (:user_id, :outsider_id)"),
                {"user_id": user_id, "outsider_id": outsider_id},
            )

    assert raw_marker not in caplog.text


def _headers(user_id: uuid.UUID) -> dict[str, str]:
    return {
        "X-Charto-User-Id": str(user_id),
        "X-Charto-Internal-Secret": "charto_local_data_api_only",
    }
