# Documentation

Start here. Each document has one job; when two disagree, the more specific
document wins and the conflict should be fixed in the same change.

| Question | Document |
| --- | --- |
| What is the product, who is it for, and what should it do? | [PRODUCT.md](PRODUCT.md) |
| What is shipped, next, or out of scope? | [FEATURES.md](FEATURES.md) |
| How should the experience behave? | [UX.md](UX.md) |
| What does it look like, and which tokens/components are canonical? | [../DESIGN.md](../DESIGN.md) |
| How do I use the keyboard? | [KEYBOARD.md](KEYBOARD.md) |
| How do we meet WCAG 2.2 AA? | [ACCESSIBILITY.md](ACCESSIBILITY.md) |
| What is the delivery order and what are the exit criteria? | [ROADMAP.md](ROADMAP.md) |
| How do the pieces fit together? | [ARCHITECTURE.md](ARCHITECTURE.md) |
| What shapes cross module, IPC, and event boundaries? | [CONTRACTS.md](CONTRACTS.md) |
| How is the delivery program executed? | [EXECUTION.md](EXECUTION.md) |
| Why was this built this way? | [DECISIONS.md](DECISIONS.md) and [adr/](adr/README.md) |
| How do I test or drive the UI? | [TESTING.md](TESTING.md) |
| What are the security boundaries? | [SECURITY_MODEL.md](SECURITY_MODEL.md) |
| How do I cut a release? | [RELEASING.md](RELEASING.md) |
| What was the OpenDesign brief and prototype? | [../design/open-design-brief.md](../design/open-design-brief.md), [../design/prototype/index.html](../design/prototype/index.html) |

## Source-of-truth order

1. `PRODUCT.md` — behavior and scope.
2. `UX.md` — experience, flows, states, copy.
3. `DESIGN.md` — visual tokens, components, motion, accessibility baseline.
4. `ARCHITECTURE.md` — system boundaries, IPC, state, performance.
5. `FEATURES.md` — delivery status and acceptance criteria.
6. ADRs — decisions that constrain future work.
7. Code and tests — the current implementation.

If code and `PRODUCT.md` disagree, treat `PRODUCT.md` as intent and raise the
conflict. If a new feature needs a new visual pattern, update `DESIGN.md` first.
If it changes a boundary, add an ADR.

## Design artifacts

- OpenDesign brief: [`../design/open-design-brief.md`](../design/open-design-brief.md)
- Runnable prototype: [`../design/prototype/index.html`](../design/prototype/index.html)
- Reference screenshots: [`design/screenshots/`](design/screenshots/)
- OpenDesign provenance: `DESIGN.md` §14 and `skills-lock.json`

The prototype is a design artifact, not production code. The React app remains
the implementation source of truth.

## Status language

- **Shipped** — implemented and tested.
- **In progress** — current milestone.
- **Planned** — specified, not built.
- **Out** — intentionally excluded; a new spec is required to change it.

## Updating docs

- Update the closest document, not a downstream summary.
- Keep links relative and working.
- Add an ADR for a choice that constrains future work.
- Add or update the feature registry row when scope changes.
- Add a visual regression screenshot when the UI changes.
- Run `npm run verify` after docs that affect scripts/contracts; docs-only
  changes still need a link check by review.
