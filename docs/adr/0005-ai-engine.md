# ADR 0005: Provider-agnostic AI engine with deterministic fallbacks

## Status
Accepted — 2026-12-04

## Context
AI must add real value (CGI and Decathlon briefs) but the product must keep working without it, must never invent product specifications or statistics, and must not leak keys or personal data.

## Decision
- `AiProvider` port with one adapter: Claude through the official Anthropic SDK, server-side only, model `AI_MODEL` (default `claude-opus-5-5`), low effort for these short structured tasks, structured outputs validated by Zod (`beta.messages.parse`), server-side refusal fallbacks enabled.
- `runAiTask()` is the only path to a model: cache (`ai_generations`) → rate limit → timeout (`AI_TIMEOUT_MS`) → schema validation → module **guard** → storage. Any failure returns the module's deterministic fallback with the same shape, labelled “Rules-based” in the UI.
- Guards: generated text may not contain numbers absent from its inputs; ids must come from the provided lists; insights may not claim water quality.
- Logs contain module, engine, outcome and latency only.

## Alternatives considered
- **Chatbot UI**: the briefs ask for AI that changes structure and content, not a chat box.
- **Calling the SDK from each feature**: duplicated error handling, no single place for limits, caching and guards.

## Consequences
- The app is fully usable with no key; with a key, the same screens become AI-assisted.
- Adding a provider means one adapter implementing `generate()`.
