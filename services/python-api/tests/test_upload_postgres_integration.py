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


def test_authorized_upload_inspection_and_database_immutability(
    caplog: pytest.LogCaptureFixture,
) -> None:
    engine = get_engine()
    try:
        connection = engine.connect()
    except OperationalError:
        pytest.skip("PostgreSQL is not available for the integration fixture")
    connection.close()

    user_id = uuid.uuid4()
    workspace_id = uuid.uuid4()
    project_id = uuid.uuid4()
    raw_marker = f"SENSITIVE_CELL_{uuid.uuid4().hex}"
    content = f"Category,Revenue\n{raw_marker},120\n".encode()
    checksum = hashlib.sha256(content).hexdigest()

    with engine.begin() as setup:
        setup.execute(
            text(
                """
                INSERT INTO app_users (id, email)
                VALUES (:user_id, :email)
                """
            ),
            {"user_id": user_id, "email": f"{user_id}@example.test"},
        )
        setup.execute(
            text(
                """
                INSERT INTO workspaces (id, name, owner_id)
                VALUES (:workspace_id, 'Phase 6 fixture', :user_id)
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
                VALUES (:project_id, :workspace_id, 'Phase 6 fixture')
                """
            ),
            {"project_id": project_id, "workspace_id": workspace_id},
        )

    client = TestClient(app)
    headers = {
        "X-Charto-User-Id": str(user_id),
        "X-Charto-Internal-Secret": "charto_local_data_api_only",
    }
    caplog.set_level(logging.INFO)
    try:
        grant = client.post(
            f"/v1/projects/{project_id}/uploads",
            headers=headers,
            json={
                "filename": "../../sensitive.csv",
                "mimeType": "text/csv",
                "sizeBytes": len(content),
                "sha256": checksum,
            },
        )
        assert grant.status_code == 201
        upload_id = uuid.UUID(grant.json()["uploadId"])

        denied = client.post(
            f"/v1/uploads/{upload_id}/inspect",
            headers={
                "X-Charto-User-Id": str(uuid.uuid4()),
                "X-Charto-Internal-Secret": "charto_local_data_api_only",
            },
        )
        assert denied.status_code == 404

        stored = client.put(grant.json()["uploadUrl"], content=content)
        assert stored.status_code == 200
        replayed = client.put(grant.json()["uploadUrl"], content=content)
        assert replayed.status_code == 409

        inspected = client.post(
            f"/v1/uploads/{upload_id}/inspect",
            headers=headers,
        )
        cached = client.get(
            f"/v1/uploads/{upload_id}/workbook",
            headers=headers,
        )
        assert inspected.status_code == 200
        assert cached.status_code == 200
        assert inspected.json() == cached.json()
        assert inspected.json()["sheets"][0]["regions"][0]["headerRow"] == 1

        with engine.begin() as verification:
            original = verification.execute(
                text(
                    """
                    SELECT original_filename, sha256, content
                    FROM data_uploads
                    WHERE id = :upload_id
                    """
                ),
                {"upload_id": upload_id},
            ).one()
            assert original.original_filename == "sensitive.csv"
            assert original.sha256 == checksum
            assert bytes(original.content) == content

            savepoint = verification.begin_nested()
            with pytest.raises(DBAPIError):
                verification.execute(
                    text("UPDATE data_uploads SET content = :content WHERE id = :upload_id"),
                    {"content": b"replacement", "upload_id": upload_id},
                )
            savepoint.rollback()
            unchanged = verification.scalar(
                text("SELECT content FROM data_uploads WHERE id = :upload_id"),
                {"upload_id": upload_id},
            )
            assert bytes(unchanged) == content
    finally:
        with engine.begin() as cleanup:
            cleanup.execute(
                text("DELETE FROM app_users WHERE id = :user_id"),
                {"user_id": user_id},
            )

    assert raw_marker not in caplog.text
