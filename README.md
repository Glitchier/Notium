# Notium

A note-taking app with an AI that knows your notes. Write in a rich editor, sketch on a whiteboard, then search by meaning or ask questions like *"what did I decide about the login flow?"* and get answers with links to the notes and boards they came from.

**[Open Notium](https://notium-notes.vercel.app)** and press **Try the demo** to look around without signing up. The demo account is shared, so don't write anything private in it.

Everything runs on free tiers: Vercel Hobby, MongoDB Atlas M0, the Gemini free API and Gmail SMTP.

<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python%203.13-009688?logo=fastapi&logoColor=white">
  <img alt="MongoDB Atlas" src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white">
  <img alt="Gemini" src="https://img.shields.io/badge/AI-Gemini-8E75B2?logo=googlegemini&logoColor=white">
</p>

## Features

**Landing page and demo**
- An animated landing page at `/` with small working demos of each note type; the app itself starts at `/notes`
- One-click demo account with 30 sample notes, 4 folders and 3 whiteboards
- Search and sharing basics: page titles, sitemap, `robots.txt`, structured data and a link preview image

**Accounts**
- Sign up with email and password (with email verification), Google or GitHub
- Forgot / reset password by email
- Settings: link or unlink Google/GitHub, see and sign out other devices
- Rate-limited auth endpoints

**Notes**
- **New note** asks *what kind*, Google Keep style: text, checklist, drawing (whiteboard) or picture
- A dedicated checklist editor (Enter for the next item, ticked items move to a collapsible group, drag to reorder), and pictures attached to any note
- Rich text editor (TipTap) that autosaves, with version history and restore
- Folders, favourites, archive, and a Bin that empties itself after 30 days
- Keyword search, a folder filter and sorting, with the state kept in the URL
- Pagination on every long list (notes, favourites, archive, bin, whiteboards, AI history)

**Whiteboard**
- Excalidraw boards that save as you draw, with thumbnails and full-screen mode

**AI (Gemini)**
- Improve writing, explain, summarize, translate, suggest a title
- Search by meaning: hybrid vector + keyword search
- **Ask your notes:** answers grounded in your notes *and* whiteboard text, with numbered sources
- Related notes, a daily usage meter with per-user and global limits, and an AI history page

## How it fits together

```
Browser ── https://your-app.vercel.app ──┐
                                         │  one domain, no CORS
            ┌────────────────────────────┴───────────────────────────┐
            │  /api/auth/*  → Next.js (Better Auth: login, sessions) │
            │  /api/*       → FastAPI (notes, boards, AI)            │
            │  everything else → Next.js pages                       │
            └──────────────┬──────────────────────────┬──────────────┘
                           │                          │
                 MongoDB Atlas (users, notes, boards, vectors)
                 Gmail SMTP (emails)            Gemini (AI)
```

- **Login:** Better Auth in Next.js issues a short-lived JWT (15 min). FastAPI checks it with Better Auth's public key from `/api/auth/jwks`, so the Python side never handles passwords or cookies.
- **AI search:** notes and boards are split into chunks and embedded with `gemini-embedding-001`, then stored in MongoDB with an Atlas Vector Search index. Changed items are re-embedded lazily, just before a search needs them, so there's no background job to pay for.
- **Deployment:** one Vercel project runs both apps as two *services* ([vercel.json](vercel.json)). Locally, `next.config.ts` forwards `/api/*` to FastAPI on port 8000, so the browser uses the same relative URLs everywhere.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query, Motion (landing page animations) |
| Auth | Better Auth (email/password, Google, GitHub) + JWT plugin |
| Backend | FastAPI, PyMongo async, Pydantic v2, managed with `uv` |
| Database | MongoDB Atlas M0, including Atlas Vector Search |
| AI | Gemini free tier via `google-genai` |
| Editor / board | TipTap v3, Excalidraw |
| Email | Gmail SMTP via Nodemailer |
| Hosting | Vercel Hobby (both apps, one domain) |
| Tests | pytest against a real MongoDB test database (46 tests) |

## Run it locally

**You need:** Node.js 20+ with [pnpm](https://pnpm.io), Python 3.13 with [uv](https://docs.astral.sh/uv/), and a free MongoDB Atlas cluster.

1. **Clone**
   ```bash
   git clone https://github.com/Glitchier/Notium.git
   cd Notium
   ```
2. **Environment files:** copy each example and fill it in. Every variable is explained inside.
   ```bash
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```
3. **Backend** (terminal 1)
   ```bash
   cd backend
   uv sync
   uv run python -m app.db            # create the database indexes (once)
   uv run fastapi dev app/main.py     # http://localhost:8000/api/docs
   ```
4. **Frontend** (terminal 2)
   ```bash
   cd frontend
   pnpm install
   pnpm dev                           # http://localhost:3000
   ```
5. **Optional sample data:** create the demo account behind the "Try the demo" button, or sign up and fill your own account.
   ```bash
   cd backend
   uv run python -m app.demo          # the shared demo account
   uv run python -m app.seed          # your own account (--remove takes the samples out again)
   ```

Search by meaning and "Ask your notes" also need the Atlas vector index `chunks_vector` on `notium.note_chunks` (768 dimensions, cosine, with `user_id` as a filter field).

## Commands

| Where | Command | What it does |
| --- | --- | --- |
| `frontend/` | `pnpm dev` | Dev server |
| `frontend/` | `pnpm build` / `pnpm start` | Production build / serve it |
| `frontend/` | `pnpm lint` / `pnpm typecheck` / `pnpm format` | ESLint / TypeScript / Prettier |
| `backend/` | `uv run fastapi dev app/main.py` | API with auto-reload |
| `backend/` | `uv run pytest -q` | Tests (uses `TEST_MONGODB_URI`, never the real database) |
| `backend/` | `uv run python -m app.db` | Create or update indexes |
| `backend/` | `uv run python -m app.seed [email] [--remove]` | Add or remove sample data |
| `backend/` | `uv run python -m app.demo` | Create the public demo account (the "Try the demo" button), or reset it to fresh sample data |

## Project structure

```
Notium/
├── vercel.json            two services (web + api) and the /api routing
├── frontend/              Next.js
│   ├── app/page.tsx       landing page (static); robots, sitemap and preview image sit beside it
│   ├── app/(auth)/        login, signup, forgot-password, reset-password
│   ├── app/(dashboard)/   notes, favourites, archive, bin, folders, whiteboard, AI, settings
│   ├── components/        feature components + components/ui (shadcn)
│   ├── features/          TanStack Query hooks, one file per area
│   └── lib/               auth (Better Auth), api client, email, site.ts (public URL for SEO), demo.ts (demo login and its limits)
└── backend/               FastAPI
    ├── app/               main, config, db (indexes), security (JWT), notes, folders, boards, seed, demo
    ├── app/ai/            Gemini provider, prompts, quotas, chunking, retrieval (vector + RRF), routes
    └── tests/
```

## The demo account

The login is public on purpose (`demo@notium.example` / `notium-demo`). Visitors can use notes, whiteboards and AI like anyone else, but the server refuses anything that manages the account: changing the password, linking a login, deleting the account, and listing or signing out other sessions.

- **Resetting it:** it doesn't reset itself. Run `uv run python -m app.demo` in `backend/` to bring back the sample data and sign everyone out.
- **Changing the password:** edit it in both `frontend/lib/demo.ts` and `backend/app/demo.py`, then run the reset and redeploy.
- **AI limits:** all demo visitors share one user's daily AI allowance (30 by default).

## Deploying

The app deploys as one Vercel project from the repo root. In short:

1. Create a production MongoDB user, allow network access from anywhere, and run `uv run python -m app.db` against the production database.
2. Import the GitHub repo in Vercel (root directory = repo root) and add the environment variables from both `.env.example` files, with `BETTER_AUTH_URL` and `AUTH_URL` set to your Vercel URL.
3. Add `https://<your-app>.vercel.app/api/auth/callback/google` and `/github` to the Google and GitHub OAuth apps.
4. Set `SITE_URL` in `frontend/lib/site.ts` to your URL (used for search engines and link previews).
5. Run `uv run python -m app.demo` against the production database, or the "Try the demo" button won't work.
6. Deploy, then test the demo and sign-up → email → notes → AI on the live URL.

In production, `/api/docs` is turned off and the app sends security headers (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Security notes

- Every note, folder, board and AI record is scoped to the signed-in user, and the tests check that user B gets 404 on user A's data (including vector search).
- Note HTML is sanitized on the server with `nh3`. The JWT algorithm is pinned and `exp`, `iss` and `aud` are checked.
- The demo account's limits are enforced on the server (a Better Auth hook in `frontend/lib/auth.ts`), not only hidden in the UI.
- `.env` files are gitignored; only the `.env.example` files are committed.

## License

Not licensed yet. All rights reserved by the author until a `LICENSE` file is added.
