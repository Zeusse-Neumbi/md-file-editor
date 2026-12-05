# ADR-0013: Markdown pipeline and rich-content safety

- Status: Accepted
- Date: 2026-12-04
- Related: `src/lib/markdown.ts`, `docs/SECURITY_MODEL.md`

## Context

The current `marked` + `highlight.js` + DOMPurify pipeline handles GFM but not
footnotes, frontmatter, callouts, math, or diagrams. Adding renderers increases
the attack surface and the risk that the editor and preview parse differently.

## Decision

1. Evaluate and likely migrate the preview parser to `markdown-it` + maintained
   plugins for footnotes, frontmatter, callouts, anchors, task lists, and math.
   Keep a shared Markdown fixture corpus so editor (Lezer) and preview do not
   drift silently.
2. Render math with KaTeX to **MathML**, not HTML+CSS. MathML is semantic and
   sanitizer-friendly.
3. Render Mermaid lazily, with `securityLevel: "strict"`, no HTML labels, and
   DOMPurify's SVG profile. Cache by hash and cancel stale renders.
4. Every new renderer extends the sanitizer allowlist and its tests in the same
   change.
5. Raw HTML remains sanitized; no `style`, `script`, `iframe`, `object`,
   `embed`, or event handlers.

## Consequences

- Better feature coverage and one documented Markdown contract.
- Parser divergence is an explicit test concern, not an accident.
- KaTeX/Mermaid add bundle weight; lazy-load them.
- A broken diagram or equation must show its source, not a blank block.
- Security review is required for every new tag/attribute.
