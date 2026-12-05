# ADR-0015: Semantic theme tokens and editor/preview parity

- Status: Accepted
- Date: 2026-12-04
- Related: `src/styles/tokens.css`, `src/styles/globals.css`, `DESIGN.md`

## Context

The first app had a dark CodeMirror editor and a light GitHub preview. Colors
were hardcoded in Tailwind classes, theming was impossible, and contrast was not
verified.

## Decision

Create a semantic token layer:

- `src/styles/tokens.css` defines paper and graphite roles.
- `src/styles/globals.css` maps tokens through Tailwind 4 `@theme inline`.
- Theme is set on `<html data-theme="paper|graphite">`; system resolves before
  paint.
- Editor, preview, sidebar, status bar, palette, and modals consume the same
  tokens.
- No component uses a raw hex value or a Tailwind palette class.
- A contrast script checks body, secondary, tertiary, accent, and status pairs.

## Consequences

- Theme parity is structural, not a per-component patch.
- The preview cannot import a light-only highlight.js theme.
- New color roles require a token, a contrast check, and a DESIGN.md entry.
- Visual regression screenshots cover light and dark.
- Theme switches must not flash or animate layout.
