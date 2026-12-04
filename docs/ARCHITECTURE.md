# Ocean Pulse — Architecture

## Layers

Each business module lives in `src/features/<module>/` and is split the same way:

| Layer | File(s) | Rule |
|---|---|---|
| Domain | `domain/*.ts` | Pure functions (scoring, odds, layouts, parsing). No I/O; unit-tested. |
| Service | `server/service.ts` (+ `organizer.ts`, `impact.ts`…) | Business rules and **authorization**. Takes `db` as a parameter, so tests run it on an in-memory Postgres. |
| Queries | `server/queries.ts` | Read models for pages. |
| Actions | `server/actions.ts` (`"use server"`) | Thin: Zod parse → re-verify the session (`authedAction`) → call the service → revalidate. |
| UI | `components/*`, `src/app/**/page.tsx` | Server Components read through queries; client components only for interaction. |

Modules depend in one direction (see [spec/capability-map.md](../spec/capability-map.md)): campaigns, challenges, sessions and reports *call* gamification (`recordEvent`, `recordActivity`); gamification imports none of them.

## Request flow

```
Browser ──► proxy.ts (optimistic cookie check for private routes)
        ──► Page: static shell (prerendered) + <Suspense> regions streamed per request
              └─ getCurrentUser() (React cache) ─ getDb() ─ io()  ← request-time only
        ──► Server Action: authedAction(schema) → service (authorization, transaction) → revalidatePath
```

Next.js 16 runs with **Cache Components**: every route is a Partial Prerender. Session reads, `params` and DB access sit inside `<Suspense>`; `getDb()` starts with `io()`, so builds never touch the database ([ADR 0001](adr/0001-nextjs-cache-components.md)).

## Data

Postgres schema in `src/lib/db/schema/*` (Drizzle), migrations in `drizzle/`. Locally the database is **PGlite** (Postgres compiled to WASM, persisted in `DATA_DIR`); with `DATABASE_URL` the same migrations run on any Postgres ([ADR 0002](adr/0002-postgres-drizzle-pglite.md)).

| Area | Tables |
|---|---|
| Identity | `users` (credentials), `profiles`, `auth_sessions` (hashed tokens), `spots` |
| Community | `groups`, `group_members` (one owner per group, enforced by a partial unique index) |
| Campaigns | `campaigns`, `campaign_participants`, `campaign_updates`, `campaign_impact_reports` (CHECK: verifier ≠ declarer) |
| Challenges | `challenges` (frozen `results`), `challenge_participants` |
| Observations | `surf_sessions`, `environmental_reports`, `report_confirmations` |
| Gamification | `point_events` (unique per user/source/ref), `badges`, `user_badges`, `notifications` |
| Ocean Quest | `missions`, `user_missions`, `quest_draws` |
| AI | `ai_generations` (cache and audit, no user identifiers) |

Reference data (badge catalogue, mission catalogue) ships inside the migrations; demo data is seeded per module through the real services (`src/lib/db/seed/`), all flagged `is_demo`.

## Trust and verification

| Value | How it becomes trusted |
|---|---|
| Campaign attendance | Marked by an organizer of the group, never by the participant |
| Campaign results | Declared by one organizer, **verified by a different one** (service + DB CHECK); verified results are locked |
| Observation | Unverified → confirmed by another user → optionally verified by a group organizer |
| Points | `pending` until the above happens; only `validated` points count; daily caps; declared kilos never earn points |
| Challenge scores | Computed from the validated facts above, frozen at the end date |
| Ocean Quest missions | Completed by real service events; the browser can report only low-value, capped events |

## AI

`src/services/ai/run.ts` is the only path to a model: cache → rate limit → timeout → Zod validation → module guard → storage, with a deterministic fallback of the same shape for every failure. The Claude adapter (`claude.ts`) uses structured outputs and server-side refusal fallbacks ([ADR 0005](adr/0005-ai-engine.md)).

| Module | Input | Guard |
|---|---|---|
| Campaign Assistant | the organizer's idea | no figure absent from the idea; length limits |
| Challenge Generator | real group size, duration, focus | template ids only; realistic goals; duration unchanged |
| Smart Description | the visible sections' facts | no number absent from that section; known section ids only |
| Ocean Insights | computed aggregates | no figure absent from the aggregates; no water-quality claims |
| Quest Oracle | the curated deck + activity counts | card ids from the deck only; intro without figures |

## Security

- scrypt password hashes; 256-bit session tokens stored as SHA-256; httpOnly, SameSite=Lax cookies (Secure in production).
- Sign-in rate limited; generic errors; constant-time comparison including for unknown emails.
- Every action re-verifies the session; authorization lives in services and is integration-tested.
- Uploads: authenticated, 5 MB, magic-byte check, random names; served with `nosniff` and a restrictive CSP.
- CSV exports: HMAC pseudonyms (no names, no emails) and spreadsheet formula-injection protection.
- Security headers (frame-ancestors, nosniff, referrer policy, HSTS in production). `supabase/rls.sql` blocks direct `anon`/`authenticated` access on Supabase.

## Front end

“Swell Editorial” design tokens (`src/app/globals.css`, spec in `spec/SPEC-reference-redesign.md`): white paper, light-grey panels, turquoise water surfaces, black ink, Archivo + JetBrains Mono, square corners; text contrast is verified by `src/config/palette.test.ts`. Shared editorial pieces live in `src/components/shared/editorial.tsx` (vertical word, story card, coral “More” rule) and `page-header.tsx` (optional full-bleed licensed photo band). The landing hero layers the photograph, a giant word and a hand-built cut-out of the same photo (`public/media/surf-barrel-fg.webp`) so the wave and surfer pass in front of the letters; the swell section uses the photo's own whitewater as a scroll-driven foam wipe. GSAP ScrollTrigger + Lenis drive scroll; Motion handles component state; React Three Fiber renders only the Quest mission table (SVG wheel fallback). GSAP never touches markup inside `<Suspense>` before hydration, and coordinates computed with trig are rounded so server and browser agree. Leaflet with OpenStreetMap tiles, loaded client-side only. Every motion effect has a reduced-motion path. Charts are hand-built SVG/HTML with table views, using a palette checked for colour-blind separation.
