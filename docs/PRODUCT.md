# Product behavior

MD Editor is a calm, fast, local-first Markdown workspace for people who write
documents every day. It combines the writing feel of a dedicated Markdown
editor with the navigation of a real workspace, without accounts, telemetry,
or a plugin ecosystem to manage.

This document is the product source of truth. It describes the target behavior,
not only what is implemented today. The status table in
[`FEATURES.md`](FEATURES.md) is the delivery tracker; when code and this
document disagree, treat this document as intent and raise the conflict.

## Product statement

> **Open a file and write. Everything else appears when you need it.**

MD Editor is for docs-as-code writers first: developers, technical writers, and
researchers who keep Markdown in a folder or repository and want a more
beautiful, quieter editor than VS Code without Obsidian's complexity. It is
also for long-form writers who want Typora-class typography with a real
workspace.

### Jobs to be done

1. **Draft** a document without fighting the editor, the preview, or the chrome.
2. **Find** the right file, heading, or phrase in a folder quickly.
3. **Shape** Markdown with tables, code, math, diagrams, and links that render
   correctly.
4. **Trust** that every keystroke is saved, recoverable, and owned by the user.
5. **Share** the result as Markdown, HTML, or PDF without leaving the app.

### Product principles

1. **Calm by default, powerful on demand.** No panel, badge, or setting unless
   it earns its place.
2. **The file is the product.** Plain Markdown, no lock-in, no proprietary
   database.
3. **Fast is a feature.** Startup, keystroke latency, search, and scrolling are
   product requirements.
4. **Craft in every state.** Empty, loading, error, conflict, read-only, and
   large-file states are designed.
5. **Keyboard-complete, mouse-friendly.** Every action has a shortcut and a
   visible home.
6. **Local-first trust.** No accounts, no telemetry, no network calls by
   default; atomic saves; signed builds.
7. **No feature without a home.** If it is not in the menu, palette, shortcuts,
   and docs, it does not exist.

## Scope and status

Legend: **Shipped** means implemented and tested; **In progress** means the
current milestone; **Planned** means specified but not built; **Out** means
intentionally out of scope.

| Area | Status | Notes |
| --- | --- | --- |
| Open/save one Markdown file, autosave, conflict handling | Shipped | v0.1 foundation |
| Split editor + preview, GFM, sanitization | Shipped | v0.1 foundation |
| Top-level workspace sidebar | Shipped | Recursive tree planned |
| Design system, light/dark themes, welcome, status bar | Shipped (foundation) | Phase 0 |
| Tabs, session restore, new document/save as | Planned | Phase 1 |
| Command palette, quick open, outline, focus/typewriter | Planned | Phase 1 |
| Recursive file tree, file operations, file watcher | Planned | Phase 2 |
| Workspace search, recent files, reopen closed tab | Planned | Phase 2 |
| Math, Mermaid, footnotes, frontmatter, callouts, image paste | Planned | Phase 3 |
| Inline live styling / live preview | Planned | Phase 3 |
| HTML/PDF export, print | Planned | Phase 3 |
| Git awareness, local AI, sync/publish, mobile | Out / later | Phase 4+ |

See [`ROADMAP.md`](ROADMAP.md) for the phase plan and exit criteria.

## Documents and files

### Open a file

- Toolbar, native menu, command palette, `Cmd/Ctrl+O`, drag-and-drop, or the
  operating system's "Open with" opens a Markdown file.
- Accepted extensions: `.md` and `.markdown`, case-insensitive. Other files show
  a clear error and do not replace the current document.
- A missing path, directory, binary file, non-Markdown file, or file over the
  configured limit (default 10 MB) produces an error toast and leaves the
  current document unchanged.
- The file is read as UTF-8. A UTF-8 BOM is detected and preserved. Invalid
  UTF-8 is rejected with a readable error.
- CRLF and LF line endings are detected, shown in the status bar, and preserved
  on save.
- If the current document has unsaved changes, opening another document saves
  it first. A failed save aborts the switch instead of discarding edits.
- Opening a file resets that document's modification state and restores its
  last cursor/scroll position when possible.

### New document and Save As

- `Cmd/Ctrl+N` creates an untitled document in a new tab. It has no path until
  saved.
- `Cmd/Ctrl+Shift+S` opens the native Save dialog and writes the document with
  the chosen `.md`/`.markdown` path.
- Saving an untitled document as a file inside an open workspace adds it to the
  tree.
- Untitled documents are backed by a draft recovery file in the app data
  directory, so a crash does not lose them. Drafts are deleted on successful
  save or explicit discard.
- Closing an untitled modified tab prompts Save / Discard / Cancel; Save opens
  the native Save dialog.

### Save and autosave

- Autosave runs 1.5 seconds after the last edit, and only when the document is
  modified and has a path.
- `Cmd/Ctrl+S` saves immediately from anywhere in the window.
- Save status is visible: saved, saving, unsaved, or error. The status bar uses
  text and a dot, never color alone.
- A failed save shows an error toast and leaves the content in the editor.
- Saves are atomic: temporary file, flush, preserve permissions, rename over the
  target. A crash or failed write must not truncate the original.
- Autosave delay is configurable from 500 ms to 5 s; it can be disabled per
  workspace.
- A save is refused if the file changed on disk since it was opened or last
  saved. The conflict is shown as a banner, not a blocking modal.

### External changes and conflicts

- A Rust-side file watcher detects changes to open files and the workspace.
- When an open, unmodified file changes on disk, the editor reloads it and
  preserves the cursor when possible. A subtle toast says “Reloaded from disk.”
- When an open, modified file changes on disk, a banner appears above the
  editor: “This file changed on disk. Your edits are still here.” Actions:
  **Review changes**, **Reload from disk**, **Keep mine**.
- “Review changes” opens a read-only diff between the editor buffer and disk.
- “Reload” discards local edits only after explicit confirmation.
- “Keep mine” marks the document to overwrite on the next save.
- A deleted file is treated as an external change; the buffer remains open and
  can be saved as a new file.

### Close

- Closing a tab with unsaved changes prompts Save / Discard / Cancel.
- Closing the window with multiple dirty tabs prompts Save all / Discard all /
  Cancel, with a list of affected documents.
- Save retries once if edits arrive during the write and keeps the window open
  on failure.
- The window is destroyed only after a successful save or explicit discard.

## Tabs and session

- Multiple documents open in tabs in one window.
- The tab strip appears only when more than one tab is open.
- Each tab shows the file name, a dirty dot, and a close button. A tooltip shows
  the full path.
- Tabs can be reordered by drag, closed with middle-click or `Cmd/Ctrl+W`, and
  reopened with `Cmd/Ctrl+Shift+T`.
- `Cmd/Ctrl+Tab` / `Ctrl+Tab` cycles tabs; `Cmd/Ctrl+1..9` jumps to a tab.
- The active tab, order, cursor position, scroll position, and view mode are
  restored on launch when session restore is enabled.
- Missing files at restore show a recoverable “File not found” tab with Locate
  and Remove actions.
- A window can have at most 20 open tabs; further opens show a “Close a tab”
  prompt. This limit prevents accidental resource exhaustion.

## Workspace

### Open a folder

- Toolbar, native menu, command palette, `Cmd/Ctrl+Shift+O`, drag-and-drop, or
  "Open with" opens a workspace.
- The sidebar lists directories and Markdown files recursively, directories
  first, then files, each alphabetically.
- The tree is lazy: a directory's children load when it expands. A large
  workspace must not block the UI thread.
- Non-Markdown files are hidden by default. A setting can show them.
- Dotfiles are hidden by default. A setting can show them.
- `.git`, `node_modules`, and configured exclude patterns are not indexed.
- A workspace with no Markdown files shows “No Markdown files here.” with
  “Open another folder.”
- Opening a folder opens the sidebar. `Cmd/Ctrl+\` toggles it.
- The sidebar width is resizable (200–420px) and remembered per workspace.

### File operations

- New file, new folder, rename, duplicate, move, and delete are available from
  the tree context menu, the command palette, and native menus.
- Delete moves to the operating system trash by default; permanent delete
  requires an explicit confirmation.
- Rename validates the name, prevents path traversal, and updates open tabs and
  links where safe.
- Drag-and-drop moves files within the workspace after confirmation.
- “Reveal in Finder/Explorer/file manager” and “Copy path” are available.
- Writes remain restricted to the open workspace or the current document. The
  Rust validators apply to every operation.

### Recent files and folders

- The welcome screen shows up to five recent files with name, relative folder,
  and relative time.
- Missing recent files are shown greyed out with a “Remove from recent” action.
- Recent entries are stored locally; no file contents or paths leave the
  machine.
- A “Clear recent” action is available in Settings → Workspace.

## Editor modes

MD Editor uses three plain modes, not a confusing set of overlapping states.

| Mode | Behavior | Shortcut |
| --- | --- | --- |
| **Write** | Styled Markdown source. Markers are visible but dimmed; the active line reveals them. | `Cmd/Ctrl+1` |
| **Split** | Write and Read side by side, scroll-synced, with a draggable divider. | `Cmd/Ctrl+2` |
| **Read** | Rendered document, read-only. Clicking “Edit” or a mode shortcut returns to Write. | `Cmd/Ctrl+3` |

- **Live Preview** is a toggle inside Write, not a fourth mode. It hides markers
  on inactive lines and renders images and task checkboxes inline.
- **Focus mode** dims everything except the active paragraph or sentence.
- **Typewriter mode** keeps the caret vertically centered.
- **Zen mode** hides the header, tabs, sidebar, inspector, and status bar; `Esc`
  exits.
- The mode switch lives in the status bar as a small segmented control.
- Split view defaults to 55/45, remembers the last ratio per workspace, and
  resets on double-click. The divider has keyboard resize support.
- Below 900px width, split view becomes Write/Read tabs instead of two cramped
  panes.

## Markdown support

### Baseline

- GitHub Flavored Markdown: headings, paragraphs, emphasis, strong, links,
  images, lists, task lists, tables, fenced code, blockquotes, horizontal rules,
  strikethrough, autolinks.
- Hard line breaks match GFM (`breaks: true`).
- Frontmatter: YAML at the top of the file is recognized, shown as a collapsible
  metadata block, and excluded from the document outline.
- Footnotes: `[^1]` references render with backlinks.
- Callouts: GitHub alerts `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`,
  `[!CAUTION]` render as styled callouts. Unknown types fall back to a note.
- Math: inline `$...$` and block `$$...$$` render through KaTeX to MathML.
  Currency-like `$` usage is not treated as math unless it has a closing
  delimiter on the same line.
- Diagrams: fenced `mermaid` blocks render through Mermaid with strict security.
  A diagram failure shows the source and a readable error, never a blank block.
- Tables: GFM tables render with alignment and horizontal scroll. A table
  formatting command aligns columns and adds/removes rows.
- Images: relative paths render through the scoped asset protocol; remote images
  are blocked by default. Alt text is required by the accessibility linter.
- Links: `http`, `https`, and `mailto` open in the user's browser. Relative
  `.md` links open in the app. Hash links scroll to headings. `javascript:`,
  `data:`, `file:`, and other active/local schemes are blocked.
- Raw HTML: sanitized with an explicit allowlist. Scripts, event handlers,
  iframes, objects, embeds, and arbitrary style attributes never reach the DOM.
- Wiki links (`[[Note]]`) are not part of the core format. They may be added as
  an optional, documented extension later; standard Markdown remains canonical.

### Editing aids

- Smart list continuation: Enter continues lists; Tab/Shift+Tab indents and
  outdents; task items toggle with `Cmd/Ctrl+Enter`.
- Auto-pair brackets, quotes, and Markdown emphasis markers.
- Paste a URL over a selection to create a link.
- Paste or drag an image into the editor to save it beside the document under
  `assets/` and insert a relative link.
- Markdown formatting commands: bold, italic, strikethrough, inline code, link,
  image, heading level, quote, bullet/numbered/task list, code block, table,
  horizontal rule.
- Formatting commands are available in the native Format menu, the command
  palette, and a small contextual toolbar that appears on text selection. The
  toolbar never permanently occupies the writing surface.
- Spellcheck uses the operating system dictionary via the webview. A setting
  toggles it.
- Undo/redo is per tab and survives tab switches. Opening a different file does
  not merge undo histories.
- Vim/Emacs keybindings are not in the core; they are a documented future
  extension.

### Large documents

- Files up to 10 MB open. Above 2 MB, live preview pauses and shows “Preview
  paused for large document” with a “Render preview” action.
- CodeMirror virtualization keeps scrolling responsive. The preview is rendered
  in chunks or deferred when it would block typing.
- The status bar shows the file size and preview state for large documents.

## Preview and reading

- Preview updates 200 ms after the last edit; the editor never waits for it.
- Rendered HTML is sanitized before it reaches the DOM.
- Editor and preview share the same theme tokens, fonts, and color roles.
- Preview measure is 68 characters; editor measure is 76 characters.
- Scroll sync maps source lines to rendered blocks. The pane the user is
  actively scrolling leads; the other follows. A 250 ms lock prevents the two
  panes from fighting.
- Clicking a task checkbox updates the Markdown source.
- Clicking a heading anchor copies the deep link.
- Code blocks show a language label and a copy button on hover.
- Tables scroll horizontally inside their block; the document never scrolls
  sideways.
- Empty content shows “Nothing to preview yet.” in the preview, not a blank
  white pane.

## Search and navigation

- **Find in document**: `Cmd/Ctrl+F` opens the CodeMirror search panel with
  match case, whole word, regex, next/previous, and replace.
- **Replace**: `Cmd/Ctrl+Alt+F` or the expand control in the find panel.
- **Workspace search**: `Cmd/Ctrl+Shift+F` opens a search panel with query,
  case, whole word, regex, include/exclude globs, and results grouped by file.
  Results show file, line, column, and a snippet; Enter opens the match.
- **Quick open**: `Cmd/Ctrl+P` opens a fuzzy file finder. Recent files first,
  then path matches. `Cmd/Ctrl+Shift+P` opens the command palette.
- **Outline**: the inspector lists H1–H6 with indentation and highlights the
  current heading as the cursor moves.
- **Go to line**: `Cmd/Ctrl+G` or the palette.
- Search is local and reads only the open workspace. It never sends content to a
  server.

## Command palette

- `Cmd/Ctrl+Shift+P` opens the palette. `Cmd/Ctrl+P` opens quick open.
- Groups: Recent, Files, Headings, Actions, Settings.
- Fuzzy matching on title and keywords; recent and frequent commands rank first
  when the query is empty.
- Each result shows its shortcut. The palette is a teaching surface.
- Full keyboard operation: arrows, Enter, Esc, Home/End, Page Up/Down.
- Accessible combobox/dialog pattern; focus is trapped and restored.
- Empty state: “No commands found for ‘query’.”
- The palette can run file operations, mode changes, theme changes, export,
  settings, and window actions. It is never the only home for an essential
  action.

## Appearance and settings

### Themes

- **Paper** (light) and **Graphite** (dark), plus **System**.
- The theme is applied before the first paint to avoid a flash.
- Editor, preview, sidebar, status bar, palette, and modals share the same
  tokens.
- A theme switch animates only color/opacity, never layout.
- High-contrast and reduced-motion preferences are respected.

### Settings

Settings are stored in a local JSON file owned by Rust. The renderer calls
typed IPC commands; it does not read the file directly.

| Section | Settings |
| --- | --- |
| General | Language, startup behavior, update channel, check for updates |
| Appearance | Theme, editor type (Editorial/Studio/Mono), font size, reading width, accent |
| Editor | Autosave delay, live styling, spellcheck, line numbers, line wrapping, focus/typewriter defaults |
| Workspace | Show hidden files, show non-Markdown files, exclude patterns, restore session, recent files |
| Shortcuts | Read-only shortcut reference; custom bindings are a later feature |
| About | Version, license, privacy, acknowledgements |

- Settings search filters sections and labels.
- Changes apply live; there is no Save button.
- “Restore defaults” is available per section and globally.
- No setting exists without a one-sentence explanation.

## Export and print

- **Copy as Markdown**: copies the source.
- **Copy as HTML**: copies sanitized rendered HTML with inline styles.
- **Export HTML**: writes a standalone HTML file with theme CSS and optional
  embedded images.
- **Export PDF**: opens the system print dialog with a print stylesheet
  (A4/Letter, margins, page breaks, code wrapping, no app chrome). The user can
  save as PDF from the dialog.
- **Export DOCX / EPUB**: optional via a detected Pandoc installation. If
  Pandoc is missing, the menu item explains how to install it; it does not fail
  silently.
- Export never mutates the source document.
- Exported HTML is sanitized and self-contained; it does not depend on the app
  at runtime.

## Operating-system integration

- Register as a handler for `.md` and `.markdown` files.
- “Open with” opens the file in the existing window (single instance).
- macOS: native menu bar, Services, `open` events, traffic lights, standard
  shortcuts.
- Windows: native caption buttons, Snap Layouts, jump list recent files.
- Linux: native decorations, menu bar, desktop file associations, portal file
  dialogs where required.
- Window size, position, and maximized state are remembered.
- The last workspace and tabs are restored on launch when enabled.
- Drag-and-drop a file or folder onto the window opens it.
- A file dropped onto an open window opens in a new tab, not replacing the
  current document.

## Accessibility

- Target WCAG 2.2 AA.
- Every action is keyboard reachable; the file tree, tabs, palette, settings,
  and modals follow their ARIA patterns.
- Focus is always visible and restored after dialogs.
- The preview is not an `aria-live` region. Save state, conflicts, and toasts
  announce only meaningful events.
- Reduced motion, high contrast, 200% zoom, and OS font scaling are supported.
- Images require alt text; the editor shows a non-blocking lint warning when it
  is missing.
- See [`ACCESSIBILITY.md`](ACCESSIBILITY.md) for the full test matrix.

## Privacy and network behavior

- The core app makes no network calls.
- No telemetry, analytics, crash reporting, accounts, or remote sync in the
  core.
- Remote images are blocked by CSP and never fetched silently.
- Update checks are opt-in and documented; the app remains fully usable offline.
- Local AI is not part of the core. If added later, it is opt-in, local-first,
  and clearly labeled. It never sends document content without an explicit
  action.
- “Bring your own sync” (iCloud, Dropbox, Syncthing, Git) is supported by the
  fact that files are plain Markdown; the app does not implement a sync service.

## Non-goals

These are intentionally out of scope unless a new spec says otherwise:

- Graph view, backlinks, Canvas, or a block database. Obsidian owns that.
- A plugin marketplace. The core must be excellent before it is extensible.
- Cloud accounts, hosted sync, or collaboration in the core.
- A mobile app until the desktop experience is excellent.
- A block-based rich-text editor or proprietary document format.
- Raw HTML rendering without sanitization.
- Telemetry, advertising, or dark-pattern onboarding.
- An AI chat sidebar as the default writing surface.

## Success metrics

| Metric | Target |
| --- | --- |
| Time to first keystroke after launch | < 1 second |
| Cold start to interactive | < 500 ms on a mid-range machine |
| Keystroke latency | < 16 ms |
| Preview update for 100 KB document | < 200 ms |
| Workspace search, 10k files | < 200 ms for the first page |
| Crash-free sessions | > 99.9% |
| Data-loss incidents | 0 |
| WCAG 2.2 AA | Pass on all primary screens |
| Signed installers | macOS notarized, Windows signed, Linux packaged |
| Core network calls | 0 by default |

## Open questions

1. Is the primary beachhead docs-as-code writers or long-form prose writers?
2. Should Git awareness ship in the core or as an optional module?
3. Is a local-only AI assistant in scope for v1.0 or later?
4. Should sync/publish be a paid service, a community integration, or absent?
5. Which platforms get first-class release support in the first public launch?
