# ADR 0001: Next.js 16 with Cache Components (Partial Prerendering)

## Status
Accepted — 2026-12-03

## Context
The brief recommends Next.js (App Router). The scaffold of Next.js 16.5 enables `cacheComponents` and `partialPrefetching` by default. Almost every page is per-user (session) and reads a database; with Cache Components, `cookies()`, `params`, `searchParams`, uncached I/O and `new Date()` must not run while the static shell is prerendered.

## Decision
Keep Cache Components on and follow its model:
- Pages render a static shell (titles, layout) and wrap per-request regions in `<Suspense>` with skeletons — which also provides the loading states the spec asks for.
- `getDb()` calls `io()` (Next 16.3) before any database work, so DB reads and the time comparisons that follow are request-time, and a build can never open the database (plus a `NEXT_PHASE` guard).
- URL-dependent client hooks (`usePathname`) render inside `<Suspense>` with a static fallback.

## Alternatives considered
- **Disable Cache Components** (classic dynamic rendering): simpler mental model, but every navigation blocks on the server and we would diverge from the framework default.
- **`export const instant = false` everywhere**: silences validation instead of fixing the structure.

## Consequences
- Every route builds as a Partial Prerender: instant static shell, streamed data.
- New pages must keep runtime reads inside `<Suspense>`; `next build` enforces it.
