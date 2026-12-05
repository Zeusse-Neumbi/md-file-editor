# Decisions

Architecture decisions now live in [`adr/`](adr/README.md). Each record is
numbered, states its context, decision, and consequences, and is indexed in
[`adr/README.md`](adr/README.md).

## Index

| ADR | Title | Status |
| --- | --- | --- |
| [0001](adr/0001-use-tauri-2-instead-of-electron.md) | Use Tauri 2 instead of Electron | Accepted |
| [0002](adr/0002-rust-owns-filesystem-access.md) | Rust owns filesystem access; typed IPC | Accepted |
| [0003](adr/0003-sanitize-markdown-with-dompurify.md) | Sanitize Markdown with DOMPurify | Accepted |
| [0004](adr/0004-debounce-autosave-and-preview.md) | Debounce autosave and preview | Accepted |
| [0005](adr/0005-development-only-mcp-bridge.md) | Development-only MCP bridge | Accepted |
| [0006](adr/0006-defer-generated-ipc-bindings.md) | Defer generated IPC bindings | Accepted |
| [0007](adr/0007-atomic-saves-and-write-allowlist.md) | Atomic saves and write allowlist | Accepted |
| [0008](adr/0008-sanitize-classes-links-images.md) | Sanitize classes, links, images | Accepted |
| [0009](adr/0009-webdriverio-9-for-browser-e2e.md) | WebdriverIO 9 for browser E2E | Accepted |
| [0010](adr/0010-opendesign-design-contract.md) | OpenDesign design contract | Accepted |
| [0011](adr/0011-document-model-and-tabs.md) | Document model and tabs | Accepted |
| [0012](adr/0012-native-chrome-menus-platform.md) | Native chrome, menus, platform | Accepted |
| [0013](adr/0013-markdown-pipeline.md) | Markdown pipeline and safety | Accepted |
| [0014](adr/0014-rust-workspace-index-watcher-search.md) | Rust workspace index, watcher, search | Accepted |
| [0015](adr/0015-semantic-theme-tokens.md) | Semantic theme tokens | Accepted |
| [0016](adr/0016-command-palette-keyboard-first.md) | Command palette and keyboard-first | Accepted |
| [0017](adr/0017-export-and-print.md) | Export and print | Accepted |
| [0018](adr/0018-accessibility-baseline.md) | Accessibility baseline | Accepted |
| [0019](adr/0019-signed-releases-and-updates.md) | Signed releases and updates | Accepted |
| [0020](adr/0020-no-telemetry-local-ai-later.md) | No telemetry; local AI later | Accepted |
| [0021](adr/0021-preserve-encoding-and-line-endings.md) | Preserve encoding and line endings | Accepted |

## Adding a decision

1. Create `adr/NNNN-short-title.md` using the template in `adr/README.md`.
2. Add it to the index in `adr/README.md` and in this file.
3. Link the affected docs, code, and tests.
4. If it replaces an earlier decision, mark the old record `Superseded` and link
   forward; do not rewrite history.
