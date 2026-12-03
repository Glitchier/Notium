"""Guide 04: sanitizing, partial updates, ownership on every write, IDOR, trash, versions, search."""
from app.sanitize import clean_html, html_to_text
from conftest import auth


def new_note(client, user="alice", **body):
    r = client.post("/api/notes", json=body, headers=auth(user))
    assert r.status_code == 201, r.text
    return r.json()


def test_html_is_sanitized_on_write(client):
    note = new_note(client, title="x", content_html='<p onclick="steal()">Hi<script>alert(1)</script></p>')
    assert "script" not in note["content_html"] and "onclick" not in note["content_html"]
    assert note["snippet"] == "Hi"


def test_patch_partial_update_and_tags(client):
    note = new_note(client, title="Draft", content_html="<p>a</p>")
    r = client.patch(f"/api/notes/{note['id']}", json={"tags": ["Work", " work ", "Ideas"]}, headers=auth())
    assert r.json()["tags"] == ["ideas", "work"]
    assert r.json()["title"] == "Draft"  # untouched: it wasn't sent
    r = client.patch(f"/api/notes/{note['id']}", json={"title": None}, headers=auth())
    assert r.json()["title"] == "Draft"  # null is ignored for title


def test_ownership_on_every_write(client):
    note = new_note(client, "alice", title="mine")
    for method, path in [("patch", ""), ("delete", ""), ("post", "/restore"), ("get", "/versions")]:
        kwargs = {"json": {"title": "hacked"}} if method == "patch" else {}
        r = getattr(client, method)(f"/api/notes/{note['id']}{path}", headers=auth("bob"), **kwargs)
        assert r.status_code == 404, (method, path)
    assert client.get(f"/api/notes/{note['id']}", headers=auth("alice")).json()["title"] == "mine"


def test_folder_idor_is_blocked(client):
    alices = client.post("/api/folders", json={"name": "Private"}, headers=auth("alice")).json()
    bobs_note = new_note(client, "bob", title="b")
    r = client.patch(f"/api/notes/{bobs_note['id']}", json={"folder_id": alices["id"]}, headers=auth("bob"))
    assert r.status_code == 404
    assert client.post("/api/folders", json={"name": "Private"}, headers=auth("alice")).status_code == 409


def test_folders_list_rename_delete(client):
    a = client.post("/api/folders", json={"name": "  Work "}, headers=auth("folks")).json()
    client.post("/api/folders", json={"name": "Archive"}, headers=auth("folks"))
    assert a["name"] == "Work"  # trimmed
    assert [f["name"] for f in client.get("/api/folders", headers=auth("folks")).json()] == ["Archive", "Work"]
    assert client.get("/api/folders", headers=auth("stranger")).json() == []
    assert client.post("/api/folders", json={"name": "   "}, headers=auth("folks")).status_code == 422
    # rename: duplicate → 409, someone else's → 404
    assert client.patch(f"/api/folders/{a['id']}", json={"name": "Archive"}, headers=auth("folks")).status_code == 409
    assert client.patch(f"/api/folders/{a['id']}", json={"name": "X"}, headers=auth("stranger")).status_code == 404
    assert client.patch(f"/api/folders/{a['id']}", json={"name": "Jobs"}, headers=auth("folks")).json()["name"] == "Jobs"
    # delete: notes inside move to the root, not deleted
    note = new_note(client, "folks", title="in folder", folder_id=a["id"])
    assert client.delete(f"/api/folders/{a['id']}", headers=auth("stranger")).status_code == 404
    assert client.delete(f"/api/folders/{a['id']}", headers=auth("folks")).status_code == 204
    assert client.get(f"/api/notes/{note['id']}", headers=auth("folks")).json()["folder_id"] is None


def test_trash_restore_and_views(client):
    note = new_note(client, "trasher", title="t")
    assert client.delete(f"/api/notes/{note['id']}", headers=auth("trasher")).status_code == 204
    assert client.get("/api/notes", headers=auth("trasher")).json()["total"] == 0
    assert client.get("/api/notes?view=trash", headers=auth("trasher")).json()["total"] == 1
    assert client.delete(f"/api/notes/{note['id']}", headers=auth("trasher")).status_code == 404  # already trashed
    assert client.post(f"/api/notes/{note['id']}/restore", headers=auth("trasher")).status_code == 200
    assert client.get("/api/notes", headers=auth("trasher")).json()["total"] == 1
    # permanent delete only works from the trash
    assert client.delete(f"/api/notes/{note['id']}/permanent", headers=auth("trasher")).status_code == 404


def test_favorites_and_archive_views(client):
    note = new_note(client, "viewer", title="v")
    client.patch(f"/api/notes/{note['id']}", json={"is_favorite": True}, headers=auth("viewer"))
    assert client.get("/api/notes?view=favorites", headers=auth("viewer")).json()["total"] == 1
    client.patch(f"/api/notes/{note['id']}", json={"is_archived": True}, headers=auth("viewer"))
    assert client.get("/api/notes", headers=auth("viewer")).json()["total"] == 0  # archived: out of All
    assert client.get("/api/notes?view=archived", headers=auth("viewer")).json()["total"] == 1


def test_keyword_search_is_scoped(client):
    new_note(client, "alice", title="Kubernetes secrets", content_html="<p>cluster</p>")
    assert client.get("/api/notes?q=kubernetes", headers=auth("bob")).json()["total"] == 0
    assert client.get("/api/notes?q=kubernetes", headers=auth("alice")).json()["total"] == 1


def test_versions(client):
    note = new_note(client, "v", title="one", content_html="<p>first</p>")
    client.patch(f"/api/notes/{note['id']}", json={"title": "two"}, headers=auth("v"))
    versions = client.get(f"/api/notes/{note['id']}/versions", headers=auth("v")).json()
    assert [v["title"] for v in versions] == ["one"]
    r = client.post(f"/api/notes/{note['id']}/versions/{versions[0]['id']}/restore", headers=auth("v"))
    assert r.json()["title"] == "one"


def test_pagination_bounds(client):
    assert client.get("/api/notes?page_size=1000", headers=auth()).status_code == 422
    assert client.get("/api/notes?page=0", headers=auth()).status_code == 422


def test_tags_endpoint(client):
    new_note(client, "tagger", title="a", tags=["Zeta", "alpha"])
    assert client.get("/api/tags", headers=auth("tagger")).json() == ["alpha", "zeta"]


def test_sanitize_units():
    assert html_to_text(clean_html("<p>Tom &amp; Jerry</p><p>b</p>")) == "Tom & Jerry\nb"
    assert "javascript" not in clean_html('<a href="javascript:alert(1)">x</a>')


def test_list_pages_of_16_without_html(client):
    # its own user: the test database is only emptied once per run
    for i in range(17):
        new_note(client, "paula", title=f"n{i}", content_html="<p>body text</p>")
    first = client.get("/api/notes", headers=auth("paula")).json()
    assert len(first["items"]) == 16 and first["total"] == 17
    assert first["items"][0]["content_html"] == "" and first["items"][0]["snippet"] == "body text"
    second = client.get("/api/notes?page=2", headers=auth("paula")).json()["items"]
    assert len(second) == 1 and second[0]["id"] not in {n["id"] for n in first["items"]}
    note = client.get(f"/api/notes/{second[0]['id']}", headers=auth("paula")).json()
    assert note["content_html"] == "<p>body text</p>"  # opening a note still sends the full HTML
