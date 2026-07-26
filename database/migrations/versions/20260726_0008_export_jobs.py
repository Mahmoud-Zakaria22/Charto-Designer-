"""Create version-bound export jobs and immutable assets.

Revision ID: 20260726_0008
Revises: 20260726_0007
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0008"
down_revision: str | Sequence[str] | None = "20260726_0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "export_jobs",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("source_kind", sa.String(length=20), nullable=False),
        sa.Column("source_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("requested_format", sa.String(length=8), nullable=False),
        sa.Column(
            "options_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column(
            "status", sa.String(length=16), server_default="pending", nullable=False
        ),
        sa.Column("attempt", sa.Integer(), server_default="0", nullable=False),
        sa.Column("error_code", sa.String(length=64), nullable=True),
        sa.Column("error_message", sa.String(length=500), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.CheckConstraint(
            "source_kind IN ('chart', 'presentation', 'dashboard')",
            name="ck_export_jobs_source_kind",
        ),
        sa.CheckConstraint(
            "requested_format IN ('png', 'svg', 'pdf', 'pptx', 'html')",
            name="ck_export_jobs_format",
        ),
        sa.CheckConstraint(
            "status IN ('pending', 'running', 'completed', 'failed')",
            name="ck_export_jobs_status",
        ),
        sa.CheckConstraint("attempt >= 0", name="ck_export_jobs_attempt"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_export_jobs_project_created",
        "export_jobs",
        ["project_id", "created_at"],
    )
    op.create_table(
        "export_assets",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("job_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("filename", sa.String(length=160), nullable=False),
        sa.Column("media_type", sa.String(length=160), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column(
            "warnings_json",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["job_id"], ["export_jobs.id"], ondelete="CASCADE"),
        sa.CheckConstraint("size_bytes > 0", name="ck_export_assets_size"),
        sa.CheckConstraint("length(sha256) = 64", name="ck_export_assets_sha256"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("job_id", name="uq_export_assets_job"),
    )
    op.execute(
        """
        CREATE FUNCTION prevent_export_asset_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'export assets are immutable';
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER export_asset_immutable
        BEFORE UPDATE ON export_assets
        FOR EACH ROW
        EXECUTE FUNCTION prevent_export_asset_replacement()
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER export_asset_immutable ON export_assets")
    op.execute("DROP FUNCTION prevent_export_asset_replacement()")
    op.drop_table("export_assets")
    op.drop_index("ix_export_jobs_project_created", table_name="export_jobs")
    op.drop_table("export_jobs")
