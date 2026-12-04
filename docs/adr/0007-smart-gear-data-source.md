# ADR 0007: Smart Gear reads the Decathlon JSON directly, with provenance

## Status
Accepted — 2026-12-04

## Context
The Decathlon brief provides two product files (`chaussettes.json`, `velo.json`) with the same supermodel schema; the bike's technical details are free text. The sheet must adapt to product complexity and reader level without inventing anything.

## Decision
- The JSON files in `data/catalog/` are the source of truth (no `products` table duplicating them). Any Decathlon supermodel JSON dropped there becomes a product.
- A lenient Zod adapter turns a file into sections of facts; **each fact keeps its JSON path**, shown in Expert mode. Functionalities are classified into component sections by their titles; per-size lines are parsed into a size matrix aligned on the sizes sold (sizes the data does not cover are flagged, e.g. XXL for the bike); "non concerné" e-bike fields are dropped.
- A complexity profile computed from the data picks a simple or technical layout; the level (Beginner / Intermediate / Expert) changes section order, visibility, depth, glossary and source display.
- The AI only rewrites prose from the visible facts, guarded against new numbers; the fallback shows verbatim excerpts.

## Alternatives considered
- **Copy products into a DB table**: duplicated data, no benefit for read-only catalogue data.
- **LLM-generated sheets**: high risk of invented specifications.

## Consequences
- Surf gear (boards, wetsuits…) appears as soon as verifiable product JSON is added; none is invented meanwhile.
- Product text stays in French (source language); UI and AI rewrites are in English.
