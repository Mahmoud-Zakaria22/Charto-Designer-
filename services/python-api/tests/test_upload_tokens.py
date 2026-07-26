from __future__ import annotations

import uuid

import pytest

from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.tokens import UploadTokenSigner


def test_upload_tokens_are_signed_scoped_and_expiring() -> None:
    signer = UploadTokenSigner("test-signing-secret")
    upload_id = uuid.uuid4()
    token, expires_at = signer.issue(
        upload_id,
        size_bytes=123,
        sha256="a" * 64,
        ttl_seconds=60,
        now=1_000,
    )

    grant = signer.verify(token, now=1_059)
    assert grant.upload_id == upload_id
    assert grant.size_bytes == 123
    assert expires_at == 1_060

    with pytest.raises(DataPipelineError) as expired:
        signer.verify(token, now=1_060)
    assert expired.value.code == "UPLOAD_TOKEN_EXPIRED"

    encoded, signature = token.split(".")
    with pytest.raises(DataPipelineError) as tampered:
        signer.verify(f"{encoded}.{signature[:-1]}x", now=1_001)
    assert tampered.value.code == "INVALID_UPLOAD_TOKEN"
