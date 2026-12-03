"""Whiteboards: create/list/save/rename/delete, ownership, image stripping, size limit."""
from app import boards
from conftest import auth

RECT = {"id": "r1", "type": "rectangle", "x": 0, "y": 0, "width": 10, "height": 10, "version": 1}


def new_board(client, user="alice", **body):
    r = client.post("/api/boards", json=body, headers=auth(user))
    assert r.status_code == 201, r.text
    return r.json()


def test_board_lifecycle(client):
    b = new_board(client, title="  Plan  ")
    assert b["title"] == "Plan" and b["elements"] == []
    r = client.patch(f"/api/boards/{b['id']}", headers=auth(),
                     json={"elements": [RECT, {"id": "i1", "type": "image"}], "preview_svg": "<svg/>"})
    assert r.json()["elements"] == [RECT]  # images are stripped
    assert client.patch(f"/api/boards/{b['id']}", json={"title": "Renamed"}, headers=auth()).json()["elements"] == [RECT]
    listed = client.get("/api/boards", headers=auth()).json()["items"]
    assert [(x["title"], x["preview_svg"], x["element_count"]) for x in listed] == [("Renamed", "<svg/>", 1)]
    before = listed[0]["updated_at"]
    client.patch(f"/api/boards/{b['id']}", json={"preview_svg": "<svg>2</svg>"}, headers=auth())
    assert client.get("/api/boards", headers=auth()).json()["items"][0]["updated_at"] == before  # thumbnail isn't an edit
    assert "elements" not in listed[0]  # the list stays light
    assert client.delete(f"/api/boards/{b['id']}", headers=auth()).status_code == 204
    assert client.get(f"/api/boards/{b['id']}", headers=auth()).status_code == 404


def test_board_ownership(client):
    b = new_board(client, "alice", title="mine")
    for method in ("get", "patch", "delete"):
        kwargs = {"json": {"title": "hacked"}} if method == "patch" else {}
        assert getattr(client, method)(f"/api/boards/{b['id']}", headers=auth("bob"), **kwargs).status_code == 404
    assert client.get("/api/boards", headers=auth("bob")).json() == {"items": [], "total": 0}
    assert client.get(f"/api/boards/{b['id']}", headers=auth("alice")).json()["title"] == "mine"


def test_board_too_large(client, monkeypatch):
    monkeypatch.setattr(boards, "MAX_SCENE_BYTES", 50)
    b = new_board(client)
    r = client.patch(f"/api/boards/{b['id']}", json={"elements": [RECT, RECT]}, headers=auth())
    assert r.status_code == 413


def test_board_pages(client):
    for i in range(3):
        new_board(client, "pager", title=f"b{i}")
    first = client.get("/api/boards?page=1&page_size=2", headers=auth("pager")).json()
    second = client.get("/api/boards?page=2&page_size=2", headers=auth("pager")).json()
    assert first["total"] == second["total"] == 3
    assert [b["title"] for b in first["items"] + second["items"]] == ["b2", "b1", "b0"]  # newest first, no repeats
