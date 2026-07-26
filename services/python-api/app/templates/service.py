from __future__ import annotations

import re
import uuid
from pathlib import PurePath

from app.core.config import Settings
from app.data_pipeline.authorization import DataActor
from app.templates.contracts import TemplateDetail
from app.templates.errors import TemplateImportError
from app.templates.parser import PptxInspector
from app.templates.repository import TemplateRepository


class TemplateImportService:
    def __init__(
        self,
        repository: TemplateRepository,
        settings: Settings,
        inspector: PptxInspector | None = None,
    ) -> None:
        self._repository = repository
        self._settings = settings
        self._inspector = inspector or PptxInspector()

    def import_template(
        self,
        actor: DataActor,
        name: str,
        filename: str,
        content: bytes,
    ) -> TemplateDetail:
        clean_name = self._name(name)
        clean_filename = self._filename(filename)
        self._content(content)
        inspection = self._inspector.inspect(content)
        return self._repository.create_template(
            actor,
            clean_name,
            clean_filename,
            content,
            inspection,
        )

    def add_version(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        filename: str,
        content: bytes,
    ) -> TemplateDetail:
        clean_filename = self._filename(filename)
        self._content(content)
        inspection = self._inspector.inspect(content)
        return self._repository.add_version(
            actor,
            template_id,
            clean_filename,
            content,
            inspection,
        )

    def get_template(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
    ) -> TemplateDetail:
        return self._repository.get_template(actor, template_id)

    def publish(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        published: bool,
    ) -> TemplateDetail:
        return self._repository.set_published(actor, template_id, published)

    def source(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        version_number: int,
    ) -> tuple[str, str, bytes]:
        return self._repository.source_content(actor, template_id, version_number)

    def preview(
        self,
        actor: DataActor,
        template_id: uuid.UUID,
        version_number: int,
        slide_index: int,
    ) -> bytes:
        return self._repository.preview_content(
            actor,
            template_id,
            version_number,
            slide_index,
        )

    def _name(self, value: str) -> str:
        clean = value.strip()
        if not clean or len(clean) > 160 or self._has_control(clean):
            raise TemplateImportError(
                "TEMPLATE_NAME_INVALID",
                "Template names must contain 1 to 160 safe characters.",
                400,
            )
        return clean

    def _filename(self, value: str) -> str:
        clean = PurePath(value.replace("\\", "/")).name.strip()
        if (
            not clean
            or len(clean) > 255
            or self._has_control(clean)
            or not clean.lower().endswith(".pptx")
        ):
            raise TemplateImportError(
                "TEMPLATE_FILENAME_INVALID",
                "The source filename must be a safe .pptx name.",
                400,
            )
        return clean

    def _content(self, content: bytes) -> None:
        if not content or len(content) > self._settings.template_max_bytes:
            raise TemplateImportError(
                "TEMPLATE_SIZE_OUT_OF_RANGE",
                f"The PPTX must be no larger than {self._settings.template_max_bytes} bytes.",
                413,
            )

    def _has_control(self, value: str) -> bool:
        return re.search(r"[\x00-\x1f\x7f]", value) is not None
