# ADR 0003: Own email/password auth; authorization in services; RLS as defense in depth

## Status
Accepted — 2026-12-03

## Context
The brief lists Supabase Auth and RLS, but the demo must run offline. Implementing Supabase Auth *and* a local fallback would double the authentication surface.

## Decision
- Authentication is the app's own: scrypt password hashes (parameters stored), 256-bit opaque session tokens stored only as SHA-256, httpOnly/SameSite=Lax cookies, sign-in rate limiting, dummy-hash comparison for unknown emails.
- `users` (credentials) is separate from `profiles`, so a future Supabase Auth adapter maps `profiles.id = auth.users.id`.
- Authorization is enforced in the service layer (`requireGroupRole`, ownership checks, two-person rule), re-checked in every Server Action, and covered by integration tests.
- On Supabase, `supabase/rls.sql` enables RLS on all tables with no policy for `anon`/`authenticated`: the public API can't touch the data; the server connects as the table owner.

## Alternatives considered
- **Supabase Auth + per-user RLS policies on `auth.uid()`**: deferred; needs a network service for the demo.
- **Auth library (Auth.js)**: more surface than needed for email/password with DB sessions.

## Consequences
- Fully offline demo; security properties tested.
- Moving to Supabase Auth is an adapter change plus per-user policies (V2).
