from sqlalchemy import CheckConstraint, Index

from app.models import DataUpload


def test_data_upload_model_registers_bounded_immutable_source_metadata() -> None:
    assert DataUpload.__table__.name == "data_uploads"
    checks = {
        constraint.name
        for constraint in DataUpload.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }
    indexes = {index.name for index in DataUpload.__table__.indexes if isinstance(index, Index)}

    assert {
        "ck_data_uploads_extension",
        "ck_data_uploads_status",
        "ck_data_uploads_size",
        "ck_data_uploads_sha256",
    } <= checks
    assert "ix_data_uploads_project_created" in indexes
