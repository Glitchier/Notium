<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Notium project notes

- `/` is the public landing page and must stay static. The app starts at `/notes`.
- Landing page code lives in `components/landing/`. Keep the brand green for buttons, highlights and the product's own UI; backgrounds stay neutral, with no dot patterns. Every animation must be off under `prefers-reduced-motion`.
- The public URL and description for SEO are in `lib/site.ts`. Pages behind the login are `noindex`.
- The demo login is public and lives in `lib/demo.ts`. Keep it the same as `backend/app/demo.py`. New account-management endpoints must also be closed in the demo (`CLOSED_IN_DEMO`).
- Server data goes through the TanStack Query hooks in `features/`. Filtering, search and pagination (16 per page) happen in the backend.
- Development and production can share one database. Never run anything that deletes data without asking.
- Before finishing: `pnpm typecheck`, `pnpm lint` and `pnpm build` here, and `uv run pytest -q` in `backend/`.
