from sqlalchemy import CheckConstraint, UniqueConstraint

from app.models import BrandLogoAsset, BrandPackVersion


def test_brand_model_tables_are_registered() -> None:
    assert BrandLogoAsset.__table__.name == "brand_logo_assets"
    assert BrandPackVersion.__table__.name == "brand_pack_versions"


def test_brand_assets_and_versions_have_bounded_constraints() -> None:
    logo_checks = {
        constraint.name
        for constraint in BrandLogoAsset.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }
    version_checks = {
        constraint.name
        for constraint in BrandPackVersion.__table__.constraints
        if isinstance(constraint, CheckConstraint)
    }
    version_uniques = {
        tuple(column.name for column in constraint.columns)
        for constraint in BrandPackVersion.__table__.constraints
        if isinstance(constraint, UniqueConstraint)
    }

    assert "ck_brand_logo_assets_mime_type" in logo_checks
    assert "ck_brand_logo_assets_size" in logo_checks
    assert "ck_brand_pack_versions_version" in version_checks
    assert "ck_brand_pack_versions_logo_placement" in version_checks
    assert ("project_id", "version") in version_uniques
