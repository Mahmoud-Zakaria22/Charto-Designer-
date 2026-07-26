from __future__ import annotations

import uuid

from app.data_pipeline.authorization import DataActor
from app.exports.contracts import CreateExportRequest, ExportJobDetail
from app.exports.errors import ExportError
from app.exports.renderers import render_export
from app.exports.repository import ExportRepository


class ExportService:
    def __init__(self, repository: ExportRepository) -> None:
        self.repository = repository

    def create(self, actor: DataActor, request: CreateExportRequest) -> ExportJobDetail:
        return self.repository.create(actor, request)

    def get(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        return self.repository.get(actor, job_id)

    def list(self, actor: DataActor, project_id: uuid.UUID) -> list[ExportJobDetail]:
        return self.repository.list(actor, project_id)

    def process(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        try:
            job, source = self.repository.start(actor, job_id)
            rendered = render_export(source, job.format, job.options)
            return self.repository.complete(actor, job_id, rendered)
        except ExportError:
            raise
        except Exception as exc:
            return self.repository.fail(
                actor,
                job_id,
                "EXPORT_RENDER_FAILED",
                f"Export rendering failed: {exc}",
            )

    def retry(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        return self.repository.retry(actor, job_id)

    def download(
        self,
        actor: DataActor,
        job_id: uuid.UUID,
    ) -> tuple[str, str, str, bytes]:
        return self.repository.download(actor, job_id)
