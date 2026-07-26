from sqlalchemy import CheckConstraint, UniqueConstraint

from app.models import (
    AppUser,
    Project,
    ProjectFolder,
    Workspace,
    WorkspaceMembership,
)


def test_workspace_model_tables_are_registered() -> None:
    assert AppUser.__table__.name == "app_users"
    assert Workspace.__table__.name == "workspaces"
    assert WorkspaceMembership.__table__.name == "workspace_memberships"
    assert ProjectFolder.__table__.name == "project_folders"
    assert Project.__table__.name == "projects"


def test_workspace_ownership_and_project_state_constraints_exist() -> None:
    workspace_uniques = {
        tuple(column.name for column in constraint.columns)
        for constraint in Workspace.__table__.constraints
        if isinstance(constraint, UniqueConstraint)
    }
    project_checks = {
        constraint.name
        for constraint in Project.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }
    membership_checks = {
        constraint.name
        for constraint in WorkspaceMembership.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }

    assert ("owner_id",) in workspace_uniques
    assert "ck_projects_status" in project_checks
    assert "ck_workspace_memberships_role" in membership_checks
