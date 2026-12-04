# ADR-0003: Sanitize rendered Markdown with DOMPurify

- Status: Accepted
- Date: 2026
- Related: `src/lib/markdown.ts`, `docs/SECURITY_MODEL.md`

## Context

Markdown files are untrusted input and can contain arbitrary HTML, links,
images, and scripts. One bypass could execute in the app webview.

## Decision

All Markdown goes through `renderMarkdown`; `marked` output passes through
DOMPurify with an explicit tag and attribute allowlist before it reaches
`dangerouslySetInnerHTML`.

## Consequences

- Raw HTML features are intentionally limited.
- New tags/attributes require tests and a security review.
- `class` is restricted to highlight.js tokens; arbitrary utility classes cannot
  reach the DOM.
- The preview is the only path to `dangerouslySetInnerHTML`.
