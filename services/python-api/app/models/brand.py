from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class BrandLogoAsset(Base):
    __tablename__ = "brand_logo_assets"
    __table_args__ = (
        CheckConstraint(
            "mime_type IN ('image/png', 'image/svg+xml')",
            name="ck_brand_logo_assets_mime_type",
        ),
        CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 2097152",
            name="ck_brand_logo_assets_size",
        ),
        Index("ix_brand_logo_assets_project_created", "project_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(32), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    content: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class BrandPackVersion(Base):
    __tablename__ = "brand_pack_versions"
    __table_args__ = (
        CheckConstraint("version > 0", name="ck_brand_pack_versions_version"),
        CheckConstraint(
            "logo_placement IN ('top-left', 'top-right', 'footer-left', 'footer-right')",
            name="ck_brand_pack_versions_logo_placement",
        ),
        UniqueConstraint("project_id", "version", name="uq_brand_pack_versions_project_version"),
        Index(
            "ix_brand_pack_versions_project_latest",
            "project_id",
            "version",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
    )
    logo_asset_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("brand_logo_assets.id", ondelete="SET NULL"),
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    palette_json: Mapped[list[str]] = mapped_column(JSONB, nullable=False)
    typography_json: Mapped[dict[str, str]] = mapped_column(JSONB, nullable=False)
    chart_defaults_json: Mapped[dict[str, object]] = mapped_column(JSONB, nullable=False)
    logo_placement: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
