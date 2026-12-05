# ADR-0014: Rust-owned workspace index, watcher, and search

- Status: Accepted
- Date: 2026-12-04
- Related: `src-tauri/src/commands/`, `docs/SECURITY_MODEL.md`

## Context

Recursive trees, quick open, workspace search, and live external-change
detection are table stakes. The renderer must not read the filesystem directly,
and watching a large tree from JavaScript is fragile.

## Decision

Implement workspace operations in Rust:

- Lazy `list_directory(path)` for tree expansion.
- A workspace file index for quick open, built on open and updated by watcher
  events.
- `notify`/`notify-debouncer` for filesystem changes, with ignore patterns for
  `.git`, `node_modules`, and configured globs.
- `ignore` + `grep-searcher`/regex for workspace search, with result caps and
  snippets.
- Typed events to the renderer for tree changes, open-file changes, and search
  progress.

## Consequences

- The UI stays responsive; heavy work stays off the main thread.
- Watcher behavior on network drives and case-insensitive filesystems must be
  tested and documented.
- Search results are local-only and capped; the UI must show progress for large
  workspaces.
- Every new command needs path validation, tests, and an IPC wrapper.
- A full re-index should be lazy and cancellable.
