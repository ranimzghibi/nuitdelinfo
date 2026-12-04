# Ocean Pulse — agent notes

Read `AGENTS.md` (Next.js 16 differs from training data: consult `node_modules/next/dist/docs/`), then `spec/SPEC.md`, `tasks/plan.md` and `docs/ARCHITECTURE.md`.

## Commands
- Gate before every commit: `npm run typecheck && npm run lint && npm test && npm run build`
- Browser flows: `npm run build && npm run test:e2e` (production server on :3100, isolated `.data-e2e`)
- Only one `next dev` per directory; PGlite is single-process — never point two servers at the same `DATA_DIR`.

## Conventions
- Feature modules: `domain/` (pure) · `server/service.ts` (rules + authorization, takes `db`) · `server/queries.ts` · `server/actions.ts` (thin, `authedAction`) · `components/`.
- Runtime reads (`cookies`, `params`, `searchParams`, DB) stay inside `<Suspense>`; `getDb()` calls `io()` first.
- New tables: edit `src/lib/db/schema/*`, then `npm run db:generate`; reference data goes in the migration, demo data in `src/lib/db/seed/*` through real services, flagged `is_demo`.
- Points only from second-person validation; never award points for declared quantities.
- AI goes through `runAi()` with a schema, a guard and a rules fallback; never let generated text add facts or numbers.
- Never invent product specifications, scientific facts or campaign results; label provenance (declared / verified / community / demo).
