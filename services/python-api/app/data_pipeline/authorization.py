from __future__ import annotations

import secrets
import uuid
from dataclasses import dataclass
from typing import Annotated

from fastapi import Header, HTTPException, status

from app.core.config import get_settings


@dataclass(frozen=True)
class DataActor:
    user_id: uuid.UUID


def require_data_actor(
    user_id_header: Annotated[str | None, Header(alias="X-Charto-User-Id")] = None,
    secret_header: Annotated[
        str | None,
        Header(alias="X-Charto-Internal-Secret"),
    ] = None,
) -> DataActor:
    expected_secret = get_settings().data_api_internal_secret.get_secret_value()
    if secret_header is None or not secrets.compare_digest(secret_header, expected_secret):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "DATA_API_AUTH_REQUIRED",
                "message": "A trusted application identity is required.",
            },
        )
    try:
        user_id = uuid.UUID(user_id_header) if user_id_header is not None else None
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "DATA_API_AUTH_REQUIRED",
                "message": "A trusted application identity is required.",
            },
        ) from exc
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "DATA_API_AUTH_REQUIRED",
                "message": "A trusted application identity is required.",
            },
        )
    return DataActor(user_id=user_id)
