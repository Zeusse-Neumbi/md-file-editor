# Decisions

Short architecture decision records. Keep entries concise; add one when a choice constrains
future work or is likely to be questioned by a new contributor or agent.

## ADR-001: Use Tauri 2 instead of Electron

**Status:** accepted

Tauri gives a small binary, a Rust backend, and native webviews. The app needs filesystem access
and a small, local-first footprint, so a Rust core is a better fit than a Node main process.

**Consequences:** platform webview differences (WebKitGTK, WebView2, WKWebView) must be tested;
Rust build times are part of the developer loop.

## ADR-002: Rust owns filesystem access; the renderer uses typed IPC

**Status:** accepted

React components never import filesystem APIs. All reads, writes, and listings go through
`src/lib/ipc.ts` to commands in `src-tauri/src/commands/`.

**Consequences:** every new operation touches Rust models, the command registry, the TypeScript
wrapper, and both test suites. `npm run check:ipc` catches registry drift.

## ADR-003: Sanitize rendered Markdown with DOMPurify

**Status:** accepted

Markdown files are untrusted input. `marked` output passes through DOMPurify with an explicit
allowlist before it reaches the DOM.

**Consequences:** raw HTML features are intentionally limited; new tags/attributes need tests and
a security review.

## ADR-004: Debounce autosave and preview

**Status:** accepted

Autosave waits 1.5 seconds after the last edit; preview waits 200 ms. Both reset on each change.

**Consequences:** rapid typing does not produce a write per keystroke. Tests must use fake timers
and cover timer cleanup.

## ADR-005: Keep the MCP bridge development-only

**Status:** accepted

The Tauri MCP bridge enables screenshots, DOM inspection, and UI automation during development.
It is registered only in debug builds, bound to `127.0.0.1`, and never shipped as an active
service.

**Consequences:** agents can drive the real app locally; release builds do not expose the bridge.

## ADR-006: Defer generated IPC bindings

**Status:** accepted, revisit when stable

`tauri-specta` v2 currently depends on an unreleased Tauri command-metadata change. Until it is
stable, keep handwritten types and wrappers plus the `check:ipc` contract script.

**Consequences:** model shapes are still duplicated between Rust and TypeScript; the contract
script only checks command names.

## ADR-007: Atomic saves and a Rust-side write allowlist

**Status:** accepted

The renderer is untrusted and autosave writes frequently. `save_file` now writes a temporary file
in the target directory, flushes it, preserves permissions, and renames over the target. It
canonicalizes the target and allows only the current file or a path inside the open workspace.

**Consequences:** a failed write cannot truncate the original. Symlink escapes, dangling links,
missing parents, and non-Markdown targets are rejected. Windows atomic-replace behavior still
needs a real Windows verification run.

## ADR-008: Sanitize classes, intercept links, scope local images

**Status:** accepted

DOMPurify keeps only highlight.js class tokens, preview clicks open web/mail links in the browser,
and relative images resolve through a CSP-allowed `asset:` protocol scoped to image extensions
under the user's home, desktop, and documents folders.

**Consequences:** arbitrary Tailwind utility classes and remote images cannot reach the DOM.
Local images outside the configured roots do not render. The asset scope is intentionally narrow
and must be reviewed before expansion.

## ADR-009: Keep WebdriverIO 9 for browser E2E

**Status:** accepted, revisit when `@wdio/tauri-service` ships a stable WebdriverIO 10 peer

The stable Tauri service requires `webdriverio ^9`; WebdriverIO 10 is incompatible. The E2E suite
stays on the aligned 9.x set. `npm audit` reports high advisories in that development-only tree.

**Consequences:** production dependencies audit clean; the 17 high dev advisories are tracked and
must not be shipped. Moving to WebdriverIO 10 requires a stable service release or a replacement
browser harness.
