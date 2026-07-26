"""Add exact workspace state, checkpoints, and activity history.

Revision ID: 20260726_0009
Revises: 20260726_0008
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0009"
down_revision: str | Sequence[str] | None = "20260726_0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "project_workspace_states",
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column(
            "state_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("last_mutation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("updated_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("revision > 0", name="ck_project_workspace_state_revision"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["updated_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("project_id"),
    )
    op.create_table(
        "workspace_state_checkpoints",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column(
            "state_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("label", sa.String(length=120), nullable=False),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("revision > 0", name="ck_workspace_checkpoint_revision"),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "project_id", "revision", name="uq_workspace_checkpoint_revision"
        ),
    )
    op.create_index(
        "ix_workspace_checkpoints_project_created",
        "workspace_state_checkpoints",
        ["project_id", "created_at"],
    )
    op.create_table(
        "project_activity_events",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("action", sa.String(length=24), nullable=False),
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column(
            "metadata_json",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "action IN ('autosave', 'checkpoint', 'duplicate', 'resume')",
            name="ck_project_activity_action",
        ),
        sa.CheckConstraint("revision > 0", name="ck_project_activity_revision"),
        sa.ForeignKeyConstraint(["actor_id"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_project_activity_created",
        "project_activity_events",
        ["project_id", "created_at"],
    )
    op.execute(
        """
        CREATE FUNCTION prevent_workspace_checkpoint_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'workspace checkpoints are immutable';
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER workspace_checkpoint_immutable
        BEFORE UPDATE ON workspace_state_checkpoints
        FOR EACH ROW
        EXECUTE FUNCTION prevent_workspace_checkpoint_replacement()
        """
    )


def downgrade() -> None:
    op.execute(
        "DROP TRIGGER workspace_checkpoint_immutable ON workspace_state_checkpoints"
    )
    op.execute("DROP FUNCTION prevent_workspace_checkpoint_replacement()")
    op.drop_index("ix_project_activity_created", table_name="project_activity_events")
    op.drop_table("project_activity_events")
    op.drop_index(
        "ix_workspace_checkpoints_project_created",
        table_name="workspace_state_checkpoints",
    )
    op.drop_table("workspace_state_checkpoints")
    op.drop_table("project_workspace_states")
