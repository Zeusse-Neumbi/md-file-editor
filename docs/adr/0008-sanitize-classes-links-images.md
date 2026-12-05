# ADR-0008: Sanitize classes, intercept links, scope local images

- Status: Accepted
- Date: 2026
- Related: `src/components/Preview.tsx`, `src-tauri/tauri.conf.json`

## Context

Markdown can inject utility classes that spoof the app chrome, links that
navigate the webview, and images that fetch remote content or read local files.

## Decision

DOMPurify keeps only highlight.js class tokens. Preview clicks open web/mail
links in the browser; relative/local/active schemes are handled explicitly.
Relative images resolve through a CSP-allowed `asset:` protocol scoped to image
extensions under `$HOME`, `$DESKTOP`, and `$DOCUMENT`.

## Consequences

- Arbitrary Tailwind utility classes cannot reach the DOM.
- Remote images cannot load.
- Local images outside the configured roots do not render.
- The asset scope is intentionally narrow; expand only after a security review.
