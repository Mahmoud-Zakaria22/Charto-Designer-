"""Create immutable project data uploads.

Revision ID: 20260726_0003
Revises: 20260726_0002
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0003"
down_revision: str | Sequence[str] | None = "20260726_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "data_uploads",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("extension", sa.String(length=8), nullable=False),
        sa.Column("declared_mime_type", sa.String(length=128), nullable=False),
        sa.Column("detected_mime_type", sa.String(length=128), nullable=True),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column(
            "status",
            sa.String(length=16),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("content", sa.LargeBinary(), nullable=True),
        sa.Column(
            "inspection_json",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("stored_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("inspected_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "extension IN ('.xlsx', '.xls', '.csv')",
            name="ck_data_uploads_extension",
        ),
        sa.CheckConstraint(
            "status IN ('pending', 'stored', 'inspected', 'rejected')",
            name="ck_data_uploads_status",
        ),
        sa.CheckConstraint(
            "size_bytes > 0 AND size_bytes <= 52428800",
            name="ck_data_uploads_size",
        ),
        sa.CheckConstraint("length(sha256) = 64", name="ck_data_uploads_sha256"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_data_uploads_project_created",
        "data_uploads",
        ["project_id", "created_at"],
    )
    op.execute(
        """
        CREATE FUNCTION prevent_data_upload_content_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            IF OLD.content IS NOT NULL AND NEW.content IS DISTINCT FROM OLD.content THEN
                RAISE EXCEPTION 'data upload originals are immutable';
            END IF;
            RETURN NEW;
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER data_upload_content_immutable
        BEFORE UPDATE OF content ON data_uploads
        FOR EACH ROW
        EXECUTE FUNCTION prevent_data_upload_content_replacement()
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER data_upload_content_immutable ON data_uploads")
    op.execute("DROP FUNCTION prevent_data_upload_content_replacement()")
    op.drop_index("ix_data_uploads_project_created", table_name="data_uploads")
    op.drop_table("data_uploads")
