"""Create persistent presentation documents and catalog metadata.

Revision ID: 20260726_0007
Revises: 20260726_0006
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0007"
down_revision: str | Sequence[str] | None = "20260726_0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "templates",
        sa.Column(
            "category",
            sa.String(length=48),
            server_default="business",
            nullable=False,
        ),
    )
    op.add_column(
        "templates",
        sa.Column(
            "tags_json",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
    )
    op.create_table(
        "presentations",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("template_version_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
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
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["template_version_id"],
            ["template_versions.id"],
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_presentations_project_updated",
        "presentations",
        ["project_id", "updated_at"],
    )
    op.create_table(
        "presentation_versions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("presentation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column(
            "document_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("version > 0", name="ck_presentation_versions_version"),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["presentation_id"],
            ["presentations.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "presentation_id",
            "version",
            name="uq_presentation_versions_presentation_version",
        ),
    )
    op.create_index(
        "ix_presentation_versions_presentation_created",
        "presentation_versions",
        ["presentation_id", "created_at"],
    )
    op.create_foreign_key(
        "fk_presentations_current_version",
        "presentations",
        "presentation_versions",
        ["current_version_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.execute(
        """
        CREATE FUNCTION prevent_presentation_version_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'presentation versions are immutable';
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER presentation_version_immutable
        BEFORE UPDATE ON presentation_versions
        FOR EACH ROW
        EXECUTE FUNCTION prevent_presentation_version_replacement()
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER presentation_version_immutable ON presentation_versions")
    op.execute("DROP FUNCTION prevent_presentation_version_replacement()")
    op.drop_constraint(
        "fk_presentations_current_version",
        "presentations",
        type_="foreignkey",
    )
    op.drop_index(
        "ix_presentation_versions_presentation_created",
        table_name="presentation_versions",
    )
    op.drop_table("presentation_versions")
    op.drop_index("ix_presentations_project_updated", table_name="presentations")
    op.drop_table("presentations")
    op.drop_column("templates", "tags_json")
    op.drop_column("templates", "category")
