from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.main import app


def test_dataset_routes_require_trusted_bff_identity() -> None:
    client = TestClient(app)
    resource_id = uuid.uuid4()
    requests = [
        client.post(
            f"/v1/uploads/{resource_id}/datasets",
            json={
                "sourceSheet": "CSV",
                "sourceRange": "A1:B2",
                "headerRow": 1,
                "mapping": {
                    "categoryColumn": 1,
                    "valueColumns": [2],
                    "seriesColumn": None,
                },
            },
        ),
        client.post(f"/v1/datasets/{resource_id}/cleaning-runs"),
        client.post(
            f"/v1/cleaning-runs/{resource_id}/approve",
            json={"approveAll": True, "confirmDestructive": True},
        ),
        client.get(f"/v1/datasets/{resource_id}/versions"),
        client.get(f"/v1/dataset-versions/{resource_id}"),
    ]

    assert all(response.status_code == 401 for response in requests)
    assert all(
        response.json()["detail"]["code"] == "DATA_API_AUTH_REQUIRED" for response in requests
    )
