# Implementation Plan: Ocean Pulse V1

Source spec: [spec/SPEC.md](../spec/SPEC.md) · Modules: [spec/capability-map.md](../spec/capability-map.md) · Tasks: [todo.md](todo.md)

## Overview

This plan builds Ocean Pulse as one Next.js 16 app at the workspace root, in four
milestones. Each milestone ends with a runnable, tested and committed app:

- **M1 Core** (P1): identity, groups, campaigns, impact, challenges.
- **M2 Surfrider** (P1): surf sessions, reports, dashboard.
- **M3 Challenges** (P2): AI engine, Smart Gear, Ocean Quest.
- **M4 Premium** (P3): landing 3D and motion, audits, docs, e2e.

If time runs out, cuts come from the end of M4, never from M1–M3 verification.

## Architecture Decisions

Each decision gets an ADR in `docs/adr/` during T33.

1. **Layering per feature:** `features/<module>/`
   - `components/` (UI only).
   - `server/queries.ts` (reads).
   - `server/service.ts` (business rules + authorization; takes `db` explicitly, so it is testable).
   - `server/actions.ts` (thin `"use server"` wrappers: parse with Zod, call the service, revalidate).
   - `schema.ts` (Zod).
   - `domain/*.ts` (pure functions: scoring, odds, parsing).
2. **Reads and writes:** Server Components read through `queries.ts`. Mutations go through Server Actions wrapped by `authedAction()`, which returns `{ ok, data } | { ok: false, error, fieldErrors }`. Route Handlers are used only for uploads, CSV export and image serving.
3. **DB:** Drizzle `pg-core` schema in `src/lib/db/schema/<domain>.ts`, with migrations generated into `drizzle/`.
   - `getDb()` returns a `globalThis` singleton (it survives HMR).
   - The driver is PGlite at `${DATA_DIR}/pglite` by default, or `postgres` when `DATABASE_URL` is set.
   - Migrations run on first `getDb()`. Every DB-backed route is dynamic, so `next build` never opens the DB.
4. **Auth:**
   - `users` holds credentials and is separate from `profiles`, so a later Supabase Auth swap maps `profiles.id = auth.users.id`.
   - Sessions: a 32-byte random token goes in the httpOnly cookie, and only its sha256 is stored. `getCurrentUser()` is wrapped in React `cache()`.
   - `proxy.ts` does an optimistic redirect when the cookie is missing. The real check happens in layouts and services.
5. **Gamification is the event sink:** other services call `gamification.record(tx, event)`. It writes the ledger, completes matching missions and evaluates badges, and it imports nothing from other features, so there are no cycles.
6. **Provenance as data:**
   - `is_demo` on seeded content.
   - `status` columns: `declared/verified` on impact reports; `unverified/community_confirmed/organizer_verified` on observations.
   - Points `pending/validated/rejected`.
   - The UI renders these through one `<ProvenanceBadge>`.
7. **AI:** `services/ai/run.ts` exposes `runAiTask({ module, input, schema, prompt, fallback })`.
   - Steps: rate-limit check → cache lookup (`ai_generations` by input hash) → provider call with a 15 s timeout and 1 retry → Zod validation → module guard (grounding) → store.
   - Any failure falls back to the rules-based result. The result carries `engine: "ai" | "rules"`.
8. **Smart Gear is deterministic first:** the adapter produces `ProductFacts`, each with `sourcePath`. Pure functions pick the layout from the complexity profile and the user level. AI only rewrites the prose of sections, and a guard rejects any number or unit absent from the facts.
9. **Ocean Quest odds are computed server-side.** Weights come from activity gaps, the draw uses `crypto.randomInt`, and the exact odds are returned to the UI and shown. Spins and draws are stored in `quest_draws` for the daily limits.
10. **Client-only heavy UI:**
    - Leaflet and R3F load via `next/dynamic({ ssr: false })` inside client wrappers.
    - The 3D only mounts when WebGL is present and reduced motion is off.
11. **No `product_categories` table:** the category comes from the Decathlon JSON `productNatureGroupLevel2`, kept as a column. A second table would duplicate source data.

## Data Model (Postgres via Drizzle)

All tables have `id uuid pk default gen_random_uuid()` unless a composite key is
noted. Content tables also have `created_at` and `updated_at`.

| Table | Key columns / constraints | Indexes |
|---|---|---|
| users | email (unique, lower), password_hash | unique(lower(email)) |
| auth_sessions | user_id → users, token_hash unique, expires_at | user_id |
| profiles | id = users.id, display_name, avatar (enum), home_spot_id → spots, gear_level (beginner/intermediate/expert) | — |
| spots | name, city, country, lat, lng, created_by? | unique(name, city) |
| groups | name, slug unique, description, visibility (public/private), invite_code unique, created_by | — |
| group_members | pk(group_id, user_id), role (owner/organizer/member) | partial unique(group_id) where role='owner' |
| campaigns | group_id, created_by, title, description, objective, type (5), spot_id, starts_at, duration_min, max_participants, goal_target, goal_unit, cover_image, status (draft/published/completed/cancelled), safety_ack_at, is_demo | (status, starts_at), group_id |
| campaign_participants | pk(campaign_id, user_id), status (registered/attended/no_show), attendance_marked_by | user_id |
| campaign_updates | campaign_id, author_id, kind (launch/preparation/update/result/photos/upcoming), body, image | (created_at desc), campaign_id |
| campaign_impact_reports | campaign_id unique, participants_present, bags, estimated_kg, waste_categories text[], before/after_image, comment, status (declared/verified), declared_by, verified_by, check(verified_by <> declared_by), is_demo | — |
| challenges | template (4), title, description, host_group_id, created_by, open_to_community, starts_at, ends_at, goal_target, status (upcoming/active/finished), results jsonb (frozen), is_demo | status |
| challenge_participants | pk(challenge_id, group_id), status (invited/accepted/declined), final_score, final_rank | group_id |
| surf_sessions | user_id, spot_id, session_date, start_time, end_time, duration_min, conditions (enum + note), people_estimate, activities text[], swimmers, practitioners, boats_fishing/leisure/sailing, products_used text[], check(end_time > start_time), is_demo | user_id, spot_id, session_date |
| environmental_reports | user_id, spot_id?, lat, lng, category (5), description, observed_at, photo, hazardous bool, status (3), is_demo | (observed_at), spot_id, category |
| report_confirmations | pk(report_id, user_id) | — |
| missions | code unique, category (5), title, description, trigger_event, points | — |
| user_missions | user_id, mission_id, status (active/completed), source (wheel/card/system), completed_at | partial unique(user_id, mission_id) where active |
| quest_draws | user_id, kind (wheel/card), payload jsonb | (user_id, created_at) |
| point_events | user_id, group_id?, source, ref_id, points, status (pending/validated/rejected) | unique(user_id, source, ref_id), (status, created_at) |
| badges | code pk, name, description, icon | — |
| user_badges | pk(user_id, badge_code), awarded_at | — |
| products | slug unique, name, brand, nature, category, source_file, data jsonb | — |
| notifications | user_id, kind, title, body, href, read_at | (user_id, read_at) |
| ai_generations | module, input_hash, engine, model, output jsonb, latency_ms | (module, input_hash) |

Authorization lives in services (tested). `supabase/rls.sql` enables RLS on every
table with no permissive policy for `anon`/`authenticated`, so only the server role
reads and writes.

## Route Map

The nav has 8 entries: Home, Explore, Campaigns, Groups, Challenges, Smart Gear,
Quest, Me. Ocean Quest gets its own entry because the CGI brief requires the
feature to be integrated and discoverable.

| Area | Routes |
|---|---|
| Public | `/` (landing), `/sign-in`, `/sign-up`, `/join/[code]`, themed `not-found` |
| Explore | `/explore` (map + dashboard + insights), `/reports/new`, `/reports/[id]`, `/surf` (log + list), `/surf/new` |
| Campaigns | `/campaigns` (upcoming + feed), `/campaigns/new` (studio), `/campaigns/[id]`, `/campaigns/[id]/manage`, `/campaigns/[id]/impact` |
| Groups | `/groups`, `/groups/new`, `/groups/[slug]` |
| Challenges | `/challenges`, `/challenges/new`, `/challenges/[id]` |
| Smart Gear | `/gear`, `/gear/[slug]`, `/gear/compare` |
| Quest | `/quest` (wheel, cards, jackpot) |
| Me | `/me` (profile, points, badges, missions, notifications, settings) |
| API | `POST /api/uploads`, `GET /api/uploads/[file]`, `GET /api/export/sessions.csv`, `GET /api/export/reports.csv` |

## Task List

The full detail is in [todo.md](todo.md).

### Phase 0: Foundation (M1)
- [x] T1 Scaffold + tooling + git
- [x] T2 DB spike: Drizzle + PGlite in Next dev **and** build (highest risk, done first)
- [x] T3 Errors, env, action wrapper, app shell, nav, 404

### Checkpoint A: Foundation
- [x] `typecheck`, `lint`, `test` and `build` are green; the app shell renders on mobile and desktop

### Phase 1: Identity and community (M1)
- [x] T4 Sign-up / sign-in / sign-out + sessions + rate limit
- [x] T5 Profile + seed framework (`db:seed`, `db:reset`) + demo users and spots
- [x] T6 Gamification core (ledger, levels, badges, notifications)
- [x] T7 Groups (create, roles, invite, join, transfer)

### Checkpoint B
- [x] Sign up → create group → invite link → second user joins works by hand; integration tests are green

### Phase 2: Campaigns (M1)
- [x] T8 Campaign service (create, publish, join, leave, capacity)
- [x] T9 Uploads (validated images)
- [x] T10 Campaign Studio (guided steps, preview, safety)
- [x] T11 Campaign detail page (map, progress, share, updates)
- [x] T12 Organizer tools (attendance → points, updates)
- [x] T13 Impact report (two-person verification)
- [x] T14 Campaign feed

### Checkpoint C
- [x] Create → join → attendance → impact declared → verified works end to end; points validated

### Phase 3: Challenges (M1)
- [x] T15 Challenge scoring domain (pure, tested)
- [x] T16 Challenge flows + leaderboard + frozen summary

### Checkpoint D: M1 shipped
- [x] Gate green; demo scenes 2–6 work; commit tagged `m1`

### Phase 4: Surfrider (M2)
- [x] T17 Surf session tracker
- [x] T18 Environmental reports + map + confirmations
- [x] T19 Explore dashboard + CSV export

### Checkpoint E: M2 shipped
- [x] Gate green; dashboard numbers match the seeded data; commit tagged `m2`

### Phase 5: AI + Smart Gear (M3)
- [x] T20 AI engine core
- [x] T21 Decathlon adapter, sections, size matrix, complexity
- [x] T22 Adaptive product sheet + catalog + level switch
- [x] T23 Smart Description AI + grounding guard + compare
- [x] T24 AI wiring: Campaign Assistant, Challenge Generator, Ocean Insights

### Phase 6: Ocean Quest (M3)
- [x] T25 Missions + activity events + Mission Wheel
- [x] T26 Mystery Cards + Community Jackpot
- [x] T27 Casino extras

### Checkpoint F: M3 shipped
- [x] Gate green; demo scenes 7–8 work; commit tagged `m3`

### Phase 7: Premium + ship (M4)
- [x] T28 Landing (3D hero, parallax, live stats)
- [x] T29 Motion polish + page transitions
- [x] T30 Demo data review + `supabase/rls.sql`
- [x] T31 Playwright e2e (11 flows + demo script)
- [x] T32 Accessibility + performance audit and fixes
- [x] T33 Docs: README, `.env.example`, ARCHITECTURE, ADRs, JURY_GUIDE, DEMO_SCRIPT

### Checkpoint G: Complete
- [x] All spec success criteria verified with evidence

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| PGlite inside Next 16 (bundling WASM, one process per data dir) | High | T2 spike first: `serverExternalPackages`, `globalThis` singleton, dynamic DB routes, separate `DATA_DIR` for e2e. If it fails, switch the driver to `better-sqlite3` (dialect change about 1 h, decided at T2). |
| Next 16 API drift (async `params`, `proxy.ts`, caching) | Med | `source-driven-development`: read the docs shipped in `node_modules/next/dist/docs` before each new API. |
| Scope vs one night | High | Strict milestone order; every checkpoint is runnable and committed; M4 items are cut first, never tests of M1–M3. |
| Leaflet / R3F touching `window` during SSR | Med | Client wrappers with `dynamic(..., { ssr: false })`. |
| Hallucinated product facts or science | High | Deterministic facts with source paths; numeric/unit guard on AI output; curated fact deck with named sources; nothing generated without a source. |
| No AI key during the demo | Med | Fallback for every module, tested; UI labels; README shows how to enable. |
| Point farming / fake declarations | Med | Points only from verified evidence, unique ledger key, daily caps, two-person rule, no self-confirmation. |
| Windows paths and shell differences | Low | Node scripts for `db:reset`; `path.join` everywhere. |
| Offline demo (OSM tiles, Decathlon CDN images) | Low | Lists and text remain usable; a placeholder when an image fails. |
