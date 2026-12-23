from io import BytesIO

import pytest
from conftest import TOKEN
from PIL import Image

from media import MAX_FILE

URL = "/api/pages/events"
AUTH = {"Authorization": "Bearer " + TOKEN}
CLIP = b"\x00\x00\x00\x18ftypmp42" + bytes(range(256)) * 8


def upload(client, content=CLIP, kind="video/mp4", slug="events", auth=AUTH):
    return client.post(
        f"/api/pages/{slug}/media",
        content=content,
        headers={**auth, "Content-Type": kind},
    )


def publish(client, *details):
    page = client.get("/api/admin/pages/events", headers=AUTH).json()
    items = [f"Event {i}" for i in range(len(details))]
    data = {**page, "items": items, "images": [], "details": list(details)}
    return client.put(URL, json=data, headers=AUTH)


def photo():
    raw = BytesIO()
    Image.new("RGB", (16, 16), "blue").save(raw, format="PNG")
    return raw.getvalue()


def age(client):
    """Make every stored file older than the grace period."""
    from access import database
    from main import app

    app.dependency_overrides[database]().execute(
        "UPDATE page_media SET created_at = now() - interval '2 hours'"
    )


def test_media_lifecycle(client):
    clip = upload(client).json()["id"]
    shot = upload(client, photo(), "image/png").json()["id"]
    saved = publish(client, {"video": clip, "photos": [shot], "starts_at": "2027-03"})
    assert saved.status_code == 200
    assert saved.json()["details"] == [
        {"video": clip, "photos": [shot], "starts_at": "2027-03"}
    ]
    assert client.get(f"/api/media/{shot}").headers["content-type"] == "image/webp"
    assert client.get(f"/api/media/{clip}").content == CLIP

    # A colleague's fresh upload survives a publish. Old unused files do not.
    fresh = upload(client).json()["id"]
    assert publish(client, {"video": clip}).status_code == 200
    assert client.get(f"/api/media/{fresh}").status_code == 200
    age(client)
    assert publish(client, {"video": clip, "archived": True}).status_code == 200
    assert client.get(f"/api/media/{clip}").status_code == 200
    assert client.get(f"/api/media/{fresh}").status_code == 404
    assert client.get(f"/api/media/{shot}").status_code == 404


@pytest.mark.parametrize(
    "asked, status, first, last",
    [
        ("bytes=0-1", 206, 0, 1),
        ("bytes=100-", 206, 100, len(CLIP) - 1),
        ("bytes=-10", 206, len(CLIP) - 10, len(CLIP) - 1),
        ("bytes=5-999999", 206, 5, len(CLIP) - 1),
        ("bytes=-", 200, 0, len(CLIP) - 1),
        ("rows=1-2", 200, 0, len(CLIP) - 1),
    ],
)
def test_byte_ranges(client, asked, status, first, last):
    path = f"/api/media/{upload(client).json()['id']}"
    reply = client.get(path, headers={"Range": asked})
    assert reply.status_code == status
    assert reply.content == CLIP[first : last + 1]
    if status == 206:
        assert reply.headers["content-range"] == f"bytes {first}-{last}/{len(CLIP)}"


@pytest.mark.parametrize("asked", ["bytes=999999-", "bytes=9-2", "bytes=-0"])
def test_impossible_range(client, asked):
    path = f"/api/media/{upload(client).json()['id']}"
    assert client.get(path, headers={"Range": asked}).status_code == 416


def test_refused_uploads(client, monkeypatch):
    assert upload(client, auth={}).status_code == 401
    assert upload(client, slug="team").status_code == 422
    assert upload(client, b"<script>alert(1)</script>").status_code == 422
    assert upload(client, b"not a photo", "image/png").status_code == 422
    assert upload(client, CLIP + bytes(MAX_FILE)).status_code == 413
    monkeypatch.setattr("media.MAX_TOTAL", len(CLIP))
    assert upload(client).status_code == 201
    assert upload(client).status_code == 413
    monkeypatch.setenv("EDITOR_READ_ONLY", "1")
    assert upload(client).status_code == 503


def test_ids_must_match_their_kind(client):
    clip = upload(client).json()["id"]
    shot = upload(client, photo(), "image/png").json()["id"]
    assert publish(client, {"video": shot}).status_code == 422
    assert publish(client, {"photos": [clip]}).status_code == 422
    assert publish(client, {"video": 2147483647}).status_code == 422
    assert publish(client, {"photos": [shot] * 9}).status_code == 422


@pytest.mark.parametrize(
    "detail, ok",
    [
        ({"starts_at": "2027-03"}, True),
        ({"starts_at": "2027-13"}, False),
        ({"starts_at": "2027-03", "ends_at": "2027-02-01"}, False),
        ({"lock_clue": "Count", "lock_code": "645", "lock_reward": "Hi"}, True),
        ({"lock_clue": "Count"}, False),
        ({"lock_clue": "Count", "lock_code": "64"}, False),
        ({"lock_clue": "Count", "lock_code": "abc"}, False),
        ({"recap_url": "javascript:alert(1)"}, False),
    ],
)
def test_event_fields(client, detail, ok):
    assert publish(client, detail).status_code == (200 if ok else 422)
