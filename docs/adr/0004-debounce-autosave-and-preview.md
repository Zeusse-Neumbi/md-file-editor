# ADR-0004: Debounce autosave and preview

- Status: Accepted
- Date: 2026
- Related: `src/hooks/useAutosave.ts`, `src/components/Preview.tsx`

## Context

Writing produces many keystrokes. Writing to disk or re-rendering the full
preview on every keystroke is wasteful and can stutter.

## Decision

Autosave waits 1.5 seconds after the last edit; preview waits 200 ms. Both reset
on each change.

## Consequences

- Rapid typing does not produce a write per keystroke.
- Tests use fake timers and cover timer cleanup.
- Large documents may need a preview pause; see ADR-0013 and the large-file
  state in PRODUCT.md.
