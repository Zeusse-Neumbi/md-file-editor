# ADR-0007: Atomic saves and a Rust-side write allowlist

- Status: Accepted
- Date: 2026
- Related: `src-tauri/src/commands/file.rs`

## Context

The renderer is untrusted and autosave writes frequently. A crash or failed
write must not truncate the original file, and a compromised renderer must not
write arbitrary paths.

## Decision

`save_file` writes a temporary file in the target directory, flushes it,
preserves permissions, and renames over the target. It canonicalizes the target
and allows only the current file or a path inside the open workspace root.

## Consequences

- A failed write cannot truncate the original.
- Symlink escapes, dangling links, missing parents, and non-Markdown targets are
  rejected.
- Windows atomic-replace behavior still needs a real Windows verification run.
- Every new write command must reuse the same validation.
