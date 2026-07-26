from __future__ import annotations

from app.models import AuditEvent, CleaningRun, Dataset, DatasetVersion


def test_dataset_models_expose_versioning_and_audit_tables() -> None:
    assert Dataset.__tablename__ == "datasets"
    assert CleaningRun.__tablename__ == "cleaning_runs"
    assert DatasetVersion.__tablename__ == "dataset_versions"
    assert AuditEvent.__tablename__ == "audit_events"
    assert "parquet_content" in DatasetVersion.__table__.columns
    assert "findings_json" in CleaningRun.__table__.columns
