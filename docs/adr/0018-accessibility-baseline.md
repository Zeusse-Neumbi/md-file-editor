# ADR-0018: WCAG 2.2 AA accessibility baseline

- Status: Accepted
- Date: 2026-12-04
- Related: `docs/ACCESSIBILITY.md`, `DESIGN.md`

## Context

Markdown editors often treat accessibility as a later pass. The file tree, tab
strip, command palette, and preview are all custom surfaces where keyboard and
screen-reader behavior can break.

## Decision

Make WCAG 2.2 AA a release gate:

- Keyboard parity for every flow, visible focus, restored focus.
- ARIA tree/tablist/dialog/combobox patterns where native semantics do not fit.
- Contrast checked by a token script; no color-only status.
- Preview is not an `aria-live` region; only meaningful events announce.
- Reduced motion, high contrast, 200% zoom, and OS font scaling are supported.
- axe-core in E2E, plus manual VoiceOver/NVDA/Orca passes.

## Consequences

- Accessibility constraints shape components and tokens, not just CSS.
- New dialogs/palettes need focus tests and screen-reader checks.
- Visual regression must include 200% zoom and both themes.
- An accessibility regression blocks release.
