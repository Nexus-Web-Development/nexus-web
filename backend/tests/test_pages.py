import os

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.rows import dict_row

from main import app, database

TOKEN = "test-" * 8
AUTH = {"Authorization": f"Bearer {TOKEN}"}
URL = "/api/pages/events"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", TOKEN)
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as db:
        app.dependency_overrides[database] = lambda: db
        try:
            with TestClient(app) as api:
                yield api
        finally:
            db.rollback()
            app.dependency_overrides.clear()


def test_public_pages(client):
    assert client.get("/api/health").status_code == 200
    for slug in ("home", "about", "team", "events", "projects", "contact"):
        assert client.get(f"/api/pages/{slug}").json()["title"]
    assert client.get("/api/pages/unknown").status_code == 404


def test_access(client, monkeypatch):
    page = client.get(URL).json()
    assert client.put(URL, json=page).status_code == 401
    assert (
        client.put(
            URL, json=page, headers={"Authorization": "Bearer wrong"}
        ).status_code
        == 401
    )
    monkeypatch.delenv("ADMIN_TOKEN")
    assert client.put(URL, json=page, headers=AUTH).status_code == 503


def test_publish(client):
    page = client.get(URL).json()
    page["items"] = ["Club's open day"]
    saved = client.put(URL, json=page, headers=AUTH)
    assert saved.status_code == 200
    assert client.get(URL).json() == {**page, "version": page["version"] + 1}
    assert client.put(URL, json=page, headers=AUTH).status_code == 409
    assert client.put("/api/pages/missing", json=page, headers=AUTH).status_code == 404


@pytest.mark.parametrize(
    "change",
    [
        {"title": " "},
        {"items": [" "]},
        {"items": ["x" * 501]},
        {"version": 0},
        {"extra": True},
    ],
)
def test_validation(client, change):
    page = client.get(URL).json()
    assert client.put(URL, json={**page, **change}, headers=AUTH).status_code == 422


def test_image_lifecycle(client):
    import base64
    from io import BytesIO

    from PIL import Image

    raw = BytesIO()
    Image.new("RGB", (16, 16), "blue").save(raw, format="PNG")
    upload = "data:image/png;base64," + base64.b64encode(raw.getvalue()).decode()
    data = {**client.get(URL).json(), "items": ["Open day"], "images": [upload]}
    assert client.put(URL, json=data).status_code == 401
    saved = client.put(URL, json=data, headers=AUTH).json()
    path = f"/api/images/{saved['images'][0]}"
    photo = client.get(path)
    assert photo.headers["content-type"] == "image/webp"
    assert Image.open(BytesIO(photo.content)).size == (16, 16)
    assert client.put(URL, json=data, headers=AUTH).status_code == 409
    assert (
        client.put(URL, json={**saved, "images": [None]}, headers=AUTH).status_code
        == 200
    )
    assert client.get(path).status_code == 404


@pytest.mark.parametrize(
    "bad", ["data:image/png;base64,abcd", "https://example.org/photo.png", 8978]
)
def test_reject_bad_image(client, bad):
    data = client.get(URL).json()
    assert (
        client.put(
            URL, json={**data, "items": ["Talk"], "images": [bad]}, headers=AUTH
        ).status_code
        == 422
    )
    assert client.get(URL).json() == data
