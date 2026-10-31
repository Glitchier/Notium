# Notium

An AI-powered note-taking app — capture your thoughts, and let a model help you organize, search, and reason across them.

<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white">
  <img alt="Status" src="https://img.shields.io/badge/status-early%20development-orange">
</p>

---

## Project status

**Early development.** Notium is currently a UI foundation — the app shell, design system, and auth screens are in place, but the note-taking and AI features described below are not implemented yet. Treat the roadmap as intent, not as shipped functionality.

**What works today**

- Next.js 16 App Router setup on Turbopack, React 19, TypeScript in strict mode
- A full [shadcn/ui](https://ui.shadcn.com) component library (42 primitives) on Tailwind CSS v4
- Light / dark / system theming with a `d` keyboard shortcut to toggle
- Login and signup screens, including Google and GitHub buttons — **presentation only, not wired to any auth provider**
- A collapsible dashboard sidebar shell — still populated with placeholder navigation
- A theme-adaptive favicon that follows the OS colour scheme

**Not built yet**

- Notes: creating, editing, storing, or retrieving them
- Any AI capability — no model provider is integrated
- Authentication logic, sessions, or a user database
- API routes and the backend service

## Roadmap

- [x] Project scaffolding, design system, and theming
- [x] Auth screens (UI)
- [ ] Authentication and user sessions
- [ ] Notes CRUD with persistence
- [ ] Rich text editor
- [ ] AI: summarize, expand, and rewrite a note
- [ ] AI: semantic search across your notes
- [ ] AI: ask questions grounded in your own notes
- [ ] Tags, folders, and full-text search
- [ ] Backend service (`notium-backend`)

## Tech stack

| Layer      | Choice                                                        |
| ---------- | ------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Turbopack)                             |
| UI         | React 19, TypeScript (strict)                                  |
| Styling    | Tailwind CSS v4, CSS variables, `zinc` base colour             |
| Components | shadcn/ui (`radix-rhea` style), Radix UI, Base UI, Vaul        |
| Icons      | Tabler Icons                                                   |
| Theming    | next-themes (system default)                                   |
| Fonts      | Outfit (sans), Geist Mono (mono)                               |
| Toasts     | Sonner                                                         |
| Tooling    | ESLint, Prettier + `prettier-plugin-tailwindcss`, pnpm          |

## Getting started

**Prerequisites:** Node.js 20+ (developed on 22) and [pnpm](https://pnpm.io) 10+.

```bash
git clone https://github.com/Glitchier/Notium.git
cd Notium
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The auth screens live at `/login` and `/signup`.

No environment variables are required yet. Once a database and a model provider are added, they will go in a `.env.local` file (all `.env*` files are gitignored).

### Scripts

| Command          | Description                                  |
| ---------------- | -------------------------------------------- |
| `pnpm dev`       | Start the dev server                          |
| `pnpm build`     | Production build                              |
| `pnpm start`     | Serve the production build                    |
| `pnpm lint`      | Run ESLint                                    |
| `pnpm format`    | Format `.ts`/`.tsx` with Prettier             |
| `pnpm typecheck` | Type-check without emitting                   |

## Project structure

```
.
├── app/
│   ├── (auth)/              # login + signup, no app chrome
│   ├── (dashboard)/         # sidebar shell for the signed-in app
│   ├── globals.css          # Tailwind v4 theme + design tokens
│   ├── icon.svg             # theme-adaptive favicon
│   ├── favicon.ico          # raster fallback (Safari, legacy)
│   ├── apple-icon.png       # iOS home screen icon
│   └── layout.tsx           # fonts, ThemeProvider, TooltipProvider
├── components/
│   ├── AuthForms/           # login-form, signup-form
│   ├── ui/                  # shadcn/ui primitives
│   ├── app-sidebar.tsx      # sidebar + nav-* sections
│   └── theme-provider.tsx   # next-themes wrapper + `d` hotkey
├── hooks/
├── lib/                     # cn() and shared helpers
└── public/
```

Route groups (`(auth)`, `(dashboard)`) organize layouts without adding URL segments — `/login` and `/signup` render bare, while dashboard routes get the sidebar.

## Conventions

- **Imports** use the `@/` alias, which maps to the project root.
- **Formatting** is Prettier-enforced: no semicolons, double quotes, 2-space indent, 80 columns. Tailwind classes are sorted automatically.
- **Components** come from shadcn/ui. Add one with `pnpm dlx shadcn@latest add <component>`; it lands in `components/ui/`.
- **Theming** flows through the CSS variables in `app/globals.css`. Use semantic tokens (`bg-background`, `text-muted-foreground`) rather than hard-coded colours so both themes stay correct.
- **Next.js 16** changed a number of APIs and conventions. When in doubt, check `node_modules/next/dist/docs/` rather than relying on older guides.

## Contributing

The project is early enough that architecture is still in flux. If you'd like to help, open an issue to discuss the direction before starting on anything substantial.

## License

Not yet licensed. Until a `LICENSE` file is added, all rights are reserved by the author.
