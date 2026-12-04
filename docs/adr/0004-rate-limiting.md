# ADR 0004: In-memory fixed-window rate limiting

## Status
Accepted — 2026-12-03

## Context
Sign-in, sign-up, uploads and AI calls need limits. The default deployment is a single process (PGlite).

## Decision
`src/lib/rate-limit.ts`: an in-memory fixed-window limiter (sign-in 10 / 15 min per email+IP, sign-up 10 / 15 min per IP, uploads 30 / h per user, AI 30 / h per actor and module).

## Alternatives considered
- **Database-backed counters**: correct across instances, but extra writes on every attempt for a single-process deployment.
- **Redis**: an extra service the jury would have to run.

## Consequences
- Correct for one instance. With several instances (`DATABASE_URL` + horizontal scaling) the limits multiply by the instance count: replace the limiter with a shared store before scaling out.
- A fixed window allows up to twice the budget around a window boundary — acceptable for these limits.
