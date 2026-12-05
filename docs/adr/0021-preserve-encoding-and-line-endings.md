# ADR-0021: Preserve encoding and line endings

- Status: Accepted
- Date: 2026-12-04
- Related: `src-tauri/src/commands/file.rs`, `src/components/Editor.tsx`

## Context

CodeMirror normalizes line endings internally. A Windows CRLF file can be saved
as LF, and a UTF-8 BOM can be dropped. Silent normalization is data loss for a
file editor and breaks diffs in Git.

## Decision

- Detect UTF-8 BOM and CRLF/LF on open.
- Preserve the original encoding and line endings on save.
- Show encoding and line endings in the status bar and Info panel.
- Reject invalid UTF-8 with a readable error; do not guess silently.
- Add Rust and frontend tests for CRLF, LF, BOM, mixed endings, and round-trip
  content equality.

## Consequences

- The editor state needs the original line separator, or the save path must
  convert back before writing.
- Autosave and conflict checks must compare the same normalized content.
- Exported HTML/PDF may normalize endings; the source file must not.
- A future encoding picker can extend this without changing the default.
