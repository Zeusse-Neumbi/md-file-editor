# ADR-0001: Use Tauri 2 instead of Electron

- Status: Accepted
- Date: 2026
- Related: `docs/ARCHITECTURE.md`, `src-tauri/`

## Context

The app needs filesystem access, a small local-first footprint, fast startup,
and a native desktop shell. The renderer is React; the backend is Rust.

## Decision

Use Tauri 2 with a Rust core and the system webview, not Electron with a bundled
Chromium.

## Consequences

- Small binaries, lower memory use, and a smaller attack surface.
- Platform webview differences (WebKitGTK, WebView2, WKWebView) must be tested.
- Rust build times are part of the developer loop.
- Some Chromium-only APIs are unavailable; check WebKitGTK early.
