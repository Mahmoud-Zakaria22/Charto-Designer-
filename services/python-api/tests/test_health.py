from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.main import app

client = TestClient(app)


def test_liveness_health() -> None:
    response = client.get("/health/live")

    assert response.status_code == 200
    assert response.json() == {
        "service": "charto-python-api",
        "status": "ok",
        "version": "0.1.0",
    }


def test_readiness_health_when_database_is_available(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr("app.api.routes.health.check_database", lambda: None)

    response = client.get("/health/ready")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_readiness_health_when_database_is_unavailable(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    error = OperationalError("SELECT 1", {}, Exception("offline"))

    def unavailable() -> None:
        raise error

    monkeypatch.setattr("app.api.routes.health.check_database", unavailable)

    response = client.get("/health/ready")

    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "DATABASE_UNAVAILABLE"
