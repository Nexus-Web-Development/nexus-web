import os

import psycopg
import pytest
from fastapi.testclient import TestClient

from access import database
from main import app

TOKEN = "test-" * 8
AUTH = {"Authorization": f"Bearer {TOKEN}"}
URL = "/api/pages/events"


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


@pytest.mark.parametrize("image_format", ["PNG", "JPEG"])
def test_image_lifecycle(client, image_format):
    import base64
    from io import BytesIO

    from PIL import Image

    raw = BytesIO()
    Image.new("RGB", (16, 16), "blue").save(raw, format=image_format)
    encoded = base64.b64encode(raw.getvalue()).decode()
    upload = f"data:image/{image_format.lower()};base64,{encoded}"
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


def test_read_only_preserves_public_pages_and_blocks_existing_sessions(
    client, monkeypatch
):
    from access import id_token

    page = client.get(URL).json()
    monkeypatch.setenv("EDITOR_READ_ONLY", "1")
    assert client.put(URL, json=page, headers=AUTH).status_code == 503
    monkeypatch.setenv("EDITOR_READ_ONLY", "0")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "club-client")
    monkeypatch.setenv("SUPER_ADMIN_EMAIL", "owner@gmail.com")
    claims = {"email": "owner@gmail.com", "email_verified": True, "sub": "owner"}
    monkeypatch.setattr(id_token, "verify_oauth2_token", lambda *a, **kw: claims)
    body = {"credential": "test"}
    login = client.post("/api/admin/login", json=body).json()
    headers = {"Authorization": "Bearer " + login["token"]}
    history = client.get("/api/admin/activity", headers=headers).json()

    monkeypatch.setenv("EDITOR_READ_ONLY", "1")
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/admin/config").json() == {
        "client_id": None,
        "local": False,
        "read_only": True,
    }
    assert client.post("/api/admin/login", json=body).status_code == 503
    assert client.post("/api/admin/logout", headers=headers).status_code == 503
    assert client.put(URL, headers=headers, json=page).status_code == 503
    grant = {"email": "other@gmail.com", "role": "viewer"}
    assert (
        client.put("/api/admin/members", headers=headers, json=grant).status_code == 503
    )
    assert client.get(URL).json() == page
    assert client.get("/api/admin/activity", headers=headers).json() == history

    monkeypatch.setenv("EDITOR_READ_ONLY", "0")
    assert client.put(URL, headers=headers, json=page).status_code == 200


def test_google_roles_and_revocation(client, monkeypatch):
    from access import id_token

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "club-client")
    monkeypatch.setenv("SUPER_ADMIN_EMAIL", "owner@gmail.com")

    def verify(token, request, audience):
        assert audience == "club-client"
        if token == "bad":
            raise ValueError()
        return {
            "email": token.split(":")[0],
            "sub": token,
            "email_verified": "unverified" not in token,
        }

    monkeypatch.setattr(id_token, "verify_oauth2_token", verify)

    def login(email):
        return client.post("/api/admin/login", json={"credential": email})

    def headers(email):
        return {"Authorization": "Bearer " + login(email).json()["token"]}

    assert login("bad").status_code == 401
    assert login("unverified@gmail.com").status_code == 403
    assert login("other@gmail.com").status_code == 403
    assert login("person@example.com").status_code == 403
    members = "/api/admin/members"
    activity = "/api/admin/activity"
    owner = headers("owner@gmail.com")
    assert login("owner@gmail.com:other-subject").status_code == 403
    assert client.get(members, headers=AUTH).status_code == 401

    def grant(role, email="other@gmail.com", auth=owner):
        return client.put(
            members,
            headers=auth,
            json={"email": email, "role": role, "sections": ["events"]},
        ).status_code

    assert grant("remove", "owner@gmail.com") == 403
    assert grant("super_admin") == 422
    assert grant("editor") == 200
    editor = headers("other@gmail.com")
    page = client.get(URL).json()
    assert client.put("/api/pages/home", headers=editor, json=page).status_code == 403
    assert client.put(URL, headers=editor, json=page).status_code == 200
    assert client.put(URL, headers=editor, json=page).status_code == 409
    assert client.get(activity, headers=editor).status_code == 403
    published = [
        e
        for e in client.get(activity, headers=owner).json()
        if e["action"] == "Published"
    ]
    assert published[0]["actor"] == "other@gmail.com"
    assert published[0]["target"] == f"events · revision {page['version'] + 1}"
    assert sum(e["target"] == published[0]["target"] for e in published) == 1
    assert grant("viewer") == 200
    assert client.put(URL, headers=editor, json=page).status_code == 401
    viewer = headers("other@gmail.com")
    assert client.put(URL, headers=viewer, json=page).status_code == 403
    assert grant("admin") == 200
    admin = headers("other@gmail.com")
    assert grant("remove", auth=admin) == 403
    assert client.get(members, headers=admin).status_code == 403
    assert (
        client.put(
            "/api/pages/home", headers=admin, json=client.get("/api/pages/home").json()
        ).status_code
        == 200
    )
    assert grant("remove") == 200
    assert client.put(URL, headers=admin, json=page).status_code == 401
    assert login("other@gmail.com").status_code == 403
    events = client.get(activity, headers=owner).json()
    assert events[0]["action"] == "Removed access"
    assert any(
        e["action"] == "Published" and e["actor"] == "other@gmail.com" for e in events
    )
    assert client.post("/api/admin/logout", headers=owner).status_code == 200
    assert client.get(members, headers=owner).status_code == 401


def test_google_token_checks(client, monkeypatch):
    import time

    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
    from google.auth import crypt, jwt

    from access import id_token

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "club-client")
    monkeypatch.setenv("SUPER_ADMIN_EMAIL", "owner@gmail.com")
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public = key.public_key().public_bytes(
        Encoding.PEM, PublicFormat.SubjectPublicKeyInfo
    )
    monkeypatch.setattr(
        id_token, "_fetch_certs", lambda *args, **kwargs: {"test": public.decode()}
    )
    now = int(time.time())
    claims = {
        "sub": "abc",
        "email": "owner@gmail.com",
        "email_verified": True,
        "iss": "https://accounts.google.com",
        "aud": "club-client",
        "iat": now - 60,
        "exp": now + 300,
    }

    def sign(private=key, **updates):
        token = jwt.encode(crypt.RSASigner(private, "test"), {**claims, **updates})
        return client.post("/api/admin/login", json={"credential": token.decode()})

    assert sign(aud="another-client").status_code == 401
    assert sign(exp=now - 1).status_code == 401
    assert sign(iss="example.org").status_code == 401
    assert (
        sign(rsa.generate_private_key(public_exponent=65537, key_size=2048)).status_code
        == 401
    )
    assert sign().json()["role"] == "super_admin"


def test_local_token_requires_opt_in(client, monkeypatch):
    page = client.get(URL).json()
    with TestClient(app, client=("192.0.2.10", 5000)) as remote:
        assert not remote.get("/api/admin/config").json()["local"]
        assert remote.put(URL, headers=AUTH, json=page).status_code == 503
    monkeypatch.delenv("ALLOW_LOCAL_TOKEN")
    assert not client.get("/api/admin/config").json()["local"]
    assert client.put(URL, headers=AUTH, json=page).status_code == 503
    monkeypatch.setenv("ALLOW_LOCAL_TOKEN", "1")
    monkeypatch.setenv("RENDER", "true")
    assert not client.get("/api/admin/config").json()["local"]
    assert client.put(URL, headers=AUTH, json=page).status_code == 503


def test_failed_logins_persist_across_requests(monkeypatch):
    from access import digest, id_token

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "club-client")
    monkeypatch.setenv("SUPER_ADMIN_EMAIL", "owner@gmail.com")
    calls = []

    def reject(*args, **kwargs):
        calls.append(1)
        raise ValueError()

    monkeypatch.setattr(id_token, "verify_oauth2_token", reject)
    address = "192.0.2.42"
    other = "192.0.2.43"
    keys = [digest(address), digest(other)]
    with (
        psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as db,
        TestClient(app, client=(address, 5000)) as api,
        TestClient(app, client=(other, 5000)) as second,
    ):

        def attempt(client=api):
            return client.post(
                "/api/admin/login",
                json={"credential": "bad"},
                headers={"X-Forwarded-For": str(len(calls))},
            )

        try:
            for _ in range(10):
                assert attempt().status_code == 401
            blocked = attempt()
            assert blocked.status_code == 429
            assert 1 <= int(blocked.headers["Retry-After"]) <= 60
            assert len(calls) == 10
            assert attempt(second).status_code == 401
            db.execute(
                "UPDATE login_limits SET resets=now() WHERE client=%s", (keys[0],)
            )
            assert attempt().status_code == 401
        finally:
            db.execute("DELETE FROM login_limits WHERE client=ANY(%s)", (keys,))


def test_publish_finishes_transaction_before_sending_success(client):
    # The visitor can reload as soon as the editor receives the response.
    connection = app.dependency_overrides[database]()
    finished = False

    def transaction():
        nonlocal finished
        yield connection
        finished = True

    async def check_response(scope, receive, send):
        async def observe(message):
            if message["type"] == "http.response.start":
                assert finished
            await send(message)

        await app(scope, receive, observe)

    page = client.get(URL).json()
    app.dependency_overrides[database] = transaction
    with TestClient(check_response, client=("127.0.0.1", 5000)) as editor:
        assert editor.put(URL, json=page, headers=AUTH).status_code == 200
