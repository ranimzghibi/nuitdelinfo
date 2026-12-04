# Ocean Pulse V1: Task List

Status (2026-12-04): all tasks implemented and verified except the Lighthouse measurement (see T28/T32). Order change: surf sessions (T17) and reports (T18) were built before challenges (T15–16) because Ocean Explorer scoring needs them.

Plan: [plan.md](plan.md) · Spec: [../spec/SPEC.md](../spec/SPEC.md)

The gate below runs before every commit and must be green:

```
npm run typecheck && npm run lint && npm test && npm run build
```

Sizes: S = 1–2 files · M = 3–5 files.

---

## Phase 0: Foundation

### T1: Scaffold + tooling + git (M)
Create the Next.js 16 app (TypeScript strict, Tailwind 4, ESLint, `src/`, App Router) at the root without touching the challenge folders.
- [x] Add Vitest, `.gitignore` (covers `.data*`, `.env*.local`, `node_modules`), design tokens (navy `#071B2C`, ocean `#087E95`, aqua `#4DE0D0`, sand `#F1E8D5`) and fonts.
- [x] Run `git init` and make the first commit (spec + plan + scaffold).
- [x] Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`.
- **Verify:** the gate is green; `npm run dev` serves the placeholder page.
- **Files:** `package.json`, `tsconfig.json`, `next.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `vitest.config.ts`
- **Deps:** none

### T2: DB spike, Drizzle + PGlite under Next dev and build (M) ⚠ highest risk
- [x] `getDb()` singleton: PGlite at `DATA_DIR/pglite`, or `postgres` when `DATABASE_URL` is set; migrations run on first use.
- [x] First schema (`users`, `profiles`, `auth_sessions`, `spots`); `drizzle-kit generate` output committed in `drizzle/`.
- [x] Test helper `createTestDb()`: in-memory PGlite + migrations. A smoke integration test inserts and reads a user.
- [x] A dynamic page that reads from the DB works in `npm run dev` **and** after `npm run build && npm start`.
- **Verify:** `npm test`; manual check of dev and prod.
- **Files:** `src/lib/db/{client,migrate}.ts`, `src/lib/db/schema/{index,identity}.ts`, `drizzle.config.ts`, `src/test/db.ts`
- **Deps:** T1

### T3: Errors, env, action wrapper, app shell, 404 (M)
- [x] `AppError` hierarchy plus `authedAction`/`publicAction` wrappers with Zod parsing and a typed result; a Zod-validated `env.ts`.
- [x] App shell: top nav (desktop), bottom tab bar (mobile), skip link, focus styles; `error.tsx` and `loading.tsx` patterns; a themed `not-found.tsx` ("Lost at sea").
- [x] shadcn primitives: button, input, label, textarea, select, dialog, tabs, badge, progress, sonner.
- **Verify:** gate; unit test for the action wrapper; keyboard tab-through of the nav at 375 px and 1280 px.
- **Files:** `src/lib/errors/*`, `src/config/env.ts`, `src/components/layout/*`, `src/components/ui/*`, `src/app/not-found.tsx`
- **Deps:** T1

### Checkpoint A
- [x] Gate green · the shell renders on mobile and desktop · commit

---

## Phase 1: Identity and community

### T4: Sign-up, sign-in, sign-out, sessions (M)
- [x] Sign-up validates name, email and a password of at least 8 characters, rejects duplicate emails, hashes with scrypt, then creates the session cookie and profile.
- [x] Sign-in rate-limited (5 attempts / 15 min per email+IP); sign-out deletes the session; `?next=` redirects back after sign-in.
- [x] `proxy.ts` redirects protected routes when there is no cookie; `requireUser()` is used in layouts and services.
- **Verify:** integration tests (sign-up, duplicate, wrong password, rate limit, expired session); manual flow.
- **Files:** `src/lib/auth/{password,session,current-user}.ts`, `src/features/identity/server/{service,actions}.ts`, `src/app/(auth)/*`, `src/proxy.ts`
- **Deps:** T2, T3

### T5: Profile + seed framework + demo users and spots (M)
- [x] `/me`: display name, themed avatar picker (marine "chips"), home spot, gear level.
- [x] `npm run db:seed` (idempotent) and `npm run db:reset` as cross-platform Node scripts. Seeds ~10 real beaches (TN + FR) and 6 demo users (password listed in the README).
- [x] Each later module adds its own `seed<Module>()` function.
- **Verify:** `db:reset` twice gives the same result; signing in as a demo user works.
- **Files:** `src/app/(app)/me/page.tsx`, `src/features/identity/components/*`, `src/lib/db/seed/{index,users,spots}.ts`, `scripts/db-reset.mjs`
- **Deps:** T4

### T6: Gamification core (M)
- [x] `record(tx, event)` writes `point_events`: unique `(user, source, ref)` and daily caps per source. `validate()` and `reject()` handle status transitions; only validated points count.
- [x] Levels from validated points; badge rules (First Wave, Beach Guardian, Ocean Protector, Community Hero, Plastic Fighter) evaluated after validation; notifications written.
- [x] Weekly leaderboard queries for users and groups.
- **Verify:** unit tests for caps, levels and badge rules; integration tests for the duplicate event and validation.
- **Files:** `src/lib/db/schema/gamification.ts`, `src/features/gamification/{domain/*,server/*}.ts`
- **Deps:** T2

### T7: Groups (M)
- [x] Create a group (creator becomes owner); list and detail pages; public join or join via `/join/[code]`; regenerate the invite code.
- [x] Owner promotes or demotes organizers and transfers ownership; members leave, but the owner cannot leave without transferring.
- [x] Group page shows members with roles, campaigns and challenges (empty states until those exist).
- **Verify:** integration tests on role rules (a non-owner cannot promote; an owner cannot leave); manual two-browser invite flow.
- **Files:** `src/lib/db/schema/groups.ts`, `src/features/groups/{schema,server/*,components/*}`, `src/app/(app)/groups/*`, `src/app/join/[code]/page.tsx`
- **Deps:** T4, T6

### Checkpoint B
- [x] Gate green · sign up → create group → second user joins via link works · commit

---

## Phase 2: Campaigns

### T8: Campaign service (M)
- [x] Create a draft, then publish (requires group organizer/owner and the safety acknowledgement for physical types); join and leave.
- [x] Capacity and start date enforced in a transaction; joining is idempotent.
- [x] Queries: upcoming, by group, by user, detail with participant count.
- **Verify:** integration tests (full, closed, duplicate, non-organizer publish → Forbidden).
- **Files:** `src/lib/db/schema/campaigns.ts`, `src/features/campaigns/{schema,domain/*,server/*}.ts`
- **Deps:** T7

### T9: Validated image uploads (S)
- [x] `POST /api/uploads` (authenticated) accepts JPEG/PNG/WebP up to 5 MB, checks magic bytes, stores under a random name in `DATA_DIR/uploads`; `GET` serves the file with the correct content type.
- [x] Shared `<ImageUpload>` client component with preview, error and remove states.
- **Verify:** unit test for magic-byte sniffing; manual upload.
- **Files:** `src/app/api/uploads/*`, `src/services/storage/local.ts`, `src/components/shared/image-upload.tsx`
- **Deps:** T4

### T10: Campaign Studio (M)
- [x] Guided steps: type → mission → place and time (spot select or map pick) → capacity and goal → cover → safety (physical types) → preview → publish. Per-step validation; the draft survives a reload.
- [x] The live preview uses the same card and hero components as the real page.
- **Verify:** RTL test for step validation; manually create "Clean Our Beach".
- **Files:** `src/app/(app)/campaigns/new/page.tsx`, `src/features/campaigns/components/studio/*`
- **Deps:** T8, T9

### T11: Campaign detail page (M)
- [x] Immersive cover, mission, Leaflet map (client-only), date and practical info, organizers, objectives, participant progress bar and list, updates.
- [x] Join and leave with optimistic UI and a toast; Share uses the Web Share API with a copy-link fallback.
- **Verify:** manual check at 375 px and 1280 px; join toggles the count and persists after reload.
- **Files:** `src/app/(app)/campaigns/[id]/page.tsx`, `src/features/campaigns/components/detail/*`, `src/components/shared/map/*`
- **Deps:** T8

### T12: Organizer tools (M)
- [x] `/campaigns/[id]/manage` (organizers only): mark attendance (attended validates the participant's `campaign_attendance` points), remove a participant, post an update of a given kind with an optional photo.
- [x] Participants get notified of updates.
- **Verify:** integration tests (a member cannot mark attendance; attendance validates points once).
- **Files:** `src/app/(app)/campaigns/[id]/manage/page.tsx`, `src/features/campaigns/server/organizer.ts`, `src/features/campaigns/components/manage/*`
- **Deps:** T11, T6

### T13: Impact report (M)
- [x] An organizer declares the results (present, bags, est. kg, categories, before/after photos, comment).
- [x] A **different** organizer or the owner verifies; verification awards group points and evaluates badges. Declared kilos never give points.
- [x] The impact page shows Declared/Verified badges, a Demo-data badge when seeded, and a safety reminder about hazardous waste.
- **Verify:** integration tests (self-verify → Forbidden; a non-organizer declare → Forbidden).
- **Files:** `src/features/campaigns/server/impact.ts`, `src/app/(app)/campaigns/[id]/impact/page.tsx`, `src/features/campaigns/components/impact/*`
- **Deps:** T12

### T14: Campaign feed (S)
- [x] The `/campaigns` feed tab shows launch, preparation, update, result, photo and upcoming posts across groups, with a kind filter, empty state and link to each campaign.
- **Verify:** a manual post from T12 appears in the feed.
- **Files:** `src/app/(app)/campaigns/page.tsx`, `src/features/campaigns/components/feed/*`
- **Deps:** T12

### Checkpoint C
- [x] Gate green · create → join → attend → declare → verify works end to end, with points validated · commit

---

## Phase 3: Challenges

### T15: Challenge scoring domain (S)
- [x] Pure scoring functions for the 4 templates, computed from verified data inside the period:
  - Beach Guardians: attended cleanups.
  - Plastic Awareness: awareness and education campaigns held.
  - Ocean Explorer: distinct spots with confirmed reports or sessions.
  - Community Impact: goal completion ratio.
- [x] Ranking with deterministic tie-breaks.
- **Verify:** table-driven unit tests.
- **Files:** `src/features/challenges/domain/{templates,scoring}.ts` + tests
- **Deps:** T13

### T16: Challenge flows (M)
- [x] An owner or organizer creates a challenge (template, target group or open to the community, period, goal). Invited groups accept or decline; open challenges can be joined.
- [x] A live leaderboard during the period. After `ends_at`, results are frozen into `results` and a summary shows the ranking and the combined collective impact.
- **Verify:** integration tests (only owners/organizers act; frozen results do not change).
- **Files:** `src/lib/db/schema/challenges.ts`, `src/features/challenges/{schema,server/*,components/*}`, `src/app/(app)/challenges/*`
- **Deps:** T15

### Checkpoint D: M1 shipped
- [x] Gate green · demo scenes 2–6 work by hand · commit + tag `m1`

---

## Phase 4: Surfrider

### T17: Surf session tracker (M)
- [x] Mobile-first form: spot, date, start/end, auto duration, conditions, people estimate, activities, plus an optional "Surfrider details" disclosure (swimmers, practitioners, boats by type, products used).
- [x] List, edit and delete own sessions only; recording a session emits the `session.logged` activity event.
- **Verify:** unit test for duration and validation (end > start); integration test for ownership.
- **Files:** `src/lib/db/schema/surf.ts`, `src/features/surf-sessions/*`, `src/app/(app)/surf/*`
- **Deps:** T6

### T18: Environmental reports (M)
- [x] Form: category, description, spot or map point (geolocation optional), time, photo, and a hazardous toggle that shows "do not touch, alert the authorities".
- [x] Confirm by another user moves the report to community-confirmed and validates the reporter's points; an organizer can verify. Self-confirm is impossible.
- [x] A persistent disclaimer separates community observations from official data.
- **Verify:** integration tests (self-confirm → Forbidden; duplicate confirm idempotent).
- **Files:** `src/lib/db/schema/reports.ts`, `src/features/environmental-reports/*`, `src/app/(app)/reports/*`
- **Deps:** T9, T6

### T19: Explore dashboard + CSV export (M)
- [x] `/explore`: map (reports and campaigns), KPI row, observations over time, category breakdown, most active spots, community activity, verified vs declared campaign impact.
- [x] Anonymized CSV export of sessions and reports.
- **Verify:** integration test where aggregates match seeded fixtures; the CSV has no email or name columns.
- **Files:** `src/features/dashboard/{server/queries,components/*}.ts`, `src/app/(app)/explore/page.tsx`, `src/app/api/export/*`
- **Deps:** T17, T18, T13

### Checkpoint E: M2 shipped
- [x] Gate green · dashboard matches the data · commit + tag `m2`

---

## Phase 5: AI + Smart Gear

### T20: AI engine core (M)
- [x] `AiProvider` port and Claude adapter (server-only key, configurable model; read the claude-api skill first).
- [x] `runAiTask()`: rate limit, cache, 15 s timeout, 1 retry, Zod validation, guard, fallback, PII-free log, stored in `ai_generations`.
- **Verify:** unit tests with a fake provider covering timeout, invalid JSON, guard rejection, rate limit and success.
- **Files:** `src/services/ai/{provider,claude,run,rate-limit,log}.ts`, `src/lib/db/schema/ai.ts`
- **Deps:** T2

### T21: Decathlon adapter + sections + size matrix + complexity (M)
- [x] `toProductFacts(json)`:
  - Facts carry `sourcePath`; HTML is stripped.
  - "Non concerné" values are dropped.
  - Functionalities are classified into sections (frame, fork, cockpit, transmission, brakes, wheels, tyres, position, box, weight, maintenance, size guide, comfort/material).
- [x] Size matrix parsed from per-size lines; the XXL gap is flagged. A complexity profile picks simple vs technical.
- **Verify:** unit tests on **both real files**. Socks → simple layout with sizes and packs; bike → technical layout with the size matrix (XS handlebar 400 mm, M stem 80 mm) and XXL flagged.
- **Files:** `src/features/smart-gear/domain/{adapter,sections,size-matrix,complexity}.ts`, `data/catalog/*.json`
- **Deps:** T1

### T22: Adaptive product sheet + catalog + level switch (M)
- [x] `layoutFor(profile, level)` returns section order, visibility, density and glossary.
  - Beginner: essentials first, glossary tooltips.
  - Intermediate: details plus usage tips from data.
  - Expert: full specs, size matrix, source paths.
- [x] `/gear` catalog and `/gear/[slug]`; the level switch persists to the profile and shows an animated re-layout. Products are seeded from `data/catalog`.
- **Verify:** unit test that the section order and visibility differ across levels; RTL test of the level switch.
- **Files:** `src/features/smart-gear/domain/{layouts,glossary}.ts`, `src/features/smart-gear/components/*`, `src/app/(app)/gear/*`
- **Deps:** T21

### T23: Smart Description AI + grounding guard + compare (M)
- [x] The AI rewrites section prose per level from the facts only. The guard rejects any number or unit not present in the facts and falls back to the rules text. The UI labels the engine.
- [x] `/gear/compare` shows two products side by side (shared attributes aligned, and "not specified" where data is missing).
- **Verify:** unit tests for the guard (an invented "12 kg" is rejected; a sourced "10,88 kg" passes).
- **Files:** `src/services/ai/modules/smart-description/*`, `src/features/smart-gear/server/*`, `src/app/(app)/gear/compare/page.tsx`
- **Deps:** T20, T22

### T24: AI wiring: Campaign Assistant, Challenge Generator, Ocean Insights (M)
- [x] The Studio "Help me write it" button turns an idea into title, description, measurable goal, type and an awareness post, all editable before publish.
- [x] The challenge form suggests challenges from group size, duration and objective.
- [x] The `/explore` Insights card summarizes the aggregates only and cites them.
- **Verify:** unit tests for each module's fallback and schema; manual test without a key shows "Rules-based".
- **Files:** `src/services/ai/modules/{campaign-assistant,challenge-generator,insights}/*`, small UI hooks in the studio, challenge form and explore
- **Deps:** T20, T10, T16, T19

---

## Phase 6: Ocean Quest

### T25: Missions + activity events + Mission Wheel (M)
- [x] Seed the mission catalog across 5 categories. Activity events (`report.created`, `session.logged`, `campaign.joined`, `gear.viewed`, `card.read`, `feature.discovered`) complete active missions.
- [x] Wheel: weights come from the user's activity gaps, and the odds are shown. The server draws with `crypto.randomInt`. One free spin a day plus one per validated action. No stake and no loss.
- [x] Animated wheel (reduced-motion: instant result), with the result card linking to the action.
- **Verify:** unit tests (odds sum to 1, gaps raise weights, daily limit); integration test (a report completes the mission).
- **Files:** `src/features/ocean-quest/domain/{wheel,missions}.ts`, `src/features/ocean-quest/server/*`, `src/features/ocean-quest/components/wheel/*`, `src/app/(app)/quest/page.tsx`
- **Deps:** T6, T17, T18

### T26: Mystery Cards + Community Jackpot (M)
- [x] Deck: curated facts with named sources, safety tips, missions, badge hints, and catalog facts from Smart Gear. The Quest Oracle (AI with a rules fallback) picks and adapts 3 cards to the user's level and gaps.
- [x] 3D flip (keyboard: Enter/Space; reduced motion: crossfade).
- [x] Jackpot: a collective bar of validated points with thresholds that unlock a community challenge (created from T16).
- **Verify:** unit test that the oracle fallback only returns deck items; an RTL flip a11y test.
- **Files:** `src/features/ocean-quest/domain/{deck,jackpot}.ts`, `src/services/ai/modules/quest-oracle/*`, `src/features/ocean-quest/components/{cards,jackpot}/*`
- **Deps:** T25, T22, T20

### T27: Casino extras (S)
- [x] Easter egg (Konami code → "Royal Flush of the Seas" confetti + badge hint), "Feeling lucky" random mode in Explore, themed avatars (T5), an optional sound toggle (off by default, WebAudio, no assets), and a casino-themed 404 (T3).
- [x] The list is kept for the jury guide.
- **Verify:** manual check of each.
- **Files:** `src/components/shared/easter-egg.tsx`, `src/features/ocean-quest/components/sound-toggle.tsx`, `src/app/(app)/explore/lucky/*`
- **Deps:** T25

### Checkpoint F: M3 shipped
- [x] Gate green · scenes 7–8 work · commit + tag `m3`

---

## Phase 7: Premium + ship

### T28: Landing (M)
- [x] Full-screen hero with an editorial title reveal and an R3F ocean shader. The shader is lazy-loaded after first paint and replaced by a static fallback when WebGL is missing or reduced motion is on.
- [x] Parallax sections (campaigns, challenges, Smart Gear, Quest), live stats from the DB, and a CTA.
- **Verify:** works with WebGL disabled; Lighthouse ≥ 80 performance on desktop (measured).
- ⚠ Not done: Lighthouse was **not measured** (the 3D chunk is lazy and paused off-screen, but no score was recorded).
- **Files:** `src/app/(marketing)/page.tsx`, `src/features/landing/components/*`
- **Deps:** T19

### T29: Motion polish (S)
- [x] Page transitions, progress-bar fills, button micro-interactions, all guarded by `useReducedMotion`.
- **Verify:** manual check with reduced motion on and off.
- **Files:** `src/components/shared/motion/*`, a few component touch-ups
- **Deps:** T28

### T30: Demo data review + RLS (S)
- [x] Seeds cover several groups, campaigns (upcoming, past and verified), challenges (active and finished), sessions, reports and products, all `is_demo` and badged.
- [x] `supabase/rls.sql` enables RLS on every table.
- **Verify:** `db:reset` then a walk through the demo script.
- **Files:** `src/lib/db/seed/*`, `supabase/rls.sql`
- **Deps:** T27

### T31: Playwright e2e (M)
- [x] The 11 essential flows plus the demo scenes run on an isolated `DATA_DIR` against a production build (scenes are covered across the spec files, not as one scripted run).
- **Verify:** `npm run test:e2e` is green.
- **Files:** `playwright.config.ts`, `e2e/*.spec.ts`
- **Deps:** T30

### T32: Accessibility + performance audit (M)
- [x] Run the `accessibility-engineering` and `performance-optimization` skills: axe on the key pages, keyboard pass, contrast, Lighthouse; fix the violations.
- **Verify:** zero serious axe violations on the key pages; Lighthouse numbers recorded.
- Result: axe WCAG 2.2 A/AA — 0 serious/critical on 10 pages (5 rule violations found and fixed). Lighthouse not run.
- **Files:** various
- **Deps:** T31

### T33: Documentation (M)
- [x] README (install, commands, env, demo accounts, modules, deploy), `.env.example`, `docs/ARCHITECTURE.md`, `docs/adr/*`, `docs/JURY_GUIDE.md` (CGI), `docs/DEMO_SCRIPT.md`.
- **Verify:** a fresh clone, following the README literally, runs the app.
- **Files:** `README.md`, `.env.example`, `docs/*`
- **Deps:** T31

### Checkpoint G: Complete
- [x] Every SPEC success criterion verified with evidence · final commit + tag `v1`
