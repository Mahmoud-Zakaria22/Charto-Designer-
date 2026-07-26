"""Create immutable imported template versions and preview assets.

Revision ID: 20260726_0006
Revises: 20260726_0005
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0006"
down_revision: str | Sequence[str] | None = "20260726_0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "template_admins",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["app_users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id"),
    )
    op.create_table(
        "templates",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column(
            "status", sa.String(length=16), server_default="draft", nullable=False
        ),
        sa.Column("current_version_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "status IN ('draft', 'published')",
            name="ck_templates_status",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "template_source_assets",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("template_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 52428800",
            name="ck_template_source_assets_size",
        ),
        sa.CheckConstraint(
            "length(sha256) = 64",
            name="ck_template_source_assets_sha256",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["template_id"], ["templates.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "template_id",
            "sha256",
            name="uq_template_source_assets_hash",
        ),
    )
    op.create_table(
        "template_versions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("template_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("source_asset_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("slide_count", sa.Integer(), nullable=False),
        sa.Column("slide_width_emu", sa.BigInteger(), nullable=False),
        sa.Column("slide_height_emu", sa.BigInteger(), nullable=False),
        sa.Column(
            "theme_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column(
            "layout_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("version > 0", name="ck_template_versions_version"),
        sa.CheckConstraint(
            "slide_count > 0 AND slide_count <= 500",
            name="ck_template_versions_slide_count",
        ),
        sa.CheckConstraint(
            "slide_width_emu > 0 AND slide_height_emu > 0",
            name="ck_template_versions_dimensions",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["source_asset_id"],
            ["template_source_assets.id"],
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(["template_id"], ["templates.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "template_id",
            "version",
            name="uq_template_versions_template_version",
        ),
    )
    op.create_index(
        "ix_template_versions_template_created",
        "template_versions",
        ["template_id", "created_at"],
    )
    op.create_foreign_key(
        "fk_templates_current_version",
        "templates",
        "template_versions",
        ["current_version_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_table(
        "template_media_assets",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("template_version_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("archive_path", sa.String(length=512), nullable=False),
        sa.Column("mime_type", sa.String(length=128), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 26214400",
            name="ck_template_media_assets_size",
        ),
        sa.CheckConstraint(
            "length(sha256) = 64",
            name="ck_template_media_assets_sha256",
        ),
        sa.ForeignKeyConstraint(
            ["template_version_id"],
            ["template_versions.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "template_version_id",
            "archive_path",
            name="uq_template_media_assets_path",
        ),
    )
    op.create_table(
        "template_preview_assets",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("template_version_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("slide_index", sa.Integer(), nullable=False),
        sa.Column("mime_type", sa.String(length=64), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.CheckConstraint("slide_index >= 0", name="ck_template_preview_slide_index"),
        sa.CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 1048576",
            name="ck_template_preview_assets_size",
        ),
        sa.CheckConstraint(
            "length(sha256) = 64",
            name="ck_template_preview_assets_sha256",
        ),
        sa.ForeignKeyConstraint(
            ["template_version_id"],
            ["template_versions.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "template_version_id",
            "slide_index",
            name="uq_template_preview_assets_slide",
        ),
    )
    op.execute(
        """
        CREATE FUNCTION prevent_template_source_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'template source assets are immutable';
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER template_source_immutable
        BEFORE UPDATE ON template_source_assets
        FOR EACH ROW
        EXECUTE FUNCTION prevent_template_source_replacement()
        """
    )
    op.execute(
        """
        CREATE FUNCTION prevent_template_version_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'template versions are immutable';
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER template_version_immutable
        BEFORE UPDATE ON template_versions
        FOR EACH ROW
        EXECUTE FUNCTION prevent_template_version_replacement()
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER template_version_immutable ON template_versions")
    op.execute("DROP FUNCTION prevent_template_version_replacement()")
    op.execute("DROP TRIGGER template_source_immutable ON template_source_assets")
    op.execute("DROP FUNCTION prevent_template_source_replacement()")
    op.drop_table("template_preview_assets")
    op.drop_table("template_media_assets")
    op.drop_constraint("fk_templates_current_version", "templates", type_="foreignkey")
    op.drop_index(
        "ix_template_versions_template_created", table_name="template_versions"
    )
    op.drop_table("template_versions")
    op.drop_table("template_source_assets")
    op.drop_table("templates")
    op.drop_table("template_admins")
