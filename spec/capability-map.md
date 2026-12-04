# Capability Map: Ocean Pulse — V1

Status: proposed (awaiting approval)

The master brief bundles ~13 independently testable capabilities. To keep the
gates light before the Nuit de l'Info deadline, each module's spec is condensed
into its acceptance criteria below. Cross-cutting rules (stack, structure, style,
testing, boundaries) live in [SPEC.md](SPEC.md) and apply to every module.

| Module id       | Responsibility                                                                 | Depends on                         |
|-----------------|--------------------------------------------------------------------------------|------------------------------------|
| platform        | App shell, nav, design tokens, DB client + migrations + seed, errors, env, uploads | —                               |
| identity        | Sign-up / sign-in / sessions, profiles, demo accounts                         | platform                           |
| gamification    | Points ledger, levels, badges, leaderboards, anti-abuse, notifications         | identity                           |
| groups          | Groups, roles (Owner / Organizer / Member), invite links, membership          | identity, gamification             |
| campaigns       | Studio, detail page, join, organizer tools, updates, feed, impact reports      | groups, gamification               |
| challenges      | Group-vs-group challenges, missions, deterministic scoring, final summary       | groups, campaigns, gamification    |
| surf-sessions   | Surfrider session tracker (fields from the Surfrider brief), CSV export        | identity, gamification             |
| env-reports     | Environmental observations, photo, map, community verification                 | identity, gamification             |
| dashboard       | Environmental + community dashboard, impact totals, Ocean Insights            | surf-sessions, env-reports, campaigns, ai-engine |
| ai-engine       | Provider port, Claude adapter, timeout, rate limit, schema validation, fallback, storage | platform               |
| smart-gear      | Decathlon JSON adapter, adaptive product sheet, level personalization, compare | ai-engine                          |
| ocean-quest     | Mission Wheel, Mystery Cards, Community Jackpot, casino easter eggs           | gamification, ai-engine, smart-gear |
| landing         | Immersive landing, lazy 3D hero, parallax, live stats                         | platform, campaigns, dashboard     |

No cycles: arrows point from consumer to provider. Campaign/challenge/session/report
services *call* gamification; gamification never imports them.

**Build order (each milestone ends with a runnable, tested app):**

```
M1 Core (Priority 1)   platform → identity → gamification → groups → campaigns → challenges
M2 Surfrider (P1)      surf-sessions → env-reports → dashboard (without AI insights)
M3 Challenges (P2)     ai-engine → smart-gear → ocean-quest → wire AI into campaigns/challenges/dashboard
M4 Premium (P3)        landing 3D + motion → a11y/perf audit → docs + jury guide → full e2e demo run
```

---

## Module acceptance criteria

### platform
- Nav: Home, Explore, Campaigns, Groups, Challenges, Smart Gear, My Profile — works with keyboard and at 375 px.
- Every route has loading, empty and error states; a themed 404 exists.
- `npm run db:reset` recreates the local database and reseeds demo data; data survives a server restart.
- Uploads: JPEG/PNG/WebP only, ≤ 5 MB, validated server-side by magic bytes, not only extension.

### identity
- Sign-up (name, email, password ≥ 8 chars), sign-in, sign-out; duplicate email rejected.
- Passwords hashed with scrypt (node:crypto); session = random token in an httpOnly, SameSite=Lax cookie, stored hashed in DB.
- Protected routes redirect to sign-in and return to the original page afterwards.
- Sign-in attempts rate-limited per email + IP.
- Profile: display name, home spot, themed avatar, gear knowledge level (Beginner / Intermediate / Expert).
- Demo accounts seeded and listed in the README.

### gamification
- Append-only points ledger; each entry has `status` = pending | validated | rejected and a source (`campaign_attendance`, `report_confirmed`, ...).
- Only validated points count toward levels, leaderboards and the Community Jackpot.
- Points come from verified evidence (organizer-confirmed attendance, report confirmed by another user, completed mission event), never from self-declared quantities. Declared kilos earn nothing directly.
- Daily caps per action type; a user cannot validate their own contribution.
- Badges: First Wave, Beach Guardian, Ocean Protector, Community Hero, Plastic Fighter — rule-based and unit-tested.
- Weekly leaderboards for users and groups. Cooperation (joint campaigns, accepted challenges) earns group points.
- In-app notifications for: badge earned, campaign update, challenge invitation, verification result.

### groups
- Create a group; the creator becomes Owner.
- Invite by link (regenerable code); join via link or from the group page if the group is public.
- Owner promotes/demotes Organizers; Owner cannot leave without transferring ownership.
- Group page lists members with roles, its campaigns and its challenges.

### campaigns
- **Studio**: guided steps (type → mission → place & time → capacity & goal → cover → safety → preview → publish). Five types: Beach Cleanup, Awareness Campaign, Community Surf Day, Waste Reduction Challenge, Educational Campaign. Draft is kept in the URL/local state; validation per step.
- Physical campaigns (cleanup, surf day) require the organizer to acknowledge the safety framework: prior organization, supervision, local rules, no handling of hazardous or unknown waste (report it to the competent authorities).
- **Detail page**: immersive cover, name and mission, map, date and practical info, organizers, objectives, participant progress bar, participants, updates, Join / Leave, Share (Web Share API with a copy-link fallback).
- Capacity and dates enforced server-side; joining twice is idempotent; past campaigns are not joinable.
- Only organizers or the owner of the owning group can manage participants, post updates, mark attendance and record impact.
- **Impact report**: participants present, bags, estimated kg, waste categories, optional before/after photos, organizer comment. Status `declared` → `verified` only when a second organizer or the owner of the group confirms it (two-person rule). Seed data is badged "Demo data".
- **Feed**: launch, preparation, updates, results, photos and upcoming events from groups. Not a generic social network: no likes race, no follower counts.

### challenges
- Templates: Beach Guardians, Plastic Awareness, Ocean Explorer, Community Impact.
- An owner or organizer creates a challenge targeting a group or open to the community, with a period and a goal; invited groups accept or decline.
- Scores are computed deterministically from verified data (attended campaigns, confirmed reports, distinct spots documented, goal completion ratio). Scores are never typed in.
- Live leaderboard; results are frozen at the end date; the final summary shows the ranking and the collective impact of all groups combined.

### surf-sessions
- Mobile-first form completable in under 30 s: spot (city + spot), date, start/end, auto duration (hh:mm), conditions, approximate number of people, activities observed (surf, swimming, fishing, boating ...).
- Optional Surfrider fields from the brief: swimmers, nautical-activity practitioners, boats (fishing / leisure / sailing), products used that day (sunscreen, perfume/deodorant, moisturizer, makeup, fuel, cigarettes, fertilizers/pesticides, paints, other).
- End time after start time; users can edit and delete their own sessions only.
- Anonymized CSV export (no names or emails) for the association.

### env-reports
- Categories: beach litter, floating litter, visibly polluted water, bad smell, other. Fields: description, spot or map point, date/time, optional photo.
- Status: unverified → community-confirmed (another user confirms) → organizer-verified. Users cannot confirm their own reports.
- Interactive map plus list with filters.
- Persistent disclaimer: community visual observation, not a scientific water-quality analysis; official data is shown separately and labeled as such.
- Any mention of hazardous or unknown waste tells the user not to touch it and to alert the authorities.

### dashboard
- Session and report counts, most active spots, observations over time, category breakdown, community activity, campaign impact split into verified vs declared.
- Every number is computed from the database; demo records are flagged.
- Ocean Insights summary is generated from the computed aggregates only and cites them; it falls back to a rules-based summary.

### ai-engine
- `AiProvider` port with an Anthropic Claude adapter (server-only key) and a deterministic fallback for every module.
- 15 s timeout, 1 retry on transient errors, per-user rate limit, Zod-validated structured output. An invalid output means the fallback is used.
- Prompts live in one file per module. Logs record module, latency, engine and outcome, never user content or PII.
- Generations are stored (module, input hash, output, engine) for reuse and audit.
- The UI labels content as "AI-assisted" or "Rules-based"; the app is fully usable with no key.
- Modules: Campaign Assistant, Challenge Generator, Smart Description, Ocean Insights, Quest Oracle (card/mission adaptation).

### smart-gear
- Adapter turns a Decathlon supermodel JSON into normalized `ProductFacts`; each fact keeps its JSON source path.
- A complexity profile computed from the data picks the layout: simple (care, sizes, packs, materials, use) or technical (components, specs, geometry, transmission, braking, wheels, size guide — only sections whose data exists).
- Beginner / Intermediate / Expert changes section order, visibility, density, glossary tooltips and wording, not just the text. Expert shows source paths.
- AI rewrite is grounded: the model only receives facts, and a guard rejects output containing numbers or claims absent from the facts, falling back to the rules-based text.
- Compare view puts two products side by side.
- Built and tested on `chaussettes.json`; `velo.json` is pending (see SPEC open questions).

### ocean-quest
- **Mission Wheel**: 5 categories (Environmental, Learning, Community, Surf Knowledge, Smart Gear). Weights come from a recommender over the user's activity gaps, and the odds are displayed (probability made visible). One free spin per day plus one per validated action. No stake, no loss.
- Missions complete through real app events (for example, creating a report completes "Report an observation"), not a checkbox.
- **Mystery Cards**: 3D flip, keyboard-operable, reduced-motion fallback. Content comes from curated sourced facts, tips, missions, badges and catalog facts. The AI picks and adapts a card to the user's level and gaps.
- **Community Jackpot**: collective bar of validated points; reaching a threshold unlocks a collective challenge. Non-monetary.
- Casino extras for the CGI bonus: themed 404, an easter egg, "Feeling lucky" random mode, themed avatars, optional sounds (off by default). All are listed in the jury guide.

### landing
- Full-screen hero with an editorial title reveal; animated ocean (R3F shader), lazy-loaded after first paint, with a static fallback for reduced motion or no WebGL.
- Parallax sections for campaigns, challenges and Smart Gear, with live stats from the database and a clear CTA.
