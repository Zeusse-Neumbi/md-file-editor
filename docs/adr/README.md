# Architecture decision records

Architecture decisions are small, numbered records. Each one states the context,
the decision, and the consequences that constrain future work. Add a new record
when a choice is likely to be questioned by a contributor or an agent.

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-use-tauri-2-instead-of-electron.md) | Use Tauri 2 instead of Electron | Accepted |
| [0002](0002-rust-owns-filesystem-access.md) | Rust owns filesystem access; the renderer uses typed IPC | Accepted |
| [0003](0003-sanitize-markdown-with-dompurify.md) | Sanitize rendered Markdown with DOMPurify | Accepted |
| [0004](0004-debounce-autosave-and-preview.md) | Debounce autosave and preview | Accepted |
| [0005](0005-development-only-mcp-bridge.md) | Keep the MCP bridge development-only | Accepted |
| [0006](0006-defer-generated-ipc-bindings.md) | Defer generated IPC bindings | Accepted |
| [0007](0007-atomic-saves-and-write-allowlist.md) | Atomic saves and a Rust-side write allowlist | Accepted |
| [0008](0008-sanitize-classes-links-images.md) | Sanitize classes, intercept links, scope local images | Accepted |
| [0009](0009-webdriverio-9-for-browser-e2e.md) | Keep WebdriverIO 9 for browser E2E | Accepted |
| [0010](0010-opendesign-design-contract.md) | Adopt the OpenDesign design contract | Accepted |
| [0011](0011-document-model-and-tabs.md) | Document model with tabs and per-document editor state | Accepted |
| [0012](0012-native-chrome-menus-platform.md) | Native chrome, menus, and platform conventions | Accepted |
| [0013](0013-markdown-pipeline.md) | Markdown pipeline and rich-content safety | Accepted |
| [0014](0014-rust-workspace-index-watcher-search.md) | Rust-owned workspace index, watcher, and search | Accepted |
| [0015](0015-semantic-theme-tokens.md) | Semantic theme tokens and editor/preview parity | Accepted |
| [0016](0016-command-palette-keyboard-first.md) | Command palette and keyboard-first navigation | Accepted |
| [0017](0017-export-and-print.md) | Export via sanitized HTML and system print | Accepted |
| [0018](0018-accessibility-baseline.md) | WCAG 2.2 AA accessibility baseline | Accepted |
| [0019](0019-signed-releases-and-updates.md) | Signed releases and opt-in updates | Accepted |
| [0020](0020-no-telemetry-local-ai-later.md) | No telemetry; local AI only as an opt-in later | Accepted |
| [0021](0021-preserve-encoding-and-line-endings.md) | Preserve encoding and line endings | Accepted |

## Format

```markdown
# ADR-NNNN: Title

- Status: Proposed | Accepted | Superseded
- Date: YYYY-MM-DD
- Related: links

## Context

What problem are we solving? What constraints matter?

## Decision

What are we doing?

## Consequences

What becomes easier, harder, or forbidden? What must be tested?
```

- One decision per record.
- Write in the past tense for context and the present tense for the decision.
- Link the affected docs, code, and tests.
- Do not rewrite history: supersede an ADR with a new one.
- Update the index when adding a record.
