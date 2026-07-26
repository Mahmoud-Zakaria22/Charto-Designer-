from __future__ import annotations

import hashlib
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, OperationalError

from app.core.database import get_engine
from app.main import app
from tests.data_fixtures import pptx_template


def test_real_pptx_import_versioning_previews_and_admin_authorization() -> None:
    engine = get_engine()
    try:
        connection = engine.connect()
    except OperationalError:
        pytest.skip("PostgreSQL is not available for the integration fixture")
    with connection:
        migration = connection.scalar(text("SELECT version_num FROM alembic_version"))
    assert migration == "20260726_0008"

    admin_id = uuid.uuid4()
    outsider_id = uuid.uuid4()
    first_source = pptx_template()
    second_source = pptx_template(title="Quarterly performance revised")
    first_hash = hashlib.sha256(first_source).hexdigest()
    headers = {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "X-Charto-Filename": "../../board-template.pptx",
        "X-Charto-Internal-Secret": "charto_local_data_api_only",
        "X-Charto-User-Id": str(admin_id),
    }
    outsider_headers = {
        **headers,
        "X-Charto-User-Id": str(outsider_id),
    }
    with engine.begin() as setup:
        setup.execute(
            text(
                """
                INSERT INTO app_users (id, email)
                VALUES (:admin_id, :admin_email), (:outsider_id, :outsider_email)
                """
            ),
            {
                "admin_email": f"{admin_id}@example.test",
                "admin_id": admin_id,
                "outsider_email": f"{outsider_id}@example.test",
                "outsider_id": outsider_id,
            },
        )
        setup.execute(
            text("INSERT INTO template_admins (user_id) VALUES (:admin_id)"),
            {"admin_id": admin_id},
        )

    client = TestClient(app)
    template_id: uuid.UUID | None = None
    try:
        denied = client.post(
            "/v1/admin/templates?name=Private%20Template",
            content=first_source,
            headers=outsider_headers,
        )
        assert denied.status_code == 403
        assert denied.json()["detail"]["code"] == "TEMPLATE_ADMIN_REQUIRED"

        imported = client.post(
            "/v1/admin/templates?name=Board%20Template",
            content=first_source,
            headers=headers,
        )
        assert imported.status_code == 201, imported.text
        body = imported.json()
        template_id = uuid.UUID(body["id"])
        assert body["status"] == "draft"
        assert body["versions"] == [1]
        assert body["currentVersion"]["sourceFilename"] == "board-template.pptx"
        assert body["currentVersion"]["sourceSha256"] == first_hash
        assert body["currentVersion"]["slideCount"] == 2
        assert body["currentVersion"]["slideWidthInches"] == 13.3333
        assert body["currentVersion"]["slideHeightInches"] == 7.5
        assert body["currentVersion"]["theme"]["colors"]["accent1"] == "#2ED0BF"
        assert body["currentVersion"]["media"][0]["archivePath"] == "ppt/media/image1.png"
        assert [slot["type"] for slot in body["currentVersion"]["slides"][0]["slots"]] == [
            "text",
            "chart",
            "image",
        ]

        source = client.get(
            f"/v1/admin/templates/{template_id}/versions/1/source",
            headers=headers,
        )
        preview = client.get(
            f"/v1/admin/templates/{template_id}/versions/1/previews/0",
            headers=headers,
        )
        assert source.status_code == 200
        assert source.content == first_source
        assert source.headers["etag"] == f'"{first_hash}"'
        assert preview.status_code == 200
        assert preview.headers["content-type"].startswith("image/svg+xml")
        assert b"Quarterly performance" in preview.content

        versioned = client.post(
            f"/v1/admin/templates/{template_id}/versions",
            content=second_source,
            headers={**headers, "X-Charto-Filename": "board-template-v2.pptx"},
        )
        assert versioned.status_code == 201, versioned.text
        assert versioned.json()["versions"] == [2, 1]
        assert versioned.json()["currentVersion"]["version"] == 2

        published = client.post(
            f"/v1/admin/templates/{template_id}/publish",
            headers=headers,
        )
        reopened = client.get(
            f"/v1/admin/templates/{template_id}",
            headers=headers,
        )
        unpublished = client.post(
            f"/v1/admin/templates/{template_id}/unpublish",
            headers=headers,
        )
        assert published.json()["status"] == "published"
        assert reopened.json()["status"] == "published"
        assert unpublished.json()["status"] == "draft"

        with engine.begin() as verification:
            original = verification.execute(
                text(
                    """
                    SELECT original_filename, sha256, content
                    FROM template_source_assets
                    WHERE template_id = :template_id
                    ORDER BY created_at
                    LIMIT 1
                    """
                ),
                {"template_id": template_id},
            ).one()
            assert original.original_filename == "board-template.pptx"
            assert original.sha256 == first_hash
            assert bytes(original.content) == first_source
            assert (
                verification.scalar(
                    text(
                        """
                        SELECT COUNT(*)
                        FROM template_preview_assets pa
                        JOIN template_versions tv ON tv.id = pa.template_version_id
                        WHERE tv.template_id = :template_id
                        """
                    ),
                    {"template_id": template_id},
                )
                == 4
            )

            source_savepoint = verification.begin_nested()
            with pytest.raises(DBAPIError, match="immutable"):
                verification.execute(
                    text(
                        """
                        UPDATE template_source_assets
                        SET content = :replacement
                        WHERE template_id = :template_id
                        """
                    ),
                    {"replacement": b"replacement", "template_id": template_id},
                )
            source_savepoint.rollback()

            version_savepoint = verification.begin_nested()
            with pytest.raises(DBAPIError, match="immutable"):
                verification.execute(
                    text(
                        """
                        UPDATE template_versions
                        SET layout_json = '{}'::jsonb
                        WHERE template_id = :template_id
                        """
                    ),
                    {"template_id": template_id},
                )
            version_savepoint.rollback()
    finally:
        with engine.begin() as cleanup:
            if template_id is not None:
                cleanup.execute(
                    text(
                        """
                        DELETE FROM template_preview_assets
                        WHERE template_version_id IN (
                            SELECT id FROM template_versions
                            WHERE template_id = :template_id
                        )
                        """
                    ),
                    {"template_id": template_id},
                )
                cleanup.execute(
                    text(
                        """
                        DELETE FROM template_media_assets
                        WHERE template_version_id IN (
                            SELECT id FROM template_versions
                            WHERE template_id = :template_id
                        )
                        """
                    ),
                    {"template_id": template_id},
                )
                cleanup.execute(
                    text("UPDATE templates SET current_version_id = NULL WHERE id = :template_id"),
                    {"template_id": template_id},
                )
                cleanup.execute(
                    text("DELETE FROM template_versions WHERE template_id = :template_id"),
                    {"template_id": template_id},
                )
                cleanup.execute(
                    text("DELETE FROM template_source_assets WHERE template_id = :template_id"),
                    {"template_id": template_id},
                )
                cleanup.execute(
                    text("DELETE FROM templates WHERE id = :template_id"),
                    {"template_id": template_id},
                )
            cleanup.execute(
                text("DELETE FROM app_users WHERE id IN (:admin_id, :outsider_id)"),
                {"admin_id": admin_id, "outsider_id": outsider_id},
            )
