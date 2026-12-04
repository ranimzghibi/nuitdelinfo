# Ocean Pulse — Surf. Connect. Protect.

Ocean Pulse is a community platform that turns every ocean experience into an action for the ocean. Surfers log their sessions and what they see on the coast; groups run beach cleanups, awareness days and community surf days; groups challenge each other on verified actions; and everyone sees the collective impact.

Built for the Nuit de l'Info 2026 with three challenges integrated in one product:

| Challenge | Where | Guide |
|---|---|---|
| **Surfrider** — surf activity & exposure, environmental observations | `/surf`, `/reports`, `/explore`, CSV exports | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| **CGI** — casino mechanic + AI, no real money | `/quest` (Ocean Quest) | [docs/JURY_GUIDE.md](docs/JURY_GUIDE.md) |
| **Decathlon** — chameleon product description | `/gear` (Smart Gear) | [docs/adr/0007-smart-gear-data-source.md](docs/adr/0007-smart-gear-data-source.md) |

The 3–5 minute jury walkthrough is in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

## Quick start

Requirements: **Node.js ≥ 20.18** and npm. No database, Docker or API key needed.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. On first start the app creates its embedded Postgres database in `.data/`, applies the migrations and seeds fictional demo data. Sign in with a demo account (one click on the sign-in page):

| Account | Role in the demo |
|---|---|
| `lina@oceanpulse.demo` | Owner · Hammamet Ocean Guardians |
| `youssef@oceanpulse.demo` | Organizer · Hammamet Ocean Guardians |
| `amira@oceanpulse.demo` | Member · Hammamet Ocean Guardians, Sousse Blue Wave |
| `marc@oceanpulse.demo` | Owner · Basque Coast Riders (gear level: expert) |
| `ines@oceanpulse.demo` | Organizer · Basque Coast Riders |
| `sami@oceanpulse.demo` | Owner · Sousse Blue Wave |

Password for all demo accounts: **`oceanpulse`**. All seeded content is fictional and badged “Demo data” in the UI.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server on :3000 (migrates and seeds on first run) |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit + integration tests (Vitest; integration tests run real SQL on an in-memory PGlite) |
| `npm run test:e2e` | Playwright browser flows against a **production** server on :3100 with a fresh `.data-e2e` — run `npm run build` first, and `npx playwright install chromium` once |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route type generation + `tsc --noEmit` |
| `npm run db:reset` | Deletes `.data/` (stop `npm run dev` first); the next start re-seeds |
| `npm run db:generate` | Generate a SQL migration from the Drizzle schema |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` (external Postgres / Supabase) |

Quality gate used for every commit: `npm run typecheck && npm run lint && npm test && npm run build`.

## Configuration

Copy `.env.example` to `.env.local`. Everything is optional:

- **AI** — set `ANTHROPIC_API_KEY` to enable Claude (`AI_MODEL`, default `claude-opus-5-5`). Without it, each AI feature returns its deterministic rules-based result, and the UI says “Rules-based”.
- **External Postgres / Supabase** — set `DATABASE_URL`, run `npm run db:migrate`, then apply `supabase/rls.sql`. Auth stays the app's own (see [ADR 0003](docs/adr/0003-auth-and-authorization.md)).
- `DATA_DIR`, `SEED_DEMO_DATA`, `SESSION_TTL_DAYS`, `EXPORT_PSEUDONYM_SALT` — see `.env.example`.

## What's inside

- **Campaigns** — guided Campaign Studio (5 types, safety framework for physical actions, preview), immersive campaign pages, join/leave/share, organizer tools (attendance, updates), impact reports declared by one organizer and **verified by a second one**, community feed.
- **Groups** — public or invite-only, Owner / Organizer / Member roles, invite links, ownership transfer.
- **Challenges** — Beach Guardians, Plastic Awareness, Ocean Explorer, Community Impact; scored only on verified data; results frozen at the end date with a collective-impact summary.
- **Surfrider data** — session tracker (spot, times, hh:mm duration, attendance by activity and boat type, products used), environmental observations with map, photo, hazard guidance and community confirmation, Explore dashboard, anonymised CSV exports.
- **Gamification** — validated points ledger, levels, five badges, weekly leaderboards, notifications. Points require a second person for anything valuable; declared kilos earn nothing.
- **Smart Gear** — Decathlon JSON → facts with provenance → layout chosen by product complexity and reader level (Beginner / Intermediate / Expert), size matrix parsed from the data, compare view, AI rewrite with a no-invented-numbers guard.
- **Ocean Quest** — Mission Wheel with personalised, visible odds (3D mission table, SVG fallback); Mystery Cards (sourced facts, tilt and 3D flip) picked by an AI Quest Oracle; Community Jackpot ring. No money, no bets, no points lost.
- **Design** — “Swell Editorial”: a daylight surf hero where the wave and surfer pass in front of a giant word, a scroll-driven foam wipe, editorial story cards and full-bleed licensed photography on every page (see `spec/SPEC-reference-redesign.md`; photo credits at `/credits`).
- **AI engine** — Campaign Assistant, Challenge Generator, Smart Description, Ocean Insights, Quest Oracle; each with schema validation, a grounding guard, caching, rate limiting and a rules fallback.

## Architecture

Next.js 16 (App Router, Cache Components / Partial Prerendering), React 19, TypeScript strict, Tailwind CSS 4, Drizzle ORM on Postgres (PGlite locally), Zod, Motion, React Three Fiber, Leaflet + OpenStreetMap, Anthropic SDK.

```
src/app/            routes: (marketing) landing, (auth), (app) product pages, api/ (uploads, exports, health)
src/features/<x>/   domain/ (pure rules) · server/ (service, queries, actions) · components/ · schema.ts (Zod)
src/services/ai/    provider port, Claude adapter, runner, guard, modules/
src/lib/            db (schema, client, seed), auth, errors, actions, csv, rate-limit
data/catalog/       Decathlon product JSON (source of truth for Smart Gear)
drizzle/            SQL migrations · supabase/rls.sql
e2e/                Playwright flows · spec/ and tasks/ the approved spec and plan
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the decision records in [docs/adr/](docs/adr/).

## Testing

- `npm test` — 134 unit and integration tests: scoring and badge rules, odds, size-matrix parsing on the real Decathlon files, AI guards and fallbacks, and services on real SQL (authorization, capacity, two-person verification, frozen results, seed integrity).
- `npm run test:e2e` — the 11 essential flows from the brief (sign-up, sign-in, create campaign, join, create group, launch challenge, record and verify results, report, session, Smart Description, Ocean Quest), the demo scenes, axe accessibility checks (WCAG 2.2 A/AA) on 10 pages, and phone-width overflow checks.

## Deployment

The app is a standard Next.js server. For a single instance (e.g. a VM or container), `npm run build && npm start` with a persistent `DATA_DIR` works as is (PGlite is single-process). For several instances, use `DATABASE_URL` (Supabase or any Postgres) and replace the in-memory rate limiter with a shared store ([ADR 0004](docs/adr/0004-rate-limiting.md)). Keep `ANTHROPIC_API_KEY` server-side only.

## Data honesty

- Community observations are **visual reports**, never presented as water-quality analyses.
- Campaign results are shown as **declared** or **verified**, never added together.
- Product facts come only from the Decathlon data; missing data is shown as missing.
- Mystery Card facts carry a named source; AI output is checked so it cannot add figures that are not in its inputs.
