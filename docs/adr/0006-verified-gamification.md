# ADR 0006: Gamification rewards verified actions, not declared volume

## Status
Accepted — 2026-12-03

## Context
The brief asks for points, badges, levels and leaderboards that value quality and cooperation and resist false declarations.

## Decision
- Append-only `point_events` ledger, unique per (user, source, reference); statuses `pending` / `validated` / `rejected`; only validated points count anywhere (levels, leaderboards, Community Jackpot, challenges).
- Valuable sources need a second person: organizer-confirmed attendance, observation confirmed by another user, impact verified by a different organizer. Low-value sources (session logged, confirmations, missions) are auto-validated but capped per day.
- Self-declared quantities (kilos, bags) never earn points.
- Badges are pure functions over the validated ledger, so gamification depends on no other module.

## Consequences
- Farming requires collusion between several accounts, and even then is capped.
- Points can arrive later than the action (pending until verified); the UI shows pending points.
