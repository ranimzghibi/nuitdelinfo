# ADR 0002: Postgres via Drizzle, PGlite locally

## Status
Accepted — 2026-12-03

## Context
The brief prefers Supabase/PostgreSQL, but the jury must run the project with no external service or paid key, on Windows/macOS/Linux, in one command.

## Decision
One Postgres schema written with Drizzle ORM (`src/lib/db/schema`), SQL migrations in `drizzle/`.
- Default driver: **PGlite** (Postgres compiled to WASM), persisted in `DATA_DIR` — no install, no Docker.
- With `DATABASE_URL`: the `postgres` driver on any Postgres (e.g. Supabase) with the same migrations (`npm run db:migrate`).
- Migrations run on first `getDb()`; demo data is seeded per module when missing.

## Alternatives considered
- **SQLite (better-sqlite3)**: proven, but a different dialect from Supabase, so two schemas to maintain; native module builds on Windows.
- **Supabase only**: needs keys and network; not runnable offline.
- **JSON-file mock backend**: no constraints, transactions or SQL — would not demonstrate a real data model.

## Consequences
- Real constraints (unique indexes, CHECKs such as “verifier ≠ declarer”, FKs) and transactions everywhere; integration tests run real SQL on in-memory PGlite.
- PGlite is single-process: one server per data directory (dev and e2e use different `DATA_DIR`s); scale-out uses `DATABASE_URL`.
