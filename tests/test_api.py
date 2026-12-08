"""Basic API tests."""

from __future__ import annotations


def test_health(client) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_institution_crud(client, admin_headers) -> None:
    create = client.post("/institutions/", json={"name": "Test Institution"}, headers=admin_headers)
    assert create.status_code == 201
    institution = create.json()
    assert institution["name"] == "Test Institution"

    listed = client.get("/institutions/", headers=admin_headers)
    assert listed.status_code == 200
    assert any(item["name"] == "Test Institution" for item in listed.json())

    fetched = client.get(f"/institutions/{institution['id']}", headers=admin_headers)
    assert fetched.status_code == 200

    updated = client.patch(f"/institutions/{institution['id']}", json={"name": "Updated"}, headers=admin_headers)
    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated"

    deleted = client.delete(f"/institutions/{institution['id']}", headers=admin_headers)
    assert deleted.status_code == 204

    missing = client.get(f"/institutions/{institution['id']}", headers=admin_headers)
    assert missing.status_code == 404


def test_frontend_assets_are_revalidated(client) -> None:
    response = client.get("/ui/index.html")
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-cache"
