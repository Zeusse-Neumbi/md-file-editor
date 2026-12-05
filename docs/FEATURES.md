# Feature registry

This is the delivery registry for MD Editor. `PRODUCT.md` is the behavior spec;
this file tracks what exists, what is next, and how each feature is accepted.

**Status:** `Shipped` · `In progress` · `Planned` · `Out`  
**Priority:** `P0` = required for a credible daily driver · `P1` = differentiator
· `P2` = later / optional

## Documents

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| DOC-001 | Open a Markdown file | P0 | Shipped | `.md`/`.markdown`, case-insensitive; rejects binary, directory, oversized, non-Markdown; failed open leaves current document unchanged; tests cover each rejection. |
| DOC-002 | New document and Save As | P0 | Planned | `Cmd+N` creates an untitled tab; `Cmd+Shift+S` opens the native Save dialog; saving adds the file to the workspace tree; unsaved untitled documents prompt on close. |
| DOC-003 | Autosave | P0 | Shipped | 1.5 s debounce; only modified documents with a path; status is saved/saving/unsaved/error; changing content during a write never marks the new content saved. |
| DOC-004 | Atomic save | P0 | Shipped | Temp file in target directory, flush, preserve permissions, rename; failed write never truncates the original; tests cover cleanup and symlink escapes. |
| DOC-005 | External change detection | P0 | Shipped (save-time); Planned (watcher) | Save refuses to overwrite a changed file; conflict banner offers Review/Reload/Keep mine; watcher detects changes without a save attempt. |
| DOC-006 | Close flows | P0 | Shipped | Tab and window close prompt Save/Discard/Cancel; multi-tab save-all lists affected files; window stays open on failure. |
| DOC-007 | Draft recovery | P1 | Planned | Untitled and modified documents are recoverable after a crash; drafts are local, deleted on save/discard, and never contain paths outside app data. |
| DOC-008 | Encoding and line endings | P0 | In progress | UTF-8 and UTF-8 BOM are read and preserved; CRLF/LF detected, shown, and preserved; invalid UTF-8 rejected with a readable error. |

## Tabs and session

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| TAB-001 | Multiple tabs | P1 | Planned | Open multiple documents in one window; tab strip only when >1; dirty dot; close/reorder/middle-click; per-tab undo and scroll. |
| TAB-002 | Session restore | P1 | Planned | Restores tab order, active tab, cursor, scroll, view mode, and workspace; missing files show a recoverable Locate/Remove state. |
| TAB-003 | Reopen closed tab | P2 | Planned | `Cmd+Shift+T` restores the last closed tab, including unsaved draft content where recoverable. |
| TAB-004 | Tab limit | P2 | Planned | At most 20 tabs; opening beyond the limit shows a close-a-tab prompt instead of silently dropping state. |

## Workspace

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| WS-001 | Open folder | P0 | Shipped | Lists one directory level; directories first; non-Markdown hidden; opening a folder opens the sidebar; empty state is explicit. |
| WS-002 | Recursive tree | P1 | Planned | Lazy-load children on expand; 12–16px indent; ARIA tree; large directories do not block the UI; expands preserve scroll. |
| WS-003 | File operations | P1 | Planned | New file/folder, rename, duplicate, move, delete-to-trash; validation and path allowlist in Rust; open tabs update after rename; confirmation for destructive actions. |
| WS-004 | File watcher | P1 | Planned | Rust `notify` watcher with debounce; updates tree and open documents; ignores `.git`, `node_modules`, configured globs; no event storm on bulk changes. |
| WS-005 | Recent files and folders | P2 | Planned | Welcome shows up to 5 recent files; missing entries greyed out; clear recent; no content leaves the machine. |
| WS-006 | Drag and drop | P0 | Shipped (open) / Planned (move) | Dropping a file/folder opens it; dropping onto an open window opens a new tab; dropping files in the tree moves them after confirmation. |
| WS-007 | Workspace filter | P2 | Planned | Sidebar filter matches file and folder names; Escape clears; empty state explains the filter. |

## Navigation

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| NAV-001 | Find and replace | P0 | Planned | `Cmd+F` opens search; match case, whole word, regex, next/previous, replace; escaped panel; works in all modes. |
| NAV-002 | Workspace search | P1 | Planned | `Cmd+Shift+F`; query, case, whole word, regex, include/exclude globs; results grouped by file with line/column/snippet; Enter opens the match; local only. |
| NAV-003 | Quick open | P1 | Planned | `Cmd+P`; fuzzy path match; recent files first; result opens in a tab; < 100 ms for 10k files. |
| NAV-004 | Command palette | P1 | Planned | `Cmd+Shift+P`; fuzzy actions/files/headings; grouped; shortcuts shown; recent first; full keyboard and screen-reader support; empty state. |
| NAV-005 | Outline | P1 | Planned | H1–H6 hierarchy; active heading follows cursor; click scrolls editor and preview; frontmatter excluded. |
| NAV-006 | Go to line | P2 | Planned | `Cmd+G` or palette; accepts line, `+N`, `-N`, `%`, and `line:column`. |

## Editor

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| ED-001 | Write / Split / Read modes | P0 | In progress | Three modes with plain names and shortcuts; divider remembers ratio; below 900px split becomes Write/Read tabs; mode is visible in the status bar. |
| ED-002 | Live styling | P1 | Planned | Style headings, strong, emphasis, links, code, quotes, lists, tasks in CodeMirror; dim markers; active line reveals markers; no editing regressions. |
| ED-003 | Live preview | P1 | Planned | Toggle inside Write; hide markers on inactive lines; render images/task boxes inline; source remains the canonical document; fallback to raw editing on failure. |
| ED-004 | Focus / typewriter / zen | P1 | Planned | Focus dims non-active paragraphs; typewriter keeps caret centered; zen hides chrome; `Esc` exits; reduced motion respected. |
| ED-005 | Smart list editing | P1 | Planned | Enter continues lists; Tab/Shift+Tab indents/outdents; task toggle with `Cmd+Enter`; backspace at list start unwraps without data loss. |
| ED-006 | Formatting commands | P1 | Planned | Bold, italic, strike, code, link, image, headings, quote, lists, code block, table, rule; available via menu, palette, and contextual toolbar; shortcuts shown. |
| ED-007 | Spellcheck | P1 | Planned | OS dictionary via webview; toggle in settings; suggestions in native context menu; no network. |
| ED-008 | Per-tab undo | P1 | Planned | Undo history is per document and survives tab switches; opening another file never merges histories. |
| ED-009 | Large document mode | P1 | Planned | Files up to 10MB open; preview pauses above 2MB with a manual render action; typing stays responsive; status shows preview state. |
| ED-010 | Autosave controls | P2 | Planned | Delay configurable 500ms–5s; can be disabled per workspace; disabling is visible in the status bar. |

## Markdown

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| MD-001 | GFM baseline | P0 | Shipped | Headings, emphasis, strong, links, images, lists, tasks, tables, fences, quotes, rules, strikethrough, autolinks; fixture tests. |
| MD-002 | Frontmatter | P1 | Planned | YAML at file start recognized; collapsible metadata block; excluded from outline; malformed YAML shows a non-blocking error; source preserved. |
| MD-003 | Footnotes | P1 | Planned | `[^1]` references and definitions render with backlinks; missing definition shows a readable marker; sanitizer tests. |
| MD-004 | Callouts | P1 | Planned | GitHub alerts render with icon, title, and semantic tint; unknown type falls back to note; nested Markdown inside callout renders; sanitizer tests. |
| MD-005 | Math | P1 | Planned | Inline and block math render via KaTeX MathML; `$` currency is not misparsed; errors show source; no `trust`; sanitizer tests. |
| MD-006 | Mermaid | P1 | Planned | Lazy load; strict security; no HTML labels; sanitized SVG; theme-aware; error state shows source; cached by hash; stale renders cancelled. |
| MD-007 | Tables | P1 | Planned | GFM alignment; horizontal scroll inside block; table formatting command; no page-level horizontal scroll; test wide tables. |
| MD-008 | Images | P1 | Planned | Relative images via scoped asset protocol; remote blocked by default; paste/drag saves to `assets/`; collision-safe names; alt text lint. |
| MD-009 | Links | P0 | Shipped (external) / Planned (relative) | External http/https/mailto open in browser; relative `.md` opens in app; hash links scroll; active/local schemes blocked; broken links show a warning. |
| MD-010 | Sanitization | P0 | Shipped | Only `renderMarkdown` reaches `dangerouslySetInnerHTML`; explicit tag/attr allowlist; class allowlist; tests for scripts, event handlers, iframes, style, `javascript:`. |
| MD-011 | Wiki links | P2 | Out | Not core; may become a documented extension later. Standard Markdown remains canonical. |

## Preview

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| PV-001 | Debounced preview | P0 | Shipped | 200ms after last edit; editor never blocks on render; timer cleanup on unmount. |
| PV-002 | Scroll sync | P1 | Planned | Source line ↔ block mapping; leader/follower lock; no percentage-only sync; tables/images do not desync; keyboard and mouse scroll both work. |
| PV-003 | Interactive tasks | P1 | Planned | Clicking a task checkbox updates the source; undo works; read-only mode disables interaction. |
| PV-004 | Code block affordances | P2 | Planned | Language label; copy button on hover/focus; copy announces success; no layout shift. |
| PV-005 | Empty and large states | P1 | Planned | Empty content shows “Nothing to preview yet.”; large doc shows paused state with action; no blank white pane in dark theme. |

## Appearance and UI

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| UI-001 | Paper/Graphite/System themes | P0 | Shipped | Theme applied before paint; editor/preview parity; no flash; system change is live; all screens covered. |
| UI-002 | Typography presets | P1 | Planned | Editorial/Studio/Mono; font size and reading width; persisted; preview/editor share tokens; no layout break at 200% zoom. |
| UI-003 | Welcome screen | P0 | In progress | New document, open file, open folder, recent files, sample guide, drag-drop hint, privacy line; keyboard focus on open. |
| UI-004 | Status bar | P0 | In progress | Save state, words, characters, reading time, cursor, mode, encoding; 28px; aria-live only for save state; no overflow at 1024px. |
| UI-005 | Settings | P1 | Planned | Sections, search, live apply, restore defaults, one-sentence help; stored locally via Rust. |
| UI-006 | Toasts and modals | P0 | In progress | Tokens; semantic roles; focus trap; Esc; destructive action naming; stack limit 3. |
| UI-007 | Icon system | P0 | In progress | One 1.5px family; no emoji; aria-hidden decorative; icon-only buttons labeled; tooltips with shortcuts. |
| UI-008 | Command palette visual | P1 | Planned | 640px; groups; shortcut chips; selected row accent bar; footer hints; dim backdrop without glass. |
| UI-009 | Narrow layout | P1 | Planned | <900px sidebar drawer, split becomes tabs, status bar trims optional items, no horizontal app scroll. |

## Export

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| EXP-001 | Copy as Markdown/HTML | P1 | Planned | Copies sanitized content; HTML is self-contained; success toast; no mutation. |
| EXP-002 | Export HTML | P1 | Planned | Standalone HTML with theme CSS; optional embedded images; sanitized; opens in browser without the app. |
| EXP-003 | Export PDF / print | P1 | Planned | System print dialog; print stylesheet; A4/Letter; page breaks; code wraps; no app chrome; verified on all platforms. |
| EXP-004 | Pandoc export | P2 | Planned | Detect Pandoc; DOCX/EPUB menu items explain install if missing; never fail silently. |

## Operating system

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| OS-001 | File associations | P1 | Planned | `.md`/`.markdown` registered; "Open with" works; release packaging includes the association. |
| OS-002 | Single instance | P1 | Planned | Opening a file from the OS focuses the existing window and opens a tab; no duplicate windows. |
| OS-003 | Native menus | P1 | Planned | File/Edit/View/Format/Window/Help; accelerators match shortcuts; macOS app menu; Windows/Linux menu bar. |
| OS-004 | Window state | P1 | Planned | Size, position, maximized restored; off-screen windows corrected; no state loss on multi-monitor changes. |
| OS-005 | Platform chrome | P1 | Planned | Native traffic lights/caption buttons; no fake controls; correct drag region; tested on macOS, Windows, Linux. |

## Accessibility

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| A11Y-001 | Keyboard complete | P0 | In progress | Every action reachable; tree/tablist/dialog/combobox patterns; focus visible; focus restored. |
| A11Y-002 | Screen reader | P0 | Planned | VoiceOver/NVDA/Orca pass on welcome, workspace, palette, settings, conflict; preview not aria-live; save state polite. |
| A11Y-003 | Contrast | P0 | Shipped (tokens) | 4.5:1 body, 3:1 large/UI; automated token contrast test; no color-only status. |
| A11Y-004 | Reduced motion | P1 | In progress | `prefers-reduced-motion` removes non-essential transitions; cursor/selection instant. |
| A11Y-005 | Zoom and scaling | P1 | Planned | 200% zoom and OS font scaling; no clipped labels; reflow at 1280×800. |
| A11Y-006 | Alt text lint | P2 | Planned | Missing image alt text shows a non-blocking warning; never blocks saving. |

## Security and trust

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| SEC-001 | Sanitizer discipline | P0 | Shipped | One render path; allowlist; class token allowlist; regression tests for every new tag. |
| SEC-002 | Path allowlist | P0 | Shipped | Writes only to current file or workspace; canonicalization; symlink/dangling link/parent checks; tests. |
| SEC-003 | No network by default | P0 | Shipped | CSP blocks remote assets; no telemetry; update check opt-in and documented. |
| SEC-004 | CSP and asset scope | P0 | Shipped | Image-only asset scope; no remote images; no `withGlobalTauri` in release. |
| SEC-005 | New renderer safety | P0 | Planned | KaTeX MathML; Mermaid strict + SVG sanitize; callouts/footnotes through DOMPurify; tests. |
| SEC-006 | Signed updates | P0 | Planned | macOS notarization, Windows signing, Tauri updater signature verification; no unsigned public release. |

## Quality and release

| ID | Feature | Priority | Status | Acceptance criteria |
| --- | --- | --- | --- | --- |
| QUAL-001 | Layered tests | P0 | Shipped | Rust, store, component, E2E, desktop MCP; `npm run verify`; new behavior has lowest-layer tests. |
| QUAL-002 | Visual regression | P1 | In progress | Screenshots for welcome/workspace/palette/settings/focus in light/dark/narrow; diff review on UI PRs. |
| QUAL-003 | Performance budgets | P1 | Planned | Startup, keystroke, preview, search, memory measured in CI or a repeatable benchmark; regressions flagged. |
| QUAL-004 | Cross-platform matrix | P1 | Planned | macOS, Windows, Linux smoke test for open/save/watcher/print/window/menus; documented results. |
| QUAL-005 | Docs and ADRs | P0 | In progress | PRODUCT, FEATURES, UX, DESIGN, ACCESSIBILITY, KEYBOARD, ROADMAP, ARCHITECTURE, ADRs kept current. |
| QUAL-006 | Release quality | P0 | Planned | Signed/notarized builds, package managers, changelog, smoke test, rollback plan. |
