# ADR-0010: Adopt the OpenDesign design contract

- Status: Accepted
- Date: 2026-12-04
- Related: `DESIGN.md`, `design/open-design-brief.md`, `design/prototype/`

## Context

The first UI was assembled from ad-hoc Tailwind classes: a dark editor next to a
light GitHub preview, emoji icons, a generic toolbar, and no shared tokens. A
product that wants to be one of the best Markdown editors needs a coherent
visual and interaction contract that survives many contributors and many
features.

## Decision

Adopt the OpenDesign workflow and the bundled `warm-editorial` design system as
the starting point:

1. A structured design brief in `design/open-design-brief.md`.
2. A canonical `DESIGN.md` brand contract at the repo root.
3. A runnable high-fidelity prototype in `design/prototype/index.html`.
4. Semantic tokens in `src/styles/tokens.css`, shared by editor and preview.
5. The `design-brief`, `frontend-design`, `impeccable-design-polish`, and
   `web-design-guidelines` skills, pinned in `skills-lock.json`.

The visual direction is a warm editorial page with a terracotta accent, a serif
prose face, a sans UI face, and a graphite dark theme with equal hierarchy.

## Consequences

- Components may not use raw hex values or Tailwind palette classes.
- New UI features must extend `DESIGN.md` first.
- The prototype is a design artifact, not production code; keep it in sync with
  the contract when the contract changes.
- Deviations from the OpenDesign base must be documented in `DESIGN.md`.
- Design review is part of the UI PR checklist.
