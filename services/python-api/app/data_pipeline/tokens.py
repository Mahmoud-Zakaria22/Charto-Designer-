from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
import uuid
from dataclasses import dataclass

from app.data_pipeline.errors import DataPipelineError


@dataclass(frozen=True)
class UploadGrant:
    upload_id: uuid.UUID
    size_bytes: int
    sha256: str
    expires_at: int


class UploadTokenSigner:
    def __init__(self, secret: str) -> None:
        self._secret = secret.encode("utf-8")

    def issue(
        self,
        upload_id: uuid.UUID,
        *,
        size_bytes: int,
        sha256: str,
        ttl_seconds: int,
        now: int | None = None,
    ) -> tuple[str, int]:
        expires_at = (now if now is not None else int(time.time())) + ttl_seconds
        payload = {
            "exp": expires_at,
            "sha256": sha256,
            "size": size_bytes,
            "uploadId": str(upload_id),
        }
        encoded = _encode(json.dumps(payload, separators=(",", ":"), sort_keys=True).encode())
        signature = _encode(hmac.digest(self._secret, encoded.encode(), hashlib.sha256))
        return f"{encoded}.{signature}", expires_at

    def verify(self, token: str, *, now: int | None = None) -> UploadGrant:
        try:
            encoded, supplied_signature = token.split(".", maxsplit=1)
            expected_signature = _encode(
                hmac.digest(self._secret, encoded.encode(), hashlib.sha256)
            )
            if not hmac.compare_digest(supplied_signature, expected_signature):
                raise ValueError
            payload = json.loads(_decode(encoded))
            grant = UploadGrant(
                upload_id=uuid.UUID(payload["uploadId"]),
                size_bytes=int(payload["size"]),
                sha256=str(payload["sha256"]),
                expires_at=int(payload["exp"]),
            )
        except (KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
            raise DataPipelineError(
                "INVALID_UPLOAD_TOKEN", "The upload grant is invalid.", 401
            ) from exc

        current_time = now if now is not None else int(time.time())
        if grant.expires_at <= current_time:
            raise DataPipelineError("UPLOAD_TOKEN_EXPIRED", "The upload grant has expired.", 401)
        return grant


def _encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")


def _decode(value: str) -> str:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding).decode("utf-8")
