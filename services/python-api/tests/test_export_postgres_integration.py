from __future__ import annotations

import hashlib
import io
import uuid

import pyarrow as pa
import pyarrow.parquet as parquet
import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, OperationalError
from sqlalchemy.orm import Session

from app.core.database import get_engine
from app.data_pipeline.authorization import DataActor
from app.exports.contracts import CreateExportRequest, ExportStatus
from app.exports.errors import ExportError
from app.exports.repository import ExportRepository
from app.exports.service import ExportService


def _parquet() -> bytes:
    buffer = io.BytesIO()
    parquet.write_table(
        pa.table({"period": ["Q1", "Q2", "Q3"], "revenue": [10, 15, 12]}),
        buffer,
    )
    return buffer.getvalue()


def test_export_jobs_persist_history_errors_retries_and_immutable_assets(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    engine = get_engine()
    try:
        connection = engine.connect()
    except OperationalError:
        pytest.skip("PostgreSQL is not available for the integration fixture")
    with connection:
        migration = connection.execute(text("SELECT version_num FROM alembic_version")).scalar()
    assert migration == "20260726_0010"

    owner_id = uuid.uuid4()
    outsider_id = uuid.uuid4()
    workspace_id = uuid.uuid4()
    project_id = uuid.uuid4()
    upload_id = uuid.uuid4()
    dataset_id = uuid.uuid4()
    run_id = uuid.uuid4()
    dataset_version_id = uuid.uuid4()
    chart_id = uuid.uuid4()
    chart_version_id = uuid.uuid4()
    artifact = _parquet()
    artifact_hash = hashlib.sha256(artifact).hexdigest()
    specification = {
        "chartType": "bar",
        "content": {"insight": "", "subtitle": "FY 2026", "title": "Revenue"},
        "datasetVersionId": str(dataset_version_id),
        "encoding": {
            "series": None,
            "x": {"field": "period", "type": "category"},
            "y": [{"field": "revenue", "type": "number"}],
        },
        "style": {
            "palette": ["#014B63", "#2ED0BF"],
            "preset": "executive",
            "showGrid": True,
            "showLabels": True,
            "showLegend": False,
        },
        "version": 1,
    }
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
                "outsider_email": f"export-outsider-{outsider_id}@example.test",
                "owner": owner_id,
                "owner_email": f"export-owner-{owner_id}@example.test",
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO workspaces (id, name, owner_id)
                VALUES (:workspace, 'Export fixture', :owner)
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
                VALUES (:project, :workspace, 'Export fixture')
                """
            ),
            {"project": project_id, "workspace": workspace_id},
        )
        setup.execute(
            text(
                """
                INSERT INTO data_uploads (
                  id, project_id, original_filename, extension, declared_mime_type,
                  detected_mime_type, size_bytes, sha256, status, content,
                  stored_at, inspected_at
                )
                VALUES (
                  :id, :project, 'export.csv', '.csv', 'text/csv', 'text/csv',
                  8, :sha, 'inspected', :content, NOW(), NOW()
                )
                """
            ),
            {
                "content": b"a,b\n1,2\n",
                "id": upload_id,
                "project": project_id,
                "sha": hashlib.sha256(b"a,b\n1,2\n").hexdigest(),
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO datasets (
                  id, project_id, upload_id, source_sheet, source_range,
                  header_row, mapping_json, created_by
                )
                VALUES (
                  :id, :project, :upload, 'CSV', 'A1:B4', 1, '{}'::jsonb, :owner
                )
                """
            ),
            {
                "id": dataset_id,
                "owner": owner_id,
                "project": project_id,
                "upload": upload_id,
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO cleaning_runs (
                  id, dataset_id, rules_version, input_sha256, findings_json,
                  decisions_json, status, created_by, completed_at
                )
                VALUES (
                  :id, :dataset, '1', :sha, '[]'::jsonb, '[]'::jsonb,
                  'completed', :owner, NOW()
                )
                """
            ),
            {
                "dataset": dataset_id,
                "id": run_id,
                "owner": owner_id,
                "sha": artifact_hash,
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO dataset_versions (
                  id, dataset_id, cleaning_run_id, version, schema_json,
                  row_count, parquet_content, parquet_sha256, created_by
                )
                VALUES (
                  :id, :dataset, :run, 1, CAST(:schema AS jsonb),
                  3, :content, :sha, :owner
                )
                """
            ),
            {
                "content": artifact,
                "dataset": dataset_id,
                "id": dataset_version_id,
                "owner": owner_id,
                "run": run_id,
                "schema": (
                    '{"fields":[{"name":"period","inferredType":"text"},'
                    '{"name":"revenue","inferredType":"number"}]}'
                ),
                "sha": artifact_hash,
            },
        )
        setup.execute(
            text(
                """
                INSERT INTO charts (id, project_id, name, created_by)
                VALUES (:id, :project, 'Revenue', :owner)
                """
            ),
            {"id": chart_id, "owner": owner_id, "project": project_id},
        )
        setup.execute(
            text(
                """
                INSERT INTO chart_versions (
                  id, chart_id, dataset_version_id, version, specification_json,
                  editor_state_json, created_by
                )
                VALUES (
                  :id, :chart, :dataset_version, 1,
                  CAST(:specification AS jsonb),
                  '{}'::jsonb, :owner
                )
                """
            ),
            {
                "chart": chart_id,
                "dataset_version": dataset_version_id,
                "id": chart_version_id,
                "owner": owner_id,
                "specification": __import__("json").dumps(specification),
            },
        )
        setup.execute(
            text("UPDATE charts SET current_version_id = :version WHERE id = :chart"),
            {"chart": chart_id, "version": chart_version_id},
        )

    owner = DataActor(user_id=owner_id)
    outsider = DataActor(user_id=outsider_id)
    try:
        with Session(engine) as session:
            service = ExportService(ExportRepository(session))
            created = service.create(
                owner,
                CreateExportRequest(
                    format="svg",
                    options={"filename": "Board revenue", "width": 800, "height": 450},
                    project_id=project_id,
                    source_id=chart_version_id,
                    source_kind="chart",
                ),
            )
            assert created.status == ExportStatus.PENDING
            completed = service.process(owner, created.id)
            assert completed.status == ExportStatus.COMPLETED
            assert completed.attempt == 1
            assert completed.filename == "Board revenue.svg"
            filename, media_type, sha256, content = service.download(owner, created.id)
            assert filename == "Board revenue.svg"
            assert media_type == "image/svg+xml"
            assert hashlib.sha256(content).hexdigest() == sha256
            assert service.list(owner, project_id)[0].id == created.id
            with pytest.raises(ExportError, match="not found"):
                service.get(outsider, created.id)
            with pytest.raises(DBAPIError, match="immutable"):
                session.execute(
                    text(
                        """
                        UPDATE export_assets SET filename = 'replaced.svg'
                        WHERE job_id = :job
                        """
                    ),
                    {"job": created.id},
                )
                session.flush()
            session.rollback()

            failed_job = service.create(
                owner,
                CreateExportRequest(
                    format="pdf",
                    project_id=project_id,
                    source_id=chart_version_id,
                    source_kind="chart",
                ),
            )
            monkeypatch.setattr(
                "app.exports.service.render_export",
                lambda *_args: (_ for _ in ()).throw(RuntimeError("worker unavailable")),
            )
            failed = service.process(owner, failed_job.id)
            assert failed.status == ExportStatus.FAILED
            assert failed.error_code == "EXPORT_RENDER_FAILED"
            assert "worker unavailable" in (failed.error_message or "")
            retried = service.retry(owner, failed_job.id)
            assert retried.status == ExportStatus.PENDING
            assert retried.error_message is None
    finally:
        with engine.begin() as cleanup:
            cleanup.execute(
                text("DELETE FROM projects WHERE id = :project"),
                {"project": project_id},
            )
            cleanup.execute(
                text("DELETE FROM workspaces WHERE id = :workspace"),
                {"workspace": workspace_id},
            )
            cleanup.execute(
                text("DELETE FROM app_users WHERE id IN (:owner, :outsider)"),
                {"outsider": outsider_id, "owner": owner_id},
            )
