# ADR-0017: Export via sanitized HTML and system print

- Status: Accepted
- Date: 2026-12-04
- Related: `src/lib/markdown.ts`, `docs/PRODUCT.md`

## Context

Users need to share documents as HTML and PDF. Bundling a PDF engine is heavy,
platform-specific, and hard to keep accessible. The app already has a sanitized
HTML renderer and a system webview.

## Decision

- **HTML export:** render sanitized HTML, inline the theme CSS, optionally embed
  images as data URLs, and write a standalone file.
- **PDF export:** open the system print dialog with a dedicated print stylesheet
  (page size, margins, page breaks, code wrapping, no app chrome).
- **DOCX/EPUB:** optional via a detected Pandoc installation; explain how to
  install it if missing.
- **Copy as Markdown/HTML:** clipboard only.
- Export never mutates the source document.

## Consequences

- Print CSS must be tested on macOS, Windows, and Linux webviews.
- Sanitization applies to exported HTML too.
- Embedded images increase export size; make it an option.
- Pandoc is optional; the app must work without it.
- Export failures explain the path and permission, not just “failed.”
