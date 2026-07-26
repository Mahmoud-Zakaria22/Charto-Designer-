"""Add project retention policy and durable deletion audit.

Revision ID: 20260726_0010
Revises: 20260726_0009
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0010"
down_revision: str | Sequence[str] | None = "20260726_0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "project_retention_policies",
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("retention_days", sa.Integer(), server_default="365", nullable=False),
        sa.Column(
            "export_retention_days",
            sa.Integer(),
            server_default="90",
            nullable=False,
        ),
        sa.Column(
            "llm_consent_required",
            sa.Boolean(),
            server_default=sa.true(),
            nullable=False,
        ),
        sa.Column("updated_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "retention_days BETWEEN 30 AND 3650",
            name="ck_project_retention_days",
        ),
        sa.CheckConstraint(
            "export_retention_days BETWEEN 1 AND 365",
            name="ck_export_retention_days",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["updated_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("project_id"),
    )
    op.create_table(
        "data_deletion_audit",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("requested_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("deletion_scope", sa.String(length=40), nullable=False),
        sa.Column(
            "completed_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "deletion_scope IN ('complete-project')",
            name="ck_data_deletion_scope",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_data_deletion_audit_completed",
        "data_deletion_audit",
        ["completed_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_data_deletion_audit_completed", table_name="data_deletion_audit")
    op.drop_table("data_deletion_audit")
    op.drop_table("project_retention_policies")
