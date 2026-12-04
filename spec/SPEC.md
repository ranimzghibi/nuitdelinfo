# Spec: Ocean Pulse — V1

Status: **approved** (2026-12-03, English UI) · Modules: see [capability-map.md](capability-map.md)

## Objective

**Ocean Pulse — Surf. Connect. Protect.** A community platform that turns every
ocean experience into an act of protection. Surfers log sessions and observations,
groups run beach campaigns and friendly challenges, and everyone sees the
collective impact.

Users: regular surfers (primary target of the Surfrider brief), environmental
associations and groups, and campaign organizers.

It answers three jury tracks inside one product:

| Track | Where it lives | Brief |
|---|---|---|
| Surfrider: activity and exposure tracking | surf-sessions, env-reports, dashboard, CSV export | `sujet.pdf` |
| CGI: casino mechanic + AI | ocean-quest (Wheel, Mystery Cards, Community Jackpot) | `casino_defi/defi.txt` |
| Decathlon: chameleon product description | smart-gear | `decatlon_defi/` |

**Success** means a jury member runs `npm install && npm run dev` on a laptop with
no external service, plays the 8-scene demo end to end, and the data persists.

## Ground truth (Phase 1 inspection)

- **No existing code.** The workspace holds the three briefs, `chaussettes.json`, and agent skills (`.claude/`, `.agents/`).
- **`chaussettes.json`**: one Decathlon supermodel (Artengo RS 100 high sports socks).
  - 4 colour models × 3 sizes (35/38, 39/42, 43/46), each a pack of 3; prices per SKU.
  - Composition 79 % cotton / 18 % polyester / 2 % polyamide / 1 % elastane.
  - 3 product benefits, 1 functionality (terry loops), 5 care symbols + 2 care instructions, lab-test text.
  - CO₂e breakdown, reviews (4.76 / 6 927), practice levels, structuration values (height, thickness, reinforced zones), images on the Decathlon CDN.
  - UTF-8, valid.
- **`velo.json`** (added after the first inspection): the same Decathlon supermodel schema, describing the Van Rysel GRVL AF gravel bike with SRAM Apex 1x12.
  - Extra fields: `notice` (PDF manual URL), `storageAdv`, `usageRestriction` (110 kg max).
  - 1 model × 6 sizes (XS–XXL), €1 149.99.
  - 14 free-text `functionalities`: frame, fork, cockpit, transmission, brakes, wheels, tyres, position, box contents, per-size weights, maintenance, frame protection, size guide.
  - 5 benefits and 19 structuration values. Several of those values are "non concerné" (e-bike fields) and must be hidden.
  - **No geometry table.** Per-size values exist only as text lines (handlebar width, stem, crank, seatpost, weight, rider height) and are parsed into a size matrix.
  - **The size guide covers XS–XL while the SKUs include XXL.** The sheet must surface this gap, not fill it.
- **Surfrider brief fields**:
  - Session: city, spot, waterman, date, start and end time, duration (hh:mm).
  - Spot attendance: swimmers, nautical-activity practitioners, boats (fishing / leisure / sailing).
  - Products used that day: sunscreen, perfume/deodorant, moisturizer, makeup, fuel, cigarettes, fertilizers/pesticides, paints, other.
  - Goals: motivate surfers, collect exhaustive data, and visualize and **extract** it for the association.
- **CGI brief**:
  - Must be integrated into the main app, add real value, use at least one casino mechanic, include a useful AI component, and involve no real money.
  - +1 point per extra casino reference.
  - Requires a jury guide (where the feature is, which mechanic, how the AI works, the list of references, how to run).
- **Environment**: Windows, Node 20.18, npm 10.8, registry reachable. No AI key and no Supabase config are set.

## Assumptions

1. **Location:** the app lives at the workspace root. The challenge folders stay untouched, and product JSON is copied into `data/catalog/`.
2. **Database:** a single Postgres schema managed with Drizzle ORM.
   - Local and demo mode uses **PGlite** (Postgres compiled to WASM, persisted in `.data/`): no Docker, no install, no paid service.
   - Setting `DATABASE_URL` (for example Supabase Postgres) switches to the `postgres` driver with the same migrations.
3. **Auth:** V1 uses its own email + password auth (scrypt, DB-backed sessions, httpOnly cookie).
   - *Pushback:* implementing Supabase Auth as well as a local auth would double the auth surface for a demo that must run offline. Supabase Auth and Storage adapters are deferred and will not be claimed.
4. **Authorization:**
   - Enforced in the server service layer: every mutation re-checks role and ownership, and this is unit- and integration-tested.
   - `supabase/rls.sql` enables RLS on every table and denies direct `anon`/`authenticated` access, so all data flows through the server. This is defense in depth.
5. **AI:**
   - Anthropic Claude through the official SDK, server-side only, with the model set by `AI_MODEL`.
   - Without `ANTHROPIC_API_KEY`, every module runs its deterministic fallback, and the UI says "Rules-based".
6. **Uploads:** stored in `.data/uploads/` and served by a route handler.
7. **Maps:** Leaflet with OpenStreetMap tiles. Tiles need internet; lists still work offline.
8. **Spots:** a seeded list of real beaches (Tunisia and France) with approximate coordinates. Users can also pick a point on the map.
9. **Language:** English UI, matching the brief's nav labels and feature names. Decathlon product data is shown in French as sourced. → Open question 2.
10. **Animation:** Framer Motion (`motion`) handles parallax (`useScroll`), page transitions and card flips. **GSAP is dropped**: a second animation engine adds bundle weight without a new capability. → Open question 3.

## Tech Stack

Versions are pinned at install time and checked against the official docs.

- **Framework:** Next.js 16 (App Router), React 19, TypeScript `strict`.
- **UI:** Tailwind CSS 4, shadcn/ui primitives (Radix), `lucide-react`.
- **Motion and 3D:** `motion`, `three` + `@react-three/fiber` + `@react-three/drei` (one lazy hero scene).
- **Maps and charts:** `leaflet` + `react-leaflet`, `recharts`.
- **Data:** `zod`, `drizzle-orm` + `drizzle-kit`, `@electric-sql/pglite`, `postgres` (only used when `DATABASE_URL` is set).
- **AI:** `@anthropic-ai/sdk`.
- **Tests:** `vitest`, `@testing-library/react`, `jsdom`, `@playwright/test`.

## Commands

```
npm install
npm run dev            # http://localhost:3000; migrates and seeds on first run
npm run db:migrate     # apply Drizzle migrations
npm run db:seed        # idempotent demo data
npm run db:reset       # wipe .data/ and reseed
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm run test           # vitest run (unit + integration on in-memory PGlite)
npm run test:e2e       # playwright; builds, starts on :3100 with an isolated data dir
npm run build && npm start
```

## Project Structure

```
src/app/(marketing)/        landing page
src/app/(auth)/             sign-in, sign-up
src/app/(app)/              explore, campaigns[/new|/[id]|/[id]/impact], groups[/[id]],
                            challenges[/[id]], surf, reports, dashboard, gear[/[slug]], quest, me
src/app/api/                route handlers: ai/*, uploads/*, export/*.csv
src/components/ui/          shadcn primitives
src/components/layout/      shell, nav, footer
src/components/shared/      map, charts, empty/error states, image upload, provenance badges
src/features/<module>/      components/, server/{service,queries,actions}.ts, schema.ts (zod), *.test.ts
src/services/ai/            provider port, claude adapter, guard, rate limit, modules/<module>/{prompt,fallback}.ts
src/lib/db/                 drizzle schema (one file per domain), client, migrate, seed
src/lib/auth/               password, session, current user, guards
src/lib/errors/             AppError hierarchy, action wrapper, error mapping
src/config/                 env (zod-validated), constants
data/catalog/               Decathlon product JSON (source data)
drizzle/                    generated migrations
supabase/rls.sql            RLS for Supabase deployment
e2e/                        playwright specs
docs/                       ARCHITECTURE.md, adr/, JURY_GUIDE.md, DEMO_SCRIPT.md
```

## Code Style

Business rules live in services; actions are thin; components never touch the DB.

```ts
// src/features/campaigns/server/service.ts
export async function joinCampaign(db: Db, userId: string, campaignId: string) {
  return db.transaction(async (tx) => {
    const campaign = await findCampaign(tx, campaignId);
    if (!campaign) throw new NotFoundError("Campaign");
    if (!isJoinable(campaign, new Date())) throw new ConflictError("This campaign is closed");
    if (await isFull(tx, campaign)) throw new ConflictError("This campaign is full");
    await tx.insert(campaignParticipants).values({ campaignId, userId }).onConflictDoNothing();
  });
}

// src/features/campaigns/server/actions.ts
"use server";
export const joinCampaignAction = authedAction(joinCampaignInput, async ({ campaignId }, { user, db }) => {
  await joinCampaign(db, user.id, campaignId);
  revalidatePath(`/campaigns/${campaignId}`);
});
```

- **Naming:** kebab-case files, PascalCase components, camelCase functions, snake_case DB columns.
- **Types:** no `any`, no non-null `!` on external data.
- **File size:** files stay under about 250 lines.
- **Errors:** errors are `AppError` subclasses mapped centrally to user-safe messages.

## Testing Strategy

- **Unit (Vitest):** pure rules.
  - Points and anti-abuse caps, badge rules, challenge scoring.
  - Duration computation, wheel weighting and odds.
  - Product adapter on the real `chaussettes.json`, layout selection per level, and the AI grounding guard.
- **Integration (Vitest + in-memory PGlite, real SQL):**
  - Auth.
  - Campaign join (capacity, duplicates, closed).
  - Group roles.
  - Impact authorization and the two-person verification rule.
  - The challenge lifecycle.
  - Report confirmation (not your own).
- **Component (RTL):** studio step validation, product sheet level switch, card flip keyboard access.
- **E2E (Playwright, Chromium):**
  - Covers the 11 essential flows from the brief: sign-up, sign-in, create campaign, join, create group, launch challenge, record results, create report, record session, Smart Description, Ocean Quest.
  - Also covers the 8-scene demo script.
- **Gate before every commit:** `typecheck && lint && test && build`. E2E runs at the end of each milestone.

## Boundaries

**Always:**
- Validate input server-side with Zod and re-check authorization in services.
- Label provenance: community-declared, organizer-verified, official, or demo data.
- Label AI-assisted vs rules-based text.
- Keep secrets in `.env.local`.
- Run the gate before committing.

**Ask first:**
- Any dependency not listed above.
- Schema changes after M1 ships.
- Moving or deleting anything in `casino_defi/`, `decatlon_defi/`, `sujet.pdf`, `.claude/` or `.agents/`.
- Sending data to any external service other than OSM tiles, the Decathlon image CDN and, when configured, the AI API.

**Never:**
- Invent product specs, scientific facts, environmental statistics or campaign results.
- Present observations as water-quality analysis.
- Add money, bets, buyable tokens, or point loss from a draw.
- Commit secrets.
- Ship a button or link without behaviour.
- Encourage handling hazardous waste.

## Success Criteria

1. A fresh `npm install && npm run dev` gives a working app with demo data, no key and no external service.
2. `typecheck`, `lint`, `test`, `build` and `test:e2e` all pass, and the 11 essential flows are green in Playwright.
3. Data persists across server restarts.
4. With `ANTHROPIC_API_KEY` set, AI modules return schema-validated content. Without the key, or on timeout, error or rate limit, the fallback returns the same shape and the UI says so.
5. Smart Gear works this way on the socks sheet:
   - Beginner, Intermediate and Expert change the structure (section order, visible sections, glossary, density), not only the wording.
   - Every displayed fact traces to a JSON field.
6. Ocean Quest has no wager UI and no point loss, shows the wheel odds, and the jackpot counts validated points only.
7. Accessibility:
   - Every flow is keyboard-operable with visible focus.
   - `prefers-reduced-motion` swaps the 3D and motion for static versions.
   - Palette text contrast is WCAG AA.
8. Performance: the landing works without WebGL, and the 3D chunk loads after first paint. Landing Lighthouse performance is measured at ≥ 80 on desktop.
9. Every page is usable at 375 px with no horizontal scroll.
10. Docs ship: README, `.env.example`, ARCHITECTURE.md + ADRs, JURY_GUIDE.md (CGI), DEMO_SCRIPT.md.

## Out of Scope (Deferred)

- **Supabase Auth and Storage adapters, and per-user RLS on `auth.uid()`:** local auth and disk storage cover the offline demo.
- **Surf gear sheets (surfboard, wetsuit, leash, wax, poncho):** the repo has no verifiable source data for them. The engine renders any Decathlon-format JSON dropped in `data/catalog/`.
- **Email delivery:** invitations use links and notifications stay in-app.
- **Real-time feed:** the feed refreshes on navigation.
- **Official water-quality data integration:** V1 has a labeled section explaining the distinction only.
- **3D globe of spots:** P3 stretch, only if M4 has time left. The Leaflet map already covers the need.
- **FR/EN language toggle.**
- **Moderation back-office** beyond organizer verification and the two-person rule.

## Delivered (V1, 2026-12-04)

Implemented as specified, with these recorded deviations:
- **No `products` table:** Smart Gear reads `data/catalog/*.json` directly, with per-fact provenance ([ADR 0007](../docs/adr/0007-smart-gear-data-source.md)).
- **No GSAP:** motion covers the reveals, parallax, layout transitions and wheel.
- **Maps:** CARTO tiles now require an API key, so the map uses OpenStreetMap tiles darkened with CSS.
- **Build order:** challenges were built after sessions and reports, because Ocean Explorer scoring depends on them.
- **Success criterion 8:** the 3D scene is lazy, gated on WebGL and reduced motion, and paused off-screen, but **no Lighthouse score was measured**.
- **AI:** no API key was available during the build, so the rules-based fallbacks are what the tests and demo exercise; the Claude adapter compiles against the installed SDK types but has not been called live.

## Resolved Questions

1. `velo.json`: provided and inspected (see Ground truth).
2. UI language: **English UI**; Decathlon data is shown in French as sourced.
3. GSAP: dropped (assumption 10 approved with the spec).
4. AI key: none set, so the demo runs the labeled rules-based fallback until `ANTHROPIC_API_KEY` is added to `.env.local`.
5. Git: local `git init` with commits per slice and no remote, since it is local and reversible.
6. Timeline: Plan and Tasks are reviewed together in one gate.
