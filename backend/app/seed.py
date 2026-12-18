"""Fill an account with sample folders and notes.

    uv run python -m app.seed                  # the only user, or lists users to pick from
    uv run python -m app.seed you@example.com  # a specific user
    uv run python -m app.seed you@example.com --remove

Safe to re-run: seeded docs carry `seed: True` and are replaced each time. Your own notes are never touched.
"""
import asyncio
import random
import sys
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.config import settings
from app.db import connect
from app.notes import clean

FOLDERS = ["Work", "Study", "Personal", "Recipes"]

# (folder, title, tags (unused since tags were removed), favorite, archived, trashed, days_ago, body)
# body: HTML for a text note, or a list of lines for a checklist ("x " in front = ticked)
NOTES = [
    ("Work", "Q1 product roadmap", ["planning", "product"], True, False, False, 1,
     "<h2>Goals</h2><ul><li>Ship AI search to everyone</li><li>Cut page load under 1s</li>"
     "<li>Mobile-friendly editor</li></ul><p>Review with the team every <strong>Monday</strong>.</p>"),
    ("Work", "Standup notes: Tuesday", ["meetings"], False, False, False, 2,
     "<p><strong>Yesterday:</strong> fixed the login redirect loop.</p>"
     "<p><strong>Today:</strong> autosave and version history.</p><p><strong>Blockers:</strong> none.</p>"),
    ("Work", "Interview questions for backend role", ["hiring"], False, False, False, 6,
     "<ol><li>How would you design rate limiting across many servers?</li>"
     "<li>Explain database indexes to a beginner.</li><li>What happens when a JWT expires?</li></ol>"),
    ("Study", "How JWT authentication works", ["security", "web"], True, False, False, 3,
     "<p>A <strong>JSON Web Token</strong> has three parts: header, payload and signature.</p>"
     "<p>The server signs it with a private key; anyone with the public key (JWKS) can verify it.</p>"
     "<blockquote>Always pin the algorithm and check exp, iss and aud.</blockquote>"),
    ("Study", "MongoDB indexes cheat sheet", ["database", "mongodb"], False, False, False, 4,
     "<ul><li><code>create_index('user_id')</code>: single field</li>"
     "<li>Compound indexes follow the ESR rule: Equality, Sort, Range</li>"
     "<li>TTL indexes delete documents automatically after a time</li>"
     "<li>Text indexes power keyword search</li></ul>"),
    ("Study", "React hooks summary", ["react", "frontend"], False, False, False, 8,
     "<p><code>useState</code> holds values, <code>useEffect</code> syncs with the outside world, "
     "<code>useMemo</code> caches expensive results, <code>useRef</code> keeps a value without re-rendering.</p>"),
    ("Study", "Photosynthesis basics", ["biology"], False, False, False, 12,
     "<p>Plants turn sunlight, water and carbon dioxide into glucose and oxygen.</p>"
     "<p>It happens in the chloroplasts, using the green pigment chlorophyll.</p>"),
    ("Personal", "Books to read this year", ["reading"], True, False, False, 5,
     ["x Atomic Habits", "Deep Work", "The Pragmatic Programmer", "Designing Data-Intensive Applications"]),
    ("Personal", "Trip to the mountains: packing list", ["travel"], False, False, False, 9,
     ["x Warm jacket and gloves", "x Power bank", "First-aid kit", "Water bottle", "Snacks"]),
    ("Personal", "Workout plan", ["health", "fitness"], False, False, False, 15,
     "<p><strong>Mon/Thu:</strong> upper body. <strong>Tue/Fri:</strong> lower body. "
     "<strong>Wed:</strong> 30 min run. Weekends: rest or a long walk.</p>"),
    ("Recipes", "Masala chai", ["cooking", "drinks"], True, False, False, 7,
     "<ol><li>Boil water with crushed ginger and cardamom</li><li>Add tea leaves, simmer 2 minutes</li>"
     "<li>Add milk and sugar, bring to a boil</li><li>Strain and serve hot</li></ol>"),
    ("Recipes", "Quick pasta for two", ["cooking"], False, False, False, 11,
     "<p>Cook 200 g pasta. Fry garlic in olive oil, add chopped tomatoes and chilli flakes, "
     "toss with the pasta and finish with cheese and basil.</p>"),
    (None, "Ideas for side projects", ["ideas"], False, False, False, 0,
     "<ul><li>A habit tracker with streaks</li><li>Expense splitter for friends</li>"
     "<li>A CLI that summarises git history</li></ul>"),
    (None, "Wi-Fi setup at home (old)", ["home"], False, True, False, 40,
     "<p>Router admin page is at 192.168.1.1. Changed the channel to reduce interference.</p>"),
    ("Work", "Old meeting notes from last year", ["meetings"], False, True, False, 60,
     "<p>Decided to move from REST polling to webhooks. Owners: backend team.</p>"),
    (None, "Draft I don't need anymore", [], False, False, True, 3,
     "<p>This note is in the Bin. Restore it or delete it forever.</p>"),
    # Enough extra notes that All Notes spills onto a second page (16 per page).
    ("Work", "Sprint retro: what went well", ["meetings"], False, False, False, 13,
     "<ul><li>Shipped search on time</li><li>Fewer bugs reported</li></ul><p>Next: write tests earlier.</p>"),
    ("Work", "API naming conventions", ["backend"], False, False, False, 16,
     "<p>Use plural nouns (<code>/notes</code>), kebab-case paths and snake_case JSON fields.</p>"),
    ("Work", "Release checklist", ["planning"], False, False, False, 18,
     ["x Run tests", "x Check the build", "Update the changelog", "Deploy"]),
    ("Study", "Big O notation in one page", ["algorithms"], False, False, False, 14,
     "<p>O(1) constant, O(log n) binary search, O(n) one loop, O(n log n) good sorting, O(n²) nested loops.</p>"),
    ("Study", "HTTP status codes to remember", ["web"], False, False, False, 17,
     "<ul><li>200 OK</li><li>201 Created</li><li>401 not signed in</li><li>403 not allowed</li>"
     "<li>404 not found</li><li>429 too many requests</li></ul>"),
    ("Study", "Git commands I keep forgetting", ["git"], False, False, False, 19,
     "<p><code>git stash</code>, <code>git log --oneline</code>, <code>git restore --staged file</code>.</p>"),
    ("Study", "The water cycle", ["science"], False, False, False, 21,
     "<p>Evaporation, condensation, precipitation and collection, over and over.</p>"),
    ("Personal", "Gift ideas", ["family"], False, False, False, 20,
     ["Mom: a plant", "x Dad: a good book", "Sis: headphones"]),
    ("Personal", "Monthly budget", ["money"], False, False, False, 22,
     "<p>Rent 40%, food 20%, savings 20%, everything else 20%.</p>"),
    ("Personal", "Movies to watch", ["fun"], False, False, False, 24,
     "<ul><li>Interstellar</li><li>Spirited Away</li><li>The Social Network</li></ul>"),
    ("Recipes", "Overnight oats", ["cooking", "breakfast"], False, False, False, 23,
     "<p>Half a cup of oats, half a cup of milk, a spoon of yoghurt, honey and fruit. Fridge overnight.</p>"),
    ("Recipes", "Dal tadka", ["cooking"], False, False, False, 26,
     "<p>Boil toor dal with turmeric. Temper ghee with cumin, garlic, chilli and tomato; pour over the dal.</p>"),
    (None, "Phone numbers to save", ["home"], False, False, False, 25,
     "<p>Plumber, electrician and the building office. Ask the neighbours for recommendations.</p>"),
    (None, "Quotes I like", ["inspiration"], False, False, False, 28,
     "<blockquote>Simple things should be simple, complex things should be possible.</blockquote>"),
]


# --- demo whiteboards: real Excalidraw shapes ----------------------------------

def _el(kind: str, x: float, y: float, w: float, h: float, **extra) -> dict:
    """The fields every Excalidraw element has. The browser fills in anything else when it loads."""
    return {
        "id": uuid4().hex[:20], "type": kind, "x": x, "y": y, "width": w, "height": h, "angle": 0,
        "strokeColor": "#1e1e1e", "backgroundColor": "transparent", "fillStyle": "solid",
        "strokeWidth": 2, "strokeStyle": "solid", "roughness": 1, "opacity": 100, "groupIds": [],
        "frameId": None, "roundness": None, "seed": random.randint(1, 2**31), "version": 1,
        "versionNonce": random.randint(1, 2**31), "index": None, "isDeleted": False,
        "boundElements": [], "updated": 1, "link": None, "locked": False,
    } | extra


def _text(label: str, size: int = 20, container: dict | None = None, x: float = 0, y: float = 0) -> dict:
    lines = label.split("\n")
    w, h = max(map(len, lines)) * size * 0.55, len(lines) * size * 1.25  # close enough; the browser re-measures
    if container:  # centre it in its shape
        x, y = container["x"] + (container["width"] - w) / 2, container["y"] + (container["height"] - h) / 2
        container["boundElements"].append({"id": None, "type": "text"})
    t = _el("text", x, y, w, h, text=label, originalText=label, fontSize=size, fontFamily=5,
            textAlign="center", verticalAlign="middle", containerId=container["id"] if container else None,
            autoResize=True, lineHeight=1.25)
    if container:
        container["boundElements"][-1]["id"] = t["id"]
    return t


def _shape(kind: str, x: float, y: float, w: float, h: float, label: str, color: str,
           size: int = 20) -> list[dict]:
    s = _el(kind, x, y, w, h, backgroundColor=color,
            roundness={"type": 3} if kind == "rectangle" else {"type": 2})
    return [s, _text(label, size, s)]


def _edge(el: dict, side: str) -> tuple[float, float]:
    x, y, w, h = el["x"], el["y"], el["width"], el["height"]
    return {"left": (x - 6, y + h / 2), "right": (x + w + 6, y + h / 2),
            "top": (x + w / 2, y - 6), "bottom": (x + w / 2, y + h + 6)}[side]


def _arrow(a: list[dict], a_side: str, b: list[dict], b_side: str, label: str = "",
           head: str | None = "arrow") -> list[dict]:
    (x1, y1), (x2, y2) = _edge(a[0], a_side), _edge(b[0], b_side)
    arrow = _el("arrow", x1, y1, abs(x2 - x1), abs(y2 - y1), roundness={"type": 2},
                points=[[0, 0], [x2 - x1, y2 - y1]], lastCommittedPoint=None, elbowed=False,
                startBinding={"elementId": a[0]["id"], "focus": 0, "gap": 6},
                endBinding={"elementId": b[0]["id"], "focus": 0, "gap": 6},
                startArrowhead=None, endArrowhead=head)
    for shape in (a[0], b[0]):
        shape["boundElements"].append({"id": arrow["id"], "type": "arrow"})
    out = [arrow]
    if label:
        t = _text(label, 16, x=(x1 + x2) / 2, y=(y1 + y2) / 2)
        t["x"] -= t["width"] / 2
        t["y"] -= t["height"] / 2
        t["containerId"] = arrow["id"]
        arrow["boundElements"].append({"id": t["id"], "type": "text"})
        out.append(t)
    return out


def _architecture() -> list[dict]:
    browser = _shape("rectangle", 0, 160, 200, 90, "Browser\n(React pages)", "#a5d8ff")
    nextjs = _shape("rectangle", 320, 160, 220, 90, "Next.js\nUI + Better Auth", "#b2f2bb")
    api = _shape("rectangle", 660, 160, 220, 90, "FastAPI\nnotes · boards · AI", "#ffec99")
    gemini = _shape("rectangle", 1000, 160, 200, 90, "Google Gemini", "#ffc9c9")
    mongo = _shape("ellipse", 480, 390, 240, 110, "MongoDB Atlas", "#d0bfff")
    title = _text("How Notium works", 32, x=420, y=60)
    return [title, *browser, *nextjs, *api, *gemini, *mongo,
            *_arrow(browser, "right", nextjs, "left", "/api/*"),
            *_arrow(nextjs, "right", api, "left", "JWT"),
            *_arrow(api, "right", gemini, "left", "AI"),
            *_arrow(nextjs, "bottom", mongo, "top", "users"),
            *_arrow(api, "bottom", mongo, "right", "notes")]


def _roadmap() -> list[dict]:
    goals = _shape("ellipse", 360, 240, 240, 120, "Q1 Goals", "#ffd8a8", 28)
    stickies = [_shape("rectangle", x, y, 200, 110, label, "#fff3bf")
                for x, y, label in [(40, 40, "Ship AI search\nto everyone"), (720, 40, "Page load\nunder 1s"),
                                    (40, 470, "Mobile-friendly\neditor"), (720, 470, "Review every\nMonday")]]
    sides = [("left", "right"), ("right", "left"), ("left", "right"), ("right", "left")]
    links = [e for sticky, (g, s) in zip(stickies, sides) for e in _arrow(goals, g, sticky, s, head=None)]
    return [*goals, *[e for st in stickies for e in st], *links]


def _login_flow() -> list[dict]:
    start = _shape("ellipse", 200, 0, 200, 80, "Open Notium", "#b2f2bb")
    form = _shape("rectangle", 190, 150, 220, 90, "Enter email\n& password", "#e9ecef")
    check = _shape("diamond", 200, 310, 200, 140, "Valid?", "#ffec99")
    done = _shape("rectangle", 190, 540, 220, 90, "Open your notes", "#a5d8ff")
    error = _shape("rectangle", 520, 335, 200, 90, "Show error", "#ffc9c9")
    return [*start, *form, *check, *done, *error,
            *_arrow(start, "bottom", form, "top"),
            *_arrow(form, "bottom", check, "top"),
            *_arrow(check, "bottom", done, "top", "yes"),
            *_arrow(check, "right", error, "left", "no"),
            *_arrow(error, "top", form, "right", "try again")]


BOARDS = [("How Notium works", _architecture, 1), ("Q1 roadmap brainstorm", _roadmap, 4),
          ("Login flow", _login_flow, 8)]


def note_body(body: str | list[str]) -> dict:
    if isinstance(body, str):
        return clean({"kind": "text", "content_html": body})
    return clean({"kind": "checklist", "items": [
        {"id": uuid4().hex[:8], "text": line.removeprefix("x "), "checked": line.startswith("x "), "indent": False}
        for line in body]})


async def main(args: list[str]) -> None:
    client = connect(settings.mongodb_uri)
    db = client.get_default_database()
    try:
        emails = [a for a in args if not a.startswith("--")]
        users = [u async for u in db.user.find({}, {"email": 1})]
        if emails:
            users = [u for u in users if u["email"] == emails[0]]
        if len(users) != 1:
            all_emails = [u["email"] async for u in db.user.find({}, {"email": 1})]
            print("Pick a user: uv run python -m app.seed <email>\nUsers:", *all_emails, sep="\n  ")
            return
        user_id = str(users[0]["_id"])

        old_ids = [n["_id"] async for n in db.notes.find({"user_id": user_id, "seed": True}, {"_id": 1})]
        for coll in (db.note_versions, db.note_chunks):
            await coll.delete_many({"note_id": {"$in": old_ids}})
        await db.notes.delete_many({"user_id": user_id, "seed": True})
        await db.folders.delete_many({"user_id": user_id, "seed": True})
        old_boards = [b["_id"] async for b in db.boards.find({"user_id": user_id, "seed": True}, {"_id": 1})]
        await db.note_chunks.delete_many({"board_id": {"$in": old_boards}})
        removed_boards = (await db.boards.delete_many({"user_id": user_id, "seed": True})).deleted_count
        if "--remove" in args:
            print(f"Removed {len(old_ids)} sample notes and {removed_boards} sample boards.")
            return

        now = datetime.now(UTC)
        folder_ids = {}
        for name in FOLDERS:
            existing = await db.folders.find_one({"user_id": user_id, "name": name})
            if existing:  # you already have a folder with this name: reuse it, don't touch it
                folder_ids[name] = existing["_id"]
            else:
                r = await db.folders.insert_one({"user_id": user_id, "name": name, "created_at": now, "seed": True})
                folder_ids[name] = r.inserted_id

        for folder, title, _tags, fav, archived, trashed, days, body in NOTES:
            t = now - timedelta(days=days, hours=len(title) % 7)
            r = await db.notes.insert_one(note_body(body) | {
                "user_id": user_id, "title": title, "images": [],
                "folder_id": folder_ids.get(folder), "is_favorite": fav,
                "is_archived": archived, "deleted_at": now if trashed else None,
                "needs_embedding": not trashed, "created_at": t, "updated_at": t, "seed": True,
            })
            if title == "Q1 product roadmap":  # one note with history, to try "Version history"
                for i, old in enumerate(["<p>Goals: AI search.</p>", "<h2>Goals</h2><ul><li>Ship AI search</li></ul>"]):
                    await db.note_versions.insert_one({
                        "note_id": r.inserted_id, "user_id": user_id, "title": title,
                        "content_html": old, "created_at": t - timedelta(days=2 - i)})

        for title, draw, days in BOARDS:
            t = now - timedelta(days=days)
            # No thumbnail: the Whiteboard page draws one in the browser the first time it lists the board.
            await db.boards.insert_one({"user_id": user_id, "title": title, "elements": draw(), "background": "",
                                        "preview_svg": "", "needs_embedding": True,
                                        "created_at": t, "updated_at": t, "seed": True})

        print(f"Added {len(NOTES)} sample notes, {len(FOLDERS)} folders and {len(BOARDS)} whiteboards "
              f"for {users[0]['email']}.")
    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1:]))
