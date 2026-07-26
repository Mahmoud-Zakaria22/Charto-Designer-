"""Create project-specific versioned Brand Packs.

Revision ID: 20260726_0002
Revises: 20260726_0001
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0002"
down_revision: str | Sequence[str] | None = "20260726_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "brand_logo_assets",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("mime_type", sa.String(length=32), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "mime_type IN ('image/png', 'image/svg+xml')",
            name="ck_brand_logo_assets_mime_type",
        ),
        sa.CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 2097152",
            name="ck_brand_logo_assets_size",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_brand_logo_assets_project_created",
        "brand_logo_assets",
        ["project_id", "created_at"],
    )

    op.create_table(
        "brand_pack_versions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("logo_asset_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column(
            "palette_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column(
            "typography_json",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
        ),
        sa.Column(
            "chart_defaults_json",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
        ),
        sa.Column("logo_placement", sa.String(length=20), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("version > 0", name="ck_brand_pack_versions_version"),
        sa.CheckConstraint(
            "logo_placement IN ('top-left', 'top-right', 'footer-left', 'footer-right')",
            name="ck_brand_pack_versions_logo_placement",
        ),
        sa.ForeignKeyConstraint(
            ["logo_asset_id"],
            ["brand_logo_assets.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "project_id",
            "version",
            name="uq_brand_pack_versions_project_version",
        ),
    )
    op.create_index(
        "ix_brand_pack_versions_project_latest",
        "brand_pack_versions",
        ["project_id", "version"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_brand_pack_versions_project_latest",
        table_name="brand_pack_versions",
    )
    op.drop_table("brand_pack_versions")
    op.drop_index(
        "ix_brand_logo_assets_project_created",
        table_name="brand_logo_assets",
    )
    op.drop_table("brand_logo_assets")
