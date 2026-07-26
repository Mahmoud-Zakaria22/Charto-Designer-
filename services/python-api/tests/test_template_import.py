from __future__ import annotations

import hashlib
import io
import uuid
from datetime import UTC, datetime
from zipfile import ZIP_DEFLATED, ZipFile

import pytest
from fastapi.testclient import TestClient

from app.api.routes.templates import get_template_service
from app.data_pipeline.authorization import DataActor
from app.main import app
from app.templates.contracts import (
    EditableSlot,
    TemplateDetail,
    TemplateSlideLayout,
    TemplateTheme,
    TemplateVersionDetail,
)
from app.templates.errors import TemplateImportError
from app.templates.parser import PptxInspector
from tests.data_fixtures import pptx_template

USER_ID = uuid.uuid4()
TEMPLATE_ID = uuid.uuid4()
VERSION_ID = uuid.uuid4()
SOURCE_ID = uuid.uuid4()
PREVIEW_ID = uuid.uuid4()
TRUSTED_HEADERS = {
    "X-Charto-Filename": "board-template.pptx",
    "X-Charto-Internal-Secret": "charto_local_data_api_only",
    "X-Charto-User-Id": str(USER_ID),
}


def detail() -> TemplateDetail:
    now = datetime.now(UTC)
    return TemplateDetail(
        id=TEMPLATE_ID,
        name="Board Template",
        status="draft",
        current_version=TemplateVersionDetail(
            id=VERSION_ID,
            template_id=TEMPLATE_ID,
            source_asset_id=SOURCE_ID,
            source_filename="board-template.pptx",
            source_sha256="a" * 64,
            source_size_bytes=100,
            version=1,
            slide_count=1,
            slide_width_emu=12_192_000,
            slide_height_emu=6_858_000,
            slide_width_inches=13.3333,
            slide_height_inches=7.5,
            theme=TemplateTheme(
                colors={"accent1": "#2ED0BF"},
                major_font="Aptos Display",
                minor_font="Aptos",
            ),
            slides=[
                TemplateSlideLayout(
                    index=0,
                    preview_asset_id=PREVIEW_ID,
                    slots=[
                        EditableSlot(
                            id="title",
                            name="Title",
                            type="text",
                            placeholder="title",
                            sample_text="Board",
                            x=0.5,
                            y=0.4,
                            width=6,
                            height=0.8,
                        )
                    ],
                )
            ],
            media=[],
            created_at=now,
        ),
        versions=[1],
        created_at=now,
        updated_at=now,
    )


class FakeTemplateService:
    def import_template(
        self,
        actor: DataActor,
        name: str,
        filename: str,
        content: bytes,
    ) -> TemplateDetail:
        assert actor.user_id == USER_ID
        assert name == "Board Template"
        assert filename == "board-template.pptx"
        assert content == b"pptx"
        return detail()


def test_real_pptx_inspection_extracts_structure_media_and_previews() -> None:
    source = pptx_template()
    digest = hashlib.sha256(source).hexdigest()

    inspected = PptxInspector().inspect(source)

    assert hashlib.sha256(source).hexdigest() == digest
    assert inspected.slide_count == 2
    assert inspected.slide_width_emu == 12_192_000
    assert inspected.slide_height_emu == 6_858_000
    assert inspected.theme == {
        "colors": {
            "accent1": "#2ED0BF",
            "accent2": "#CC2F67",
            "dk1": "#014B63",
            "lt1": "#FFFFFF",
        },
        "majorFont": "Aptos Display",
        "minorFont": "Aptos",
    }
    assert [(item.archive_path, item.mime_type) for item in inspected.media] == [
        ("ppt/media/image1.png", "image/png")
    ]
    slides = inspected.layout["slides"]
    assert isinstance(slides, list)
    assert [slot["type"] for slot in slides[0]["slots"]] == [  # type: ignore[index]
        "text",
        "chart",
        "image",
    ]
    assert len(inspected.previews) == 2
    assert all(preview.content.startswith(b"<svg") for preview in inspected.previews)
    assert b"Quarterly performance" in inspected.previews[0].content


def test_pptx_inspection_rejects_unsafe_paths_and_invalid_packages() -> None:
    output = io.BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", "<Types/>")
        archive.writestr("ppt/presentation.xml", "<p:presentation/>")
        archive.writestr("../escape.xml", "<unsafe/>")

    with pytest.raises(TemplateImportError, match="unsafe package path"):
        PptxInspector().inspect(output.getvalue())
    with pytest.raises(TemplateImportError, match="valid PPTX"):
        PptxInspector().inspect(b"not a zip")


def test_template_import_api_requires_trusted_identity_and_exposes_admin_routes() -> None:
    service = FakeTemplateService()
    app.dependency_overrides[get_template_service] = lambda: service
    client = TestClient(app)
    try:
        denied = client.post(
            "/v1/admin/templates?name=Board%20Template",
            content=b"pptx",
            headers={"X-Charto-Filename": "board-template.pptx"},
        )
        allowed = client.post(
            "/v1/admin/templates?name=Board%20Template",
            content=b"pptx",
            headers=TRUSTED_HEADERS,
        )
        schema = client.get("/openapi.json").json()
    finally:
        app.dependency_overrides.clear()

    assert denied.status_code == 401
    assert allowed.status_code == 201
    assert allowed.json()["currentVersion"]["slides"][0]["slots"][0]["type"] == "text"
    assert "/v1/admin/templates/{template_id}/versions" in schema["paths"]
    assert "/v1/admin/templates/{template_id}/publish" in schema["paths"]
    assert "/v1/admin/templates/{template_id}/unpublish" in schema["paths"]
