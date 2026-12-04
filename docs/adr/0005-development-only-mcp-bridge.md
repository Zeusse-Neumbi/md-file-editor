# ADR-0005: Keep the MCP bridge development-only

- Status: Accepted
- Date: 2026
- Related: `src-tauri/src/lib.rs`, `docs/TESTING.md`

## Context

Agents need screenshots, DOM inspection, clicks, typing, console logs, and IPC
monitoring against the real desktop app. That capability is a debugger and must
never ship in a release.

## Decision

The MCP bridge is compiled in but registered only under `#[cfg(debug_assertions)]`,
bound to `127.0.0.1`, and never enabled in release builds.

## Consequences

- Agents can drive the real app locally.
- Release builds do not expose the bridge.
- Treat the bridge like a debugger; never expose it on a network.
