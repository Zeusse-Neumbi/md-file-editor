# ADR-0020: No telemetry; local AI only as an opt-in later

- Status: Accepted
- Date: 2026-12-04
- Related: `docs/PRODUCT.md`, `docs/SECURITY_MODEL.md`

## Context

AI features are becoming common in editors, but they often send document
content to a provider, add a chat sidebar as the primary surface, and obscure
authorship. The product promise is local-first, calm, and private.

## Decision

- The core app has no telemetry, analytics, accounts, or AI.
- No document content is sent anywhere without an explicit user action.
- Remote images remain blocked by CSP.
- Local AI may be added later as an opt-in, local-only assistant (Ollama/BYO)
  with clear context scope and authorship marking. It is never the default
  writing surface.
- Any AI feature must be removable and must not break the offline core.

## Consequences

- Product decisions cannot rely on usage analytics; use opt-in surveys, GitHub
  discussions, and issue reports.
- AI features require a separate privacy/security review and a new ADR.
- The app remains usable on a plane, in a secure environment, and forever
  offline.
- “No telemetry” is a marketing claim that must remain literally true.
