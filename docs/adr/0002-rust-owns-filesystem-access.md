# ADR-0002: Rust owns filesystem access; the renderer uses typed IPC

- Status: Accepted
- Date: 2026
- Related: `src/lib/ipc.ts`, `src-tauri/src/commands/`

## Context

The renderer is less trusted than the Rust core. Path handling, validation,
atomic writes, and error reporting need one owner.

## Decision

React components never import filesystem APIs. All reads, writes, listings,
watching, and search go through `src/lib/ipc.ts` to domain-specific Tauri
commands in `src-tauri/src/commands/`.

## Consequences

- Every new operation touches Rust models, the command registry, the TypeScript
  wrapper, and both test suites.
- `npm run check:ipc` catches registry drift.
- Do not add a general-purpose `read_file`/`write_file` command; add a validated
  domain command with tests.
- The frontend can be tested in browser mode with an IPC mock.
