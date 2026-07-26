from __future__ import annotations

import copy
import hashlib
import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.data_pipeline.authorization import DataActor
from app.models import (
    Template,
    TemplateAdmin,
    TemplateMediaAsset,
    TemplatePreviewAsset,
    TemplateSourceAsset,
    TemplateVersion,
)
from app.templates.contracts import (
    TemplateDetail,
    TemplateMediaSummary,
    TemplateSlideLayout,
    TemplateTheme,
    TemplateVersionDetail,
)
from app.templates.errors import TemplateImportError
from app.templates.parser import InspectedPptx


class TemplateRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def require_admin(self, actor: DataActor) -> None:
        is_admin = self._session.scalar(
            select(TemplateAdmin.user_id).where(TemplateAdmin.user_id == actor.user_id)
        )
        if is_admin is None:
            raise TemplateImportError(
                "TEMPLATE_ADMIN_REQUIRED",
                "Template administration permission is required.",
                403,
            )

    def create_template(
        self,
        actor: DataActor,
        name: str,
        filename: str,
        content: bytes,
        inspection: InspectedPptx,
    ) -> TemplateDetail:
        self.require_admin(actor)
        template = Template(
            id=uuid.uuid4(),
            name=name,
            status="draft",
            created_by=actor.user_id,
        )
        self._session.add(template)
        try:
            self._session.flush()
            self._append_version(
                template,
                actor,
                filename,
                content,
                inspection,
                version_number=1,
            )
            self._session.commit()
        except Exception:
            self._session.rollback()
            raise
        return self.get_template(actor, template.id)

    def add_version(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        filename: str,
        content: bytes,
        inspection: InspectedPptx,
    ) -> TemplateDetail:
        self.require_admin(actor)
        template = self._session.scalar(
            select(Template).where(Template.id == template_id).with_for_update()
        )
        if template is None:
            raise TemplateImportError(
                "TEMPLATE_NOT_FOUND",
                "The template was not found.",
                404,
            )
        latest = self._session.scalar(
            select(TemplateVersion.version)
            .where(TemplateVersion.template_id == template_id)
            .order_by(TemplateVersion.version.desc())
            .limit(1)
        )
        try:
            self._append_version(
                template,
                actor,
                filename,
                content,
                inspection,
                version_number=(latest or 0) + 1,
            )
            template.status = "draft"
            template.updated_at = datetime.now(UTC)
            self._session.commit()
        except Exception:
            self._session.rollback()
            raise
        return self.get_template(actor, template_id)

    def _append_version(
        self,
        template: Template,
        actor: DataActor,
        filename: str,
        content: bytes,
        inspection: InspectedPptx,
        version_number: int,
    ) -> None:
        source_hash = hashlib.sha256(content).hexdigest()
        duplicate = self._session.scalar(
            select(TemplateSourceAsset.id).where(
                TemplateSourceAsset.template_id == template.id,
                TemplateSourceAsset.sha256 == source_hash,
            )
        )
        if duplicate is not None:
            raise TemplateImportError(
                "TEMPLATE_VERSION_DUPLICATE",
                "This exact PPTX is already stored for the template.",
                409,
            )
        source = TemplateSourceAsset(
            id=uuid.uuid4(),
            template_id=template.id,
            original_filename=filename,
            size_bytes=len(content),
            sha256=source_hash,
            content=content,
            created_by=actor.user_id,
        )
        version_id = uuid.uuid4()
        layout = copy.deepcopy(inspection.layout)
        layout_slides = layout.get("slides")
        if not isinstance(layout_slides, list):
            raise TemplateImportError(
                "PPTX_LAYOUT_INVALID",
                "The inspected PPTX layout is invalid.",
            )
        previews: list[TemplatePreviewAsset] = []
        for preview in inspection.previews:
            asset = TemplatePreviewAsset(
                id=uuid.uuid4(),
                template_version_id=version_id,
                slide_index=preview.slide_index,
                mime_type="image/svg+xml",
                size_bytes=len(preview.content),
                sha256=hashlib.sha256(preview.content).hexdigest(),
                content=preview.content,
            )
            previews.append(asset)
            slide = layout_slides[preview.slide_index]
            if not isinstance(slide, dict):
                raise TemplateImportError(
                    "PPTX_LAYOUT_INVALID",
                    "The inspected PPTX slide layout is invalid.",
                )
            slide["previewAssetId"] = str(asset.id)
        version = TemplateVersion(
            id=version_id,
            template_id=template.id,
            source_asset_id=source.id,
            version=version_number,
            slide_count=inspection.slide_count,
            slide_width_emu=inspection.slide_width_emu,
            slide_height_emu=inspection.slide_height_emu,
            theme_json=inspection.theme,
            layout_json=layout,
            created_by=actor.user_id,
        )
        media = [
            TemplateMediaAsset(
                id=uuid.uuid4(),
                template_version_id=version_id,
                archive_path=item.archive_path,
                mime_type=item.mime_type,
                size_bytes=len(item.content),
                sha256=item.sha256,
                content=item.content,
            )
            for item in inspection.media
        ]
        self._session.add(source)
        self._session.flush()
        self._session.add(version)
        self._session.flush()
        self._session.add_all([*media, *previews])
        self._session.flush()
        template.current_version_id = version.id
        template.updated_at = datetime.now(UTC)

    def get_template(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
    ) -> TemplateDetail:
        self.require_admin(actor)
        template = self._session.get(Template, template_id)
        if template is None or template.current_version_id is None:
            raise TemplateImportError(
                "TEMPLATE_NOT_FOUND",
                "The template was not found.",
                404,
            )
        current = self._version_detail(template, template.current_version_id)
        versions = list(
            self._session.scalars(
                select(TemplateVersion.version)
                .where(TemplateVersion.template_id == template.id)
                .order_by(TemplateVersion.version.desc())
            )
        )
        return TemplateDetail(
            id=template.id,
            name=template.name,
            status=template.status,  # type: ignore[arg-type]
            current_version=current,
            versions=versions,
            created_at=template.created_at,
            updated_at=template.updated_at,
        )

    def set_published(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        published: bool,
    ) -> TemplateDetail:
        self.require_admin(actor)
        template = self._session.get(Template, template_id)
        if template is None:
            raise TemplateImportError(
                "TEMPLATE_NOT_FOUND",
                "The template was not found.",
                404,
            )
        template.status = "published" if published else "draft"
        template.updated_at = datetime.now(UTC)
        self._session.commit()
        return self.get_template(actor, template_id)

    def source_content(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        version_number: int,
    ) -> tuple[str, str, bytes]:
        self.require_admin(actor)
        row = self._session.execute(
            select(TemplateSourceAsset)
            .join(
                TemplateVersion,
                TemplateVersion.source_asset_id == TemplateSourceAsset.id,
            )
            .where(
                TemplateVersion.template_id == template_id,
                TemplateVersion.version == version_number,
            )
        ).scalar_one_or_none()
        if row is None:
            raise TemplateImportError(
                "TEMPLATE_VERSION_NOT_FOUND",
                "The template version was not found.",
                404,
            )
        return row.original_filename, row.sha256, bytes(row.content)

    def preview_content(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        version_number: int,
        slide_index: int,
    ) -> bytes:
        self.require_admin(actor)
        payload = self._session.scalar(
            select(TemplatePreviewAsset.content)
            .join(
                TemplateVersion,
                TemplateVersion.id == TemplatePreviewAsset.template_version_id,
            )
            .where(
                TemplateVersion.template_id == template_id,
                TemplateVersion.version == version_number,
                TemplatePreviewAsset.slide_index == slide_index,
            )
        )
        if payload is None:
            raise TemplateImportError(
                "TEMPLATE_PREVIEW_NOT_FOUND",
                "The template preview was not found.",
                404,
            )
        return bytes(payload)

    def _version_detail(
        self,
        template: Template,
        version_id: uuid.UUID,
    ) -> TemplateVersionDetail:
        version = self._session.get(TemplateVersion, version_id)
        if version is None:
            raise TemplateImportError(
                "TEMPLATE_VERSION_NOT_FOUND",
                "The template version was not found.",
                404,
            )
        source = self._session.get(TemplateSourceAsset, version.source_asset_id)
        if source is None:
            raise TemplateImportError(
                "TEMPLATE_SOURCE_MISSING",
                "The template source asset was not found.",
                500,
            )
        media_rows = list(
            self._session.scalars(
                select(TemplateMediaAsset)
                .where(TemplateMediaAsset.template_version_id == version.id)
                .order_by(TemplateMediaAsset.archive_path)
            )
        )
        raw_slides = version.layout_json.get("slides", [])
        if not isinstance(raw_slides, list):
            raise TemplateImportError(
                "TEMPLATE_LAYOUT_INVALID",
                "The stored template layout is invalid.",
                500,
            )
        return TemplateVersionDetail(
            id=version.id,
            template_id=template.id,
            source_asset_id=source.id,
            source_filename=source.original_filename,
            source_sha256=source.sha256,
            source_size_bytes=source.size_bytes,
            version=version.version,
            slide_count=version.slide_count,
            slide_width_emu=version.slide_width_emu,
            slide_height_emu=version.slide_height_emu,
            slide_width_inches=round(version.slide_width_emu / 914_400, 4),
            slide_height_inches=round(version.slide_height_emu / 914_400, 4),
            theme=TemplateTheme.model_validate(version.theme_json),
            slides=[TemplateSlideLayout.model_validate(slide) for slide in raw_slides],
            media=[
                TemplateMediaSummary(
                    id=item.id,
                    archive_path=item.archive_path,
                    mime_type=item.mime_type,
                    size_bytes=item.size_bytes,
                    sha256=item.sha256,
                )
                for item in media_rows
            ],
            created_at=version.created_at,
        )
