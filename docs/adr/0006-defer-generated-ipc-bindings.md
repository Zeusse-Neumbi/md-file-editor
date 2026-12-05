# ADR-0006: Defer generated IPC bindings

- Status: Accepted, revisit when stable
- Date: 2026
- Related: `scripts/check-ipc-contract.mjs`

## Context

`tauri-specta` v2 depends on an unreleased Tauri command-metadata change. The
app needs a typed IPC surface now.

## Decision

Keep handwritten types and wrappers plus the `check:ipc` contract script until
generated bindings are stable.

## Consequences

- Model shapes are duplicated between Rust and TypeScript.
- The contract script only checks command names, not argument shapes.
- Revisit when `tauri-specta` ships a stable release.
