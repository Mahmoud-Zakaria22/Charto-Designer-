"""Create persistent chart versions and dashboards.

Revision ID: 20260726_0005
Revises: 20260726_0004
Create Date: 2026-07-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260726_0005"
down_revision: str | Sequence[str] | None = "20260726_0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "charts",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column(
            "status", sa.String(length=16), server_default="active", nullable=False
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
        sa.CheckConstraint("status IN ('active', 'archived')", name="ck_charts_status"),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_charts_project_status", "charts", ["project_id", "status"])

    op.create_table(
        "chart_versions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("chart_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("dataset_version_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column(
            "specification_json",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
        ),
        sa.Column(
            "editor_state_json",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
        ),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("version > 0", name="ck_chart_versions_version"),
        sa.ForeignKeyConstraint(["chart_id"], ["charts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["dataset_version_id"], ["dataset_versions.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "chart_id", "version", name="uq_chart_versions_chart_version"
        ),
    )
    op.create_index(
        "ix_chart_versions_chart_created", "chart_versions", ["chart_id", "created_at"]
    )
    op.create_foreign_key(
        "fk_charts_current_version",
        "charts",
        "chart_versions",
        ["current_version_id"],
        ["id"],
        ondelete="SET NULL",
    )

    op.create_table(
        "dashboards",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column(
            "layout", sa.String(length=12), server_default="auto", nullable=False
        ),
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
            "layout IN ('auto', 'two', 'three', 'four')",
            name="ck_dashboards_layout",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["app_users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_dashboards_project_updated", "dashboards", ["project_id", "updated_at"]
    )

    op.create_table(
        "dashboard_items",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("dashboard_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("chart_version_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("width", sa.Integer(), server_default="1", nullable=False),
        sa.Column("height", sa.Integer(), server_default="1", nullable=False),
        sa.CheckConstraint("position >= 0", name="ck_dashboard_items_position"),
        sa.CheckConstraint("width BETWEEN 1 AND 4", name="ck_dashboard_items_width"),
        sa.CheckConstraint("height BETWEEN 1 AND 4", name="ck_dashboard_items_height"),
        sa.ForeignKeyConstraint(
            ["chart_version_id"], ["chart_versions.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["dashboard_id"], ["dashboards.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "dashboard_id", "chart_version_id", name="uq_dashboard_items_chart"
        ),
        sa.UniqueConstraint(
            "dashboard_id", "position", name="uq_dashboard_items_position"
        ),
    )
    op.create_index(
        "ix_dashboard_items_dashboard_position",
        "dashboard_items",
        ["dashboard_id", "position"],
    )

    op.execute(
        """
        CREATE FUNCTION prevent_chart_version_replacement()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'chart versions are immutable';
        END;
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER chart_version_immutable
        BEFORE UPDATE ON chart_versions
        FOR EACH ROW
        EXECUTE FUNCTION prevent_chart_version_replacement()
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER chart_version_immutable ON chart_versions")
    op.execute("DROP FUNCTION prevent_chart_version_replacement()")
    op.drop_index("ix_dashboard_items_dashboard_position", table_name="dashboard_items")
    op.drop_table("dashboard_items")
    op.drop_index("ix_dashboards_project_updated", table_name="dashboards")
    op.drop_table("dashboards")
    op.drop_constraint("fk_charts_current_version", "charts", type_="foreignkey")
    op.drop_index("ix_chart_versions_chart_created", table_name="chart_versions")
    op.drop_table("chart_versions")
    op.drop_index("ix_charts_project_status", table_name="charts")
    op.drop_table("charts")
