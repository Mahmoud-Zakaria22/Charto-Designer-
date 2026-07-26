from functools import lru_cache
from typing import Literal

from pydantic import SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: Literal["development", "test", "staging", "production"] = "development"
    app_name: str = "Charto Designer API"
    app_version: str = "0.1.0"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    database_url: str = "postgresql+psycopg://charto:charto_local_only@localhost:5432/charto"
    data_api_internal_secret: SecretStr = SecretStr("charto_local_data_api_only")
    upload_signing_secret: SecretStr = SecretStr("charto_local_upload_signing_only")
    upload_grant_ttl_seconds: int = 300
    upload_max_bytes: int = 20_971_520
    template_max_bytes: int = 26_214_400
    api_rate_limit_per_minute: int = 600
    insight_provider_encryption_key: SecretStr = SecretStr(
        "XyJ8m7b8obzCTL_WL9tUU-ElIeK0R18yUG_DlPSa30o="
    )
    insight_remote_provider_url: str | None = None
    insight_remote_provider_model: str = "configured-remote-model"
    insight_remote_provider_api_key: SecretStr | None = None
    insight_local_provider_url: str | None = None
    insight_local_provider_model: str = "configured-local-model"

    @field_validator("database_url")
    @classmethod
    def require_postgresql_driver(cls, value: str) -> str:
        if not value.startswith("postgresql+psycopg://"):
            raise ValueError("DATABASE_URL must use postgresql+psycopg://")
        return value

    @field_validator("upload_grant_ttl_seconds")
    @classmethod
    def bound_upload_grant_ttl(cls, value: int) -> int:
        if not 60 <= value <= 900:
            raise ValueError("UPLOAD_GRANT_TTL_SECONDS must be between 60 and 900")
        return value

    @field_validator("upload_max_bytes")
    @classmethod
    def bound_upload_size(cls, value: int) -> int:
        if not 1_048_576 <= value <= 52_428_800:
            raise ValueError("UPLOAD_MAX_BYTES must be between 1 MiB and 50 MiB")
        return value

    @field_validator("template_max_bytes")
    @classmethod
    def bound_template_size(cls, value: int) -> int:
        if not 1_048_576 <= value <= 52_428_800:
            raise ValueError("TEMPLATE_MAX_BYTES must be between 1 MiB and 50 MiB")
        return value

    @field_validator("api_rate_limit_per_minute")
    @classmethod
    def bound_rate_limit(cls, value: int) -> int:
        if not 30 <= value <= 10_000:
            raise ValueError("API_RATE_LIMIT_PER_MINUTE must be between 30 and 10000")
        return value

    @model_validator(mode="after")
    def reject_local_secrets_in_production(self) -> "Settings":
        if self.app_env != "production":
            return self
        secrets = (
            self.data_api_internal_secret.get_secret_value(),
            self.upload_signing_secret.get_secret_value(),
            self.insight_provider_encryption_key.get_secret_value(),
        )
        if any(value.startswith("charto_local_") or len(value) < 32 for value in secrets):
            raise ValueError(
                "Production data API secrets must be unique and at least 32 characters"
            )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
