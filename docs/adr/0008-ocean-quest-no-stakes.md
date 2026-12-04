# ADR 0008: Ocean Quest — casino mechanics with no stakes

## Status
Accepted — 2026-12-04

## Context
The CGI brief asks for a casino-inspired feature, integrated in the product, with useful AI and no real money. Gambling patterns (stakes, losses, purchases) must not appear.

## Decision
- **Mission Wheel** (roulette): every outcome is a mission; nothing is staked or lost; spins cannot be bought (1 free per day + 1 per validated action, max 4). Odds are personalised by an algorithm (areas the user explored least weigh more) and **displayed**. The draw is server-side with `crypto.randomInt`.
- **Mystery Cards**: a curated deck of facts with named sources, safety tips, badge hints and cards generated from Decathlon facts. The AI Quest Oracle picks one hand per day **from the deck only**; card contents are never generated.
- **Community Jackpot**: a shared bar of validated points whose tiers unlock features (bonus spin, extra cards), never prizes.
- Missions complete through real service events; the browser can only report low-value, capped events.

## Consequences
- The game drives real contributions (reports, sessions, campaign joins) instead of time-on-app.
- Extra casino references (themed 404, Konami easter egg, Feeling-lucky mode, chip avatars, optional sounds) stay decorative and free.
