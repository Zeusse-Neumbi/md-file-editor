# Roadmap

The roadmap is ordered by **perceived quality per unit of risk**, not by feature
count. The first release that feels like a real product is more important than a
long list of half-finished features.

**Status:** `Done` · `In progress` · `Next` · `Later`

## Phase 0 — Design foundation

**Outcome:** the app looks and feels like one product in every state, even before
the document model changes.

| Work | Status | Notes |
| --- | --- | --- |
| OpenDesign brief and `DESIGN.md` | Done | `design/open-design-brief.md`, `DESIGN.md` |
| High-fidelity prototype | Done | `design/prototype/index.html` |
| Light/dark/system token system | Done | `src/styles/tokens.css`, `src/styles/globals.css` |
| Editor/preview typography parity | Done | Shared tokens; serif prose; code theme |
| Welcome screen, status bar, icon system | Done | React components |
| Fix `Mod+B` conflict; preserve CRLF/BOM | In progress | Sidebar moved to `Mod+\`; CRLF/BOM next |
| Visual regression screenshots | Done | `docs/design/screenshots/` |

**Exit criteria:** light/dark screenshots of welcome, workspace, palette,
settings, and focus mode; no hardcoded colors in components; `npm run verify`
passes; all primary text meets AA.

## Phase 1 — Writer's core

**Outcome:** a credible daily driver for one or a few documents.

| Work | Status | Depends on |
| --- | --- | --- |
| Document model + tabs + per-tab undo | Next | Phase 0 |
| New document, Save As, draft recovery | Next | Document model |
| Session restore | Next | Tabs |
| Command palette + quick open | Next | Tabs, file index |
| Find/replace in document | Next | CodeMirror search |
| Outline + document info | Next | Parser/heading index |
| Focus/typewriter/zen | Next | Editor |
| Settings (appearance/editor/workspace) | Next | Rust settings command |
| Native menus, window state, file associations | Next | Tauri menu/window-state plugins |
| Close/save-all flows for multiple documents | Next | Tabs |

**Exit criteria:** open three documents, switch tabs, search, save all, quit,
relaunch, restore; keyboard-only path for every flow; no data loss in a simulated
crash.

## Phase 2 — Workspace

**Outcome:** a folder of Markdown is as easy to navigate as a single file.

| Work | Status | Depends on |
| --- | --- | --- |
| Recursive lazy file tree | Next | Rust list command |
| New/rename/duplicate/move/delete | Next | Path validation |
| File watcher + external-change banners | Next | `notify` watcher |
| Workspace search | Next | Rust search command |
| Quick-open index and recent files | Next | Workspace index |
| Drag-and-drop move | Later | File operations |
| File tree filter | Later | Tree |

**Exit criteria:** a 10k-file workspace opens and searches without blocking the
UI; external edits show a banner without a save attempt; rename updates open
tabs; delete-to-trash is reversible.

## Phase 3 — Rich Markdown

**Outcome:** technical and long-form documents render correctly without leaving
the app.

| Work | Status | Depends on |
| --- | --- | --- |
| Parser upgrade (frontmatter, footnotes, callouts) | Next | Phase 1 |
| Math via KaTeX MathML | Next | Sanitizer extension |
| Mermaid lazy rendering | Next | Sanitizer/SVG profile |
| Tables formatting + wide-table handling | Next | Parser |
| Image paste/drag + assets folder | Next | Rust attachment command |
| Relative link navigation + anchor scroll | Next | Workspace |
| Scroll sync | Next | Preview source map |
| Live styling in Write | Next | CodeMirror decorations |
| Live Preview toggle | Later | Live styling |
| HTML/PDF export + print | Next | Preview renderer |
| Pandoc DOCX/EPUB | Later | Export |

**Exit criteria:** a README with math, Mermaid, tables, callouts, images, and
footnotes renders correctly in both themes; a 1MB document stays responsive; all
new renderers pass sanitizer tests; PDF output has no app chrome.

## Phase 4 — Moat and ecosystem

**Outcome:** reasons to choose MD Editor that are hard to copy.

| Work | Status | Notes |
| --- | --- | --- |
| Curated themes and typography presets | Later | Design system expansion |
| Writing goals and session stats | Later | No gamification |
| Git status/diff/commit | Later | Optional module; docs-as-code audiences |
| Local AI assistant (Ollama/BYO) | Later | Opt-in, local-first, authorship-aware |
| Sync/publish services | Later | Only if users ask; core stays local |
| Mobile companion | Later | After desktop excellence |
| Plugin/theme API | Later | Only after the core is stable |

**Exit criteria:** each moat feature is optional, documented, and removable
without breaking the core editing experience.

## Release sequence

| Release | Theme | Must include |
| --- | --- | --- |
| `v0.2` | Design foundation | Tokens, themes, welcome, status bar, typography, icons, CRLF fix |
| `v0.3` | Writer's core | Tabs, new/save-as, palette, quick open, find/replace, outline, settings |
| `v0.4` | Workspace | Recursive tree, file ops, watcher, workspace search, recent |
| `v0.5` | Rich Markdown | Math, Mermaid, footnotes, frontmatter, callouts, images, export |
| `v1.0` | Public launch | Signed builds, auto-update, docs, accessibility audit, performance budget |

## Sequencing rules

1. **Do not start with full WYSIWYG.** Live styling first; Live Preview later.
   Typora-style rendering is a tarpit of selection, nested-list, table, and image
   edge cases.
2. **Build the document model before tabs, watcher, or search.** Those features
   all depend on per-document state.
3. **Keep the Rust boundary.** Every filesystem operation gets a domain command,
   validation, and tests. Do not add a general `read_file`/`write_file`.
4. **Sanitize before rendering.** Every new Markdown feature extends the
   sanitizer allowlist and its tests in the same change.
5. **Design the state, not just the screen.** Empty, loading, error, conflict,
   read-only, and large-file states are part of the feature.
6. **One platform at a time for native behavior.** macOS, Windows, and Linux
   window/menu/print behavior must be verified, not assumed.
7. **No feature without docs.** Update PRODUCT/FEATURES/UX/DESIGN/ADRs in the
   same change; `npm run verify` is the gate.

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Inline WYSIWYG edge cases | High | Live styling first; feature flag; fixture corpus |
| Tabs + autosave + conflicts | High | Per-document state, save queue tests, close-all tests |
| Cross-platform webview differences | High | CI smoke tests; manual matrix; native controls |
| Mermaid/KaTeX sanitizer gaps | High | MathML for math; strict Mermaid; SVG sanitize; security review |
| Large workspace performance | Medium | Lazy tree; Rust index; virtualize results; budgets |
| Signed release logistics | Medium | Start signing early; document certificates; test installers |
| Design drift | Medium | Tokens only; visual regression; DESIGN.md review |
| Scope creep | High | Anti-roadmap; phase exit criteria; no plugin marketplace |

## Capacity assumptions

The plan is sized for a solo developer working part-time. If capacity is lower,
ship Phase 0 and Phase 1 first; those two phases produce the largest jump in
perceived quality. If capacity is higher, parallelize Rust workspace commands
and React design work, but keep the document model as a single owner.
