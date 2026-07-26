from __future__ import annotations

import hashlib

import pytest

from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.file_validation import (
    XLSX_MIME,
    ValidatedMetadata,
    validate_content,
    validate_metadata,
)
from tests.data_fixtures import disguised_macro_xlsx, xls_workbook, xlsx_workbook

MAX_BYTES = 20_971_520


def metadata_for(
    filename: str,
    mime_type: str,
    content: bytes,
) -> ValidatedMetadata:
    return validate_metadata(
        filename,
        mime_type,
        len(content),
        hashlib.sha256(content).hexdigest(),
        max_bytes=MAX_BYTES,
    )


@pytest.mark.parametrize(
    ("filename", "mime_type"),
    [
        ("report.xlsm", XLSX_MIME),
        ("report.exe", "application/octet-stream"),
        ("report.xlsx", "text/csv"),
    ],
)
def test_metadata_rejects_unsupported_or_mismatched_files(
    filename: str,
    mime_type: str,
) -> None:
    with pytest.raises(DataPipelineError):
        validate_metadata(
            filename,
            mime_type,
            100,
            "a" * 64,
            max_bytes=MAX_BYTES,
        )


def test_xlsx_signature_and_checksum_are_validated() -> None:
    content = xlsx_workbook()
    metadata = metadata_for("quarterly.xlsx", XLSX_MIME, content)

    assert validate_content(content, metadata) == XLSX_MIME

    tampered = content[:-1] + bytes([content[-1] ^ 1])
    with pytest.raises(DataPipelineError, match="checksum"):
        validate_content(tampered, metadata)


def test_legacy_xls_signature_is_validated() -> None:
    content = xls_workbook()
    metadata = metadata_for("legacy.xls", "application/vnd.ms-excel", content)

    assert validate_content(content, metadata) == "application/vnd.ms-excel"


def test_disguised_macro_payload_is_rejected() -> None:
    content = disguised_macro_xlsx()
    metadata = metadata_for("disguised.xlsx", XLSX_MIME, content)

    with pytest.raises(DataPipelineError) as error:
        validate_content(content, metadata)

    assert error.value.code == "MACROS_NOT_ALLOWED"


def test_binary_content_cannot_be_disguised_as_csv() -> None:
    content = b"heading,value\x00malicious"
    metadata = metadata_for("data.csv", "text/csv", content)

    with pytest.raises(DataPipelineError) as error:
        validate_content(content, metadata)

    assert error.value.code == "SIGNATURE_MISMATCH"
