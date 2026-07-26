from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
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


class TemplateAdmin(Base):
    __tablename__ = "template_admins"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("app_users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Template(Base):
    __tablename__ = "templates"
    __table_args__ = (
        CheckConstraint("status IN ('draft', 'published')", name="ck_templates_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False, server_default="business")
    tags_json: Mapped[list[str]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    status: Mapped[str] = mapped_column(String(16), nullable=False, server_default="draft")
    current_version_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "template_versions.id",
            name="fk_templates_current_version",
            ondelete="SET NULL",
            use_alter=True,
        ),
    )
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("app_users.id", ondelete="RESTRICT"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class TemplateSourceAsset(Base):
    __tablename__ = "template_source_assets"
    __table_args__ = (
        CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 52428800",
            name="ck_template_source_assets_size",
        ),
        CheckConstraint(
            "length(sha256) = 64",
            name="ck_template_source_assets_sha256",
        ),
        UniqueConstraint(
            "template_id",
            "sha256",
            name="uq_template_source_assets_hash",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    template_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    content: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("app_users.id", ondelete="RESTRICT"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class TemplateVersion(Base):
    __tablename__ = "template_versions"
    __table_args__ = (
        CheckConstraint("version > 0", name="ck_template_versions_version"),
        CheckConstraint(
            "slide_count > 0 AND slide_count <= 500",
            name="ck_template_versions_slide_count",
        ),
        CheckConstraint(
            "slide_width_emu > 0 AND slide_height_emu > 0",
            name="ck_template_versions_dimensions",
        ),
        UniqueConstraint(
            "template_id",
            "version",
            name="uq_template_versions_template_version",
        ),
        Index("ix_template_versions_template_created", "template_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    template_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("templates.id", ondelete="CASCADE"), nullable=False
    )
    source_asset_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("template_source_assets.id", ondelete="RESTRICT"),
        nullable=False,
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    slide_count: Mapped[int] = mapped_column(Integer, nullable=False)
    slide_width_emu: Mapped[int] = mapped_column(BigInteger, nullable=False)
    slide_height_emu: Mapped[int] = mapped_column(BigInteger, nullable=False)
    theme_json: Mapped[dict[str, object]] = mapped_column(JSONB, nullable=False)
    layout_json: Mapped[dict[str, object]] = mapped_column(JSONB, nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("app_users.id", ondelete="RESTRICT"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class TemplateMediaAsset(Base):
    __tablename__ = "template_media_assets"
    __table_args__ = (
        CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 26214400",
            name="ck_template_media_assets_size",
        ),
        CheckConstraint(
            "length(sha256) = 64",
            name="ck_template_media_assets_sha256",
        ),
        UniqueConstraint(
            "template_version_id",
            "archive_path",
            name="uq_template_media_assets_path",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    template_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("template_versions.id", ondelete="CASCADE"),
        nullable=False,
    )
    archive_path: Mapped[str] = mapped_column(String(512), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(128), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    content: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)


class TemplatePreviewAsset(Base):
    __tablename__ = "template_preview_assets"
    __table_args__ = (
        CheckConstraint("slide_index >= 0", name="ck_template_preview_slide_index"),
        CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 1048576",
            name="ck_template_preview_assets_size",
        ),
        CheckConstraint(
            "length(sha256) = 64",
            name="ck_template_preview_assets_sha256",
        ),
        UniqueConstraint(
            "template_version_id",
            "slide_index",
            name="uq_template_preview_assets_slide",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    template_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("template_versions.id", ondelete="CASCADE"),
        nullable=False,
    )
    slide_index: Mapped[int] = mapped_column(Integer, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(64), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    content: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
