from __future__ import annotations

import hashlib
import io
import re
import zipfile
from dataclasses import dataclass
from pathlib import PurePosixPath

import olefile

from app.data_pipeline.errors import DataPipelineError

XLS_SIGNATURE = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
XLS_MIME = "application/vnd.ms-excel"
CSV_MIMES = {"text/csv", "application/csv", "text/plain", XLS_MIME}
ALLOWED_MIMES = {
    ".xlsx": {XLSX_MIME},
    ".xls": {XLS_MIME},
    ".csv": CSV_MIMES,
}
DETECTED_MIMES = {".xlsx": XLSX_MIME, ".xls": XLS_MIME, ".csv": "text/csv"}
SHA256_PATTERN = re.compile(r"^[0-9a-f]{64}$")


@dataclass(frozen=True)
class ValidatedMetadata:
    filename: str
    extension: str
    mime_type: str
    size_bytes: int
    sha256: str


def validate_metadata(
    filename: str,
    mime_type: str,
    size_bytes: int,
    sha256: str,
    *,
    max_bytes: int,
) -> ValidatedMetadata:
    safe_filename = filename.replace("\\", "/").split("/")[-1].strip()
    if not safe_filename or safe_filename in {".", ".."}:
        raise DataPipelineError("INVALID_FILENAME", "Provide a valid file name.")
    if len(safe_filename) > 255:
        raise DataPipelineError("INVALID_FILENAME", "The file name is too long.")

    dot = safe_filename.rfind(".")
    extension = safe_filename[dot:].lower() if dot >= 0 else ""
    if extension not in ALLOWED_MIMES:
        raise DataPipelineError(
            "UNSUPPORTED_FILE_TYPE",
            "Only .xlsx, .xls, and .csv files are supported.",
        )

    normalized_mime = mime_type.split(";", maxsplit=1)[0].strip().lower()
    if normalized_mime not in ALLOWED_MIMES[extension]:
        raise DataPipelineError(
            "MIME_TYPE_MISMATCH",
            "The declared content type does not match the file extension.",
        )
    if size_bytes <= 0 or size_bytes > max_bytes:
        raise DataPipelineError(
            "FILE_SIZE_OUT_OF_RANGE",
            f"The file must be between 1 byte and {max_bytes} bytes.",
            413,
        )

    normalized_sha = sha256.lower()
    if not SHA256_PATTERN.fullmatch(normalized_sha):
        raise DataPipelineError("INVALID_CHECKSUM", "A lowercase SHA-256 checksum is required.")

    return ValidatedMetadata(
        filename=safe_filename,
        extension=extension,
        mime_type=normalized_mime,
        size_bytes=size_bytes,
        sha256=normalized_sha,
    )


def validate_content(content: bytes, metadata: ValidatedMetadata) -> str:
    if len(content) != metadata.size_bytes:
        raise DataPipelineError(
            "SIZE_MISMATCH", "The uploaded byte count does not match the grant."
        )
    digest = hashlib.sha256(content).hexdigest()
    if digest != metadata.sha256:
        raise DataPipelineError(
            "CHECKSUM_MISMATCH", "The uploaded checksum does not match the grant."
        )
    if b"EICAR-STANDARD-ANTIVIRUS-TEST-FILE" in content.upper():
        raise DataPipelineError(
            "MALWARE_DETECTED",
            "The upload failed the malware scan.",
            422,
        )

    if metadata.extension == ".xlsx":
        _validate_xlsx(content)
    elif metadata.extension == ".xls":
        _validate_xls(content)
    else:
        _validate_csv(content)
    return DETECTED_MIMES[metadata.extension]


def _validate_xlsx(content: bytes) -> None:
    if not content.startswith(b"PK"):
        raise DataPipelineError("SIGNATURE_MISMATCH", "The XLSX file signature is invalid.")
    try:
        with zipfile.ZipFile(io.BytesIO(content)) as archive:
            infos = archive.infolist()
            if len(infos) > 2_000:
                raise DataPipelineError(
                    "UNSAFE_ARCHIVE", "The workbook has too many archive entries."
                )

            uncompressed_total = 0
            names: set[str] = set()
            for info in infos:
                normalized_name = info.filename.replace("\\", "/")
                path = PurePosixPath(normalized_name)
                if path.is_absolute() or ".." in path.parts:
                    raise DataPipelineError(
                        "UNSAFE_ARCHIVE",
                        "The workbook contains an unsafe archive path.",
                    )
                if info.flag_bits & 0x1:
                    raise DataPipelineError(
                        "UNSAFE_ARCHIVE",
                        "Encrypted workbook entries are not supported.",
                    )
                uncompressed_total += info.file_size
                if info.file_size > 52_428_800 or uncompressed_total > 104_857_600:
                    raise DataPipelineError(
                        "UNSAFE_ARCHIVE",
                        "The workbook expands beyond the inspection limit.",
                    )
                if (
                    info.compress_size > 0
                    and info.file_size > 5_242_880
                    and info.file_size / info.compress_size > 250
                ):
                    raise DataPipelineError(
                        "UNSAFE_ARCHIVE",
                        "The workbook has an unsafe compression ratio.",
                    )
                names.add(normalized_name.lower())

            if "[content_types].xml" not in names or "xl/workbook.xml" not in names:
                raise DataPipelineError("SIGNATURE_MISMATCH", "The XLSX package is incomplete.")
            if any(
                name.endswith("vbaproject.bin")
                or name.endswith("vbadata.xml")
                or "/macrosheets/" in name
                for name in names
            ):
                raise DataPipelineError(
                    "MACROS_NOT_ALLOWED",
                    "Macro-enabled workbooks are not supported.",
                )
            content_types = archive.read("[Content_Types].xml").lower()
            if b"macroenabled" in content_types or b"vbaproject" in content_types:
                raise DataPipelineError(
                    "MACROS_NOT_ALLOWED",
                    "Macro-enabled workbooks are not supported.",
                )
    except zipfile.BadZipFile as exc:
        raise DataPipelineError("SIGNATURE_MISMATCH", "The XLSX archive is invalid.") from exc


def _validate_xls(content: bytes) -> None:
    if not content.startswith(XLS_SIGNATURE) or not olefile.isOleFile(io.BytesIO(content)):
        raise DataPipelineError("SIGNATURE_MISMATCH", "The XLS file signature is invalid.")
    try:
        with olefile.OleFileIO(io.BytesIO(content)) as compound_file:
            stream_names = {
                "/".join(component.lower() for component in path)
                for path in compound_file.listdir(streams=True, storages=True)
            }
    except OSError as exc:
        raise DataPipelineError("SIGNATURE_MISMATCH", "The XLS compound file is invalid.") from exc

    if any("vba" in name or "macros" in name or "_vba_project" in name for name in stream_names):
        raise DataPipelineError(
            "MACROS_NOT_ALLOWED",
            "Macro-enabled workbooks are not supported.",
        )


def _validate_csv(content: bytes) -> None:
    if b"\x00" in content:
        raise DataPipelineError("SIGNATURE_MISMATCH", "The CSV contains binary null bytes.")
    try:
        content.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            content.decode("cp1252")
        except UnicodeDecodeError as exc:
            raise DataPipelineError(
                "UNSUPPORTED_ENCODING",
                "The CSV must use UTF-8 or Windows-1252 text encoding.",
            ) from exc
