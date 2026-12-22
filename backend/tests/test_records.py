import pytest

AUTH = {"Authorization": "Bearer " + "test-" * 8}
EVENT = {
    "starts_at": "2027-01-10T14:00+05:30",
    "ends_at": "2027-01-10T17:00+05:30",
    "venue": "AB1 lobby",
    "summary": "Build a ground station.",
    "registration_url": "https://example.org/register?id=1",
}
PROJECT = {
    "status": "Testing",
    "area": "Ground station",
    "summary": "Receives weather images.",
    "links": [{"label": "Code", "url": "https://example.org/code"}],
}
MEMBER = {"role": "President", "group": "executive"}


def publish(client, slug, items, details, **extra):
    page = client.get(f"/api/admin/pages/{slug}", headers=AUTH).json()
    page |= {"items": items, "details": details, "images": [], **extra}
    return client.put(f"/api/pages/{slug}", json=page, headers=AUTH)


@pytest.mark.parametrize(
    "slug,record", [("events", EVENT), ("projects", PROJECT), ("team", MEMBER)]
)
def test_records_round_trip(client, slug, record):
    saved = publish(client, slug, ["First", "Second"], [record, {}])
    assert saved.status_code == 200
    page = client.get(f"/api/pages/{slug}").json()
    assert page["items"] == ["First", "Second"]
    assert page["details"] == [record, {}]


def test_about_sections_keep_legacy_activities_and_hide_archived_goals(client):
    items = ["Activities", "First event", "Next project"]
    details = [
        {},
        {"kind": "achievement", "summary": "A campus event."},
        {"kind": "goal", "archived": True},
    ]
    saved = publish(client, "about", items, details)
    assert saved.is_success
    assert saved.json()["details"] == details
    public = client.get("/api/pages/about").json()
    assert public["items"] == items[:2]
    assert public["details"] == details[:2]
    assert publish(client, "about", [], []).is_success
    assert client.get("/api/pages/about").json()["items"] == []


def test_order_is_kept(client):
    details = [{"role": f"Role {i}"} for i in range(4)]
    assert publish(client, "team", list("abcd"), details).status_code == 200
    assert (
        publish(client, "team", list("dbca"), [details[i] for i in (3, 1, 2, 0)])
    ).status_code == 200
    page = client.get("/api/pages/team").json()
    assert page["items"] == list("dbca")
    assert [d["role"][-1] for d in page["details"]] == list("3120")


def test_archived_entries_stay_private_and_recoverable(client):
    hidden = {**EVENT, "archived": True}
    assert publish(client, "events", ["Old", "New"], [hidden, EVENT]).is_success
    public = client.get("/api/pages/events").json()
    assert public["items"] == ["New"]
    assert public["details"] == [EVENT]
    assert client.get("/api/admin/pages/events").status_code == 401
    full = client.get("/api/admin/pages/events", headers=AUTH).json()
    assert full["items"] == ["Old", "New"]
    assert full["details"][0]["archived"] is True
    # Publishing without details would silently restore or delete the entry.
    del full["details"]
    assert client.put("/api/pages/events", json=full, headers=AUTH).status_code == 422
    full["details"] = [EVENT, EVENT]
    assert client.put("/api/pages/events", json=full, headers=AUTH).is_success
    assert client.get("/api/pages/events").json()["items"] == ["Old", "New"]


def test_existing_text_needs_no_details(client):
    for slug in ("about", "events", "projects", "team"):
        assert publish(client, slug, ["Kept as written"], []).status_code == 200
        page = client.get(f"/api/pages/{slug}").json()
        assert (page["items"], page["details"]) == (["Kept as written"], [])


def test_times_are_stored_in_jaipur_time(client):
    record = {"starts_at": "2027-01-10T20:00:00Z", "ends_at": "2027-01-11"}
    assert publish(client, "events", ["Night watch"], [record]).is_success
    saved = client.get("/api/pages/events").json()["details"][0]
    assert saved["starts_at"] == "2027-01-11T01:30+05:30"
    assert saved["ends_at"] == "2027-01-11"


@pytest.mark.parametrize(
    "slug,record,field",
    [
        ("about", {"kind": "event"}, "kind"),
        ("about", {"kind": "goal", "summary": "x" * 1501}, "summary"),
        ("events", {"starts_at": "next Friday"}, "starts_at"),
        ("events", {"starts_at": "2027-02-30"}, "starts_at"),
        ("events", {"starts_at": "2027-01-10T14:00"}, "starts_at"),
        ("events", {"starts_at": "0001-01-01T00:00+14:00"}, "starts_at"),
        ("events", {"starts_at": 1799999999}, "starts_at"),
        ("events", {"ends_at": "2027-01-10"}, ""),
        ("events", {"starts_at": "2027-01-10", "ends_at": "2027-01-09"}, ""),
        ("events", {**EVENT, "ends_at": "2027-01-10T13:59+05:30"}, ""),
        ("events", {"registration_url": "javascript:alert(1)"}, "registration_url"),
        ("events", {"registration_url": "forms.example.org"}, "registration_url"),
        ("events", {"registration_url": "https://a@b.org"}, "registration_url"),
        ("events", {"status": "Testing"}, "status"),
        ("events", {"venue": " "}, "venue"),
        ("projects", {"status": "Launched"}, "status"),
        ("projects", {"links": [{"label": "Code"}]}, "links.0.url"),
        ("projects", {"links": [PROJECT["links"][0]] * 6}, "links"),
        ("team", {"group": "alumni"}, "group"),
        ("team", {"role": "x" * 121}, "role"),
        ("team", {"archived": "yes"}, "archived"),
    ],
)
def test_invalid_records_name_the_entry_and_field(
    client,
    slug,
    record,
    field,
):
    before = client.get(f"/api/admin/pages/{slug}", headers=AUTH).json()
    response = publish(client, slug, ["Fine", "Broken"], [{}, record])
    assert response.status_code == 422
    assert response.json()["detail"]["entry"] == 1
    assert response.json()["detail"]["field"] == field
    assert response.json()["detail"]["message"]
    assert client.get(f"/api/admin/pages/{slug}", headers=AUTH).json() == before


def test_details_belong_to_matching_collections(client):
    assert publish(client, "team", ["One", "Two"], [MEMBER]).status_code == 422
    assert publish(client, "about", ["One"], [{"role": "x"}]).status_code == 422
    assert client.get("/api/admin/pages/unknown", headers=AUTH).status_code == 404


def test_every_entry_can_be_deleted(client):
    assert publish(client, "projects", ["Only"], [PROJECT]).is_success
    page = client.get("/api/admin/pages/projects", headers=AUTH).json()
    page |= {"items": [], "images": []}
    # An old editor sends no details, so it cannot clear them by accident.
    without = {key: value for key, value in page.items() if key != "details"}
    url = "/api/pages/projects"
    assert client.put(url, json=without, headers=AUTH).status_code == 422
    assert client.put(url, json=page | {"details": []}, headers=AUTH).is_success
    assert client.get(url).json()["items"] == []
