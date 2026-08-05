from __future__ import annotations

import builtins
import hashlib
import io
import re
import uuid
from collections.abc import Mapping, Sequence
from typing import Any

import pyarrow.parquet as parquet
from sqlalchemy import text
from sqlalchemy.engine import RowMapping
from sqlalchemy.orm import Session

from app.chart_rendering.chart_specification import ChartSpecification
from app.data_pipeline.authorization import DataActor
from app.exports.contracts import (
    ChartExportInput,
    CreateExportRequest,
    ExportFormat,
    ExportJobDetail,
    ExportOptions,
    ExportSource,
    ExportSourceKind,
    ExportStatus,
    RenderedExport,
)
from app.exports.errors import ExportError

_SAFE_FILENAME = re.compile(r"[^A-Za-z0-9._ -]+")


class ExportRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def create(self, actor: DataActor, request: CreateExportRequest) -> ExportJobDetail:
        source_project = self._source_project(request.source_kind, request.source_id)
        if source_project != request.project_id:
            raise ExportError(
                "EXPORT_SOURCE_INVALID",
                "The requested source does not belong to this project.",
                404,
            )
        if not self._has_project_access(actor, request.project_id, write=True):
            raise ExportError("EXPORT_FORBIDDEN", "Editor access is required.", 403)
        row = (
            self.session.execute(
                text(
                    """
                    INSERT INTO export_jobs (
                      project_id, source_kind, source_id, requested_format,
                      options_json, created_by
                    )
                    VALUES (
                      :project_id, :source_kind, :source_id, :format,
                      CAST(:options AS jsonb), :created_by
                    )
                    RETURNING id
                    """
                ),
                {
                    "created_by": actor.user_id,
                    "format": request.format.value,
                    "options": request.options.model_dump_json(by_alias=True),
                    "project_id": request.project_id,
                    "source_id": request.source_id,
                    "source_kind": request.source_kind.value,
                },
            )
            .mappings()
            .one()
        )
        self.session.commit()
        return self.get(actor, row["id"])

    def get(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        row = self._job_row(job_id)
        if row is None or not self._has_project_access(actor, row["project_id"]):
            raise ExportError("EXPORT_NOT_FOUND", "Export job not found.", 404)
        return self._detail(row)

    def list(self, actor: DataActor, project_id: uuid.UUID) -> list[ExportJobDetail]:
        if not self._has_project_access(actor, project_id):
            raise ExportError("EXPORT_NOT_FOUND", "Project not found.", 404)
        rows = (
            self.session.execute(
                text(
                    """
                    SELECT j.*, a.filename, a.media_type, a.sha256, a.warnings_json
                    FROM export_jobs j
                    LEFT JOIN export_assets a ON a.job_id = j.id
                    WHERE j.project_id = :project_id
                    ORDER BY j.created_at DESC, j.id
                    """
                ),
                {"project_id": project_id},
            )
            .mappings()
            .all()
        )
        return [self._detail(row) for row in rows]

    def start(self, actor: DataActor, job_id: uuid.UUID) -> tuple[ExportJobDetail, ExportSource]:
        job = self.get(actor, job_id)
        if job.status != ExportStatus.PENDING:
            raise ExportError(
                "EXPORT_SOURCE_INVALID",
                "Only pending export jobs can be processed.",
                409,
            )
        self.session.execute(
            text(
                """
                UPDATE export_jobs
                SET status = 'running', attempt = attempt + 1, started_at = NOW(),
                    error_code = NULL, error_message = NULL
                WHERE id = :job_id
                """
            ),
            {"job_id": job_id},
        )
        self.session.commit()
        return self.get(actor, job_id), self.load_source(job)

    def complete(
        self,
        actor: DataActor,
        job_id: uuid.UUID,
        rendered: RenderedExport,
    ) -> ExportJobDetail:
        job = self.get(actor, job_id)
        if job.status != ExportStatus.RUNNING:
            raise ExportError("EXPORT_SOURCE_INVALID", "Export is not running.", 409)
        filename = _filename(job.options.filename, rendered.extension)
        sha256 = hashlib.sha256(rendered.content).hexdigest()
        self.session.execute(
            text(
                """
                INSERT INTO export_assets (
                  job_id, filename, media_type, size_bytes, sha256,
                  warnings_json, content
                )
                VALUES (
                  :job_id, :filename, :media_type, :size_bytes, :sha256,
                  CAST(:warnings AS jsonb), :content
                )
                """
            ),
            {
                "content": rendered.content,
                "filename": filename,
                "job_id": job_id,
                "media_type": rendered.media_type,
                "sha256": sha256,
                "size_bytes": len(rendered.content),
                "warnings": _json_list(rendered.warnings),
            },
        )
        self.session.execute(
            text(
                """
                UPDATE export_jobs
                SET status = 'completed', completed_at = NOW()
                WHERE id = :job_id
                """
            ),
            {"job_id": job_id},
        )
        self.session.commit()
        return self.get(actor, job_id)

    def fail(
        self,
        actor: DataActor,
        job_id: uuid.UUID,
        code: str,
        message: str,
    ) -> ExportJobDetail:
        self.get(actor, job_id)
        self.session.execute(
            text(
                """
                UPDATE export_jobs
                SET status = 'failed', error_code = :code,
                    error_message = :message, completed_at = NOW()
                WHERE id = :job_id
                """
            ),
            {"code": code, "job_id": job_id, "message": message[:500]},
        )
        self.session.commit()
        return self.get(actor, job_id)

    def retry(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        job = self.get(actor, job_id)
        if job.status != ExportStatus.FAILED:
            raise ExportError(
                "EXPORT_SOURCE_INVALID",
                "Only failed export jobs can be retried.",
                409,
            )
        self.session.execute(
            text(
                """
                UPDATE export_jobs
                SET status = 'pending', error_code = NULL, error_message = NULL,
                    started_at = NULL, completed_at = NULL
                WHERE id = :job_id
                """
            ),
            {"job_id": job_id},
        )
        self.session.commit()
        return self.get(actor, job_id)

    def download(self, actor: DataActor, job_id: uuid.UUID) -> tuple[str, str, str, bytes]:
        job = self.get(actor, job_id)
        if job.status != ExportStatus.COMPLETED:
            raise ExportError("EXPORT_NOT_READY", "Export is not ready.", 409)
        row = (
            self.session.execute(
                text(
                    """
                    SELECT filename, media_type, sha256, content
                    FROM export_assets WHERE job_id = :job_id
                    """
                ),
                {"job_id": job_id},
            )
            .mappings()
            .one()
        )
        return row["filename"], row["media_type"], row["sha256"], row["content"]

    def load_source(self, job: ExportJobDetail) -> ExportSource:
        if job.source_kind == ExportSourceKind.CHART:
            charts = self._charts([job.source_id])
            title = charts[0].name if charts else "Chart export"
            document = None
        elif job.source_kind == ExportSourceKind.DASHBOARD:
            row = (
                self.session.execute(
                    text("SELECT title FROM dashboards WHERE id = :id"),
                    {"id": job.source_id},
                )
                .mappings()
                .one()
            )
            version_ids = [
                item[0]
                for item in self.session.execute(
                    text(
                        """
                        SELECT chart_version_id
                        FROM dashboard_items
                        WHERE dashboard_id = :id
                        ORDER BY position
                        """
                    ),
                    {"id": job.source_id},
                ).all()
            ]
            charts = self._charts(version_ids)
            title = row["title"]
            document = None
        else:
            row = (
                self.session.execute(
                    text(
                        """
                        SELECT p.title, pv.document_json
                        FROM presentations p
                        JOIN presentation_versions pv ON pv.id = p.current_version_id
                        WHERE p.id = :id
                        """
                    ),
                    {"id": job.source_id},
                )
                .mappings()
                .one()
            )
            document = row["document_json"]
            version_ids = _presentation_chart_ids(document)
            charts = self._charts(version_ids)
            title = row["title"]
        if not charts:
            raise ExportError(
                "EXPORT_SOURCE_INVALID",
                "The export source has no renderable chart versions.",
                422,
            )
        return ExportSource(
            charts=charts,
            id=job.source_id,
            kind=job.source_kind,
            presentation_document=document,
            project_id=job.project_id,
            title=title,
        )

    def _charts(
        self,
        version_ids: Sequence[uuid.UUID],
    ) -> builtins.list[ChartExportInput]:
        if not version_ids:
            return []
        rows = (
            self.session.execute(
                text(
                    """
                    SELECT cv.id, c.name, cv.specification_json,
                           cv.editor_state_json, dv.parquet_content
                    FROM chart_versions cv
                    JOIN charts c ON c.id = cv.chart_id
                    JOIN dataset_versions dv ON dv.id = cv.dataset_version_id
                    WHERE cv.id = ANY(:ids)
                    """
                ),
                {"ids": list(version_ids)},
            )
            .mappings()
            .all()
        )
        by_id = {row["id"]: row for row in rows}
        results: list[ChartExportInput] = []
        for version_id in version_ids:
            row = by_id.get(version_id)
            if row is None:
                continue
            try:
                table = parquet.read_table(io.BytesIO(row["parquet_content"]))
            except Exception as exc:
                raise ExportError(
                    "EXPORT_SOURCE_INVALID",
                    f"Dataset artifact for chart {row['name']} is unreadable.",
                    422,
                ) from exc
            results.append(
                ChartExportInput(
                    chart_version_id=row["id"],
                    editor_state=row["editor_state_json"],
                    name=row["name"],
                    rows=table.to_pylist(),
                    specification=ChartSpecification.model_validate(row["specification_json"]),
                )
            )
        return results

    def _source_project(
        self,
        kind: ExportSourceKind,
        source_id: uuid.UUID,
    ) -> uuid.UUID | None:
        query = {
            ExportSourceKind.CHART: """
                SELECT c.project_id
                FROM chart_versions cv JOIN charts c ON c.id = cv.chart_id
                WHERE cv.id = :id
            """,
            ExportSourceKind.DASHBOARD: "SELECT project_id FROM dashboards WHERE id = :id",
            ExportSourceKind.PRESENTATION: "SELECT project_id FROM presentations WHERE id = :id",
        }[kind]
        return self.session.execute(text(query), {"id": source_id}).scalar_one_or_none()

    def _has_project_access(
        self,
        actor: DataActor,
        project_id: uuid.UUID,
        *,
        write: bool = False,
    ) -> bool:
        roles = "('owner', 'editor')" if write else "('owner', 'editor', 'viewer')"
        return (
            self.session.execute(
                text(
                    f"""
                    SELECT 1
                    FROM projects p
                    JOIN workspace_memberships m ON m.workspace_id = p.workspace_id
                    WHERE p.id = :project_id
                      AND m.user_id = :user_id
                      AND m.role IN {roles}
                    """
                ),
                {"project_id": project_id, "user_id": actor.user_id},
            ).scalar_one_or_none()
            is not None
        )

    def _job_row(self, job_id: uuid.UUID) -> RowMapping | None:
        return (
            self.session.execute(
                text(
                    """
                    SELECT j.*, a.filename, a.media_type, a.sha256, a.warnings_json
                    FROM export_jobs j
                    LEFT JOIN export_assets a ON a.job_id = j.id
                    WHERE j.id = :job_id
                    """
                ),
                {"job_id": job_id},
            )
            .mappings()
            .one_or_none()
        )

    @staticmethod
    def _detail(row: Mapping[str, Any] | RowMapping) -> ExportJobDetail:
        return ExportJobDetail(
            attempt=row["attempt"],
            completed_at=row["completed_at"],
            created_at=row["created_at"],
            error_code=row["error_code"],
            error_message=row["error_message"],
            filename=row["filename"],
            format=ExportFormat(row["requested_format"]),
            id=row["id"],
            media_type=row["media_type"],
            options=ExportOptions.model_validate(row["options_json"]),
            project_id=row["project_id"],
            sha256=row["sha256"],
            source_id=row["source_id"],
            source_kind=ExportSourceKind(row["source_kind"]),
            started_at=row["started_at"],
            status=ExportStatus(row["status"]),
            warnings=row["warnings_json"] or [],
        )


def _presentation_chart_ids(document: dict[str, object]) -> list[uuid.UUID]:
    ids: list[uuid.UUID] = []
    slides = document.get("slides")
    if not isinstance(slides, list):
        return ids
    for slide in slides:
        if not isinstance(slide, dict):
            continue
        elements = slide.get("elements")
        if not isinstance(elements, list):
            continue
        for element in elements:
            if (
                isinstance(element, dict)
                and element.get("type") == "chart"
                and isinstance(element.get("chartVersionId"), str)
            ):
                ids.append(uuid.UUID(element["chartVersionId"]))
    return ids


def _filename(base: str, extension: ExportFormat) -> str:
    cleaned = _SAFE_FILENAME.sub("", base).strip(" .") or "charto-export"
    return f"{cleaned}.{extension.value}"


def _json_list(values: list[str]) -> str:
    import json

    return json.dumps(values, ensure_ascii=False)
