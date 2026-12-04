# UX specification

This document describes how MD Editor behaves as an experience: the screen map,
the flows, the states, the interaction rules, and the language. The visual
contract is [`../DESIGN.md`](../DESIGN.md); the feature behavior is
[`PRODUCT.md`](PRODUCT.md); the delivery tracker is [`FEATURES.md`](FEATURES.md).

## 1. Experience principles

1. **The page is the product.** The document owns the visual weight. Chrome is
   thin, quiet, and only present when it helps.
2. **Progressive disclosure.** The default is sidebar + document. Inspector,
   search, palette, and settings appear on intent.
3. **One primary action per state.** A welcome screen has one primary button; a
   conflict banner has one default action; a modal has one primary action.
4. **No dead ends.** Every empty, error, or missing state names the next action.
5. **Keyboard-complete.** Anything a mouse can do, a keyboard can do, and the
   shortcut is shown where it is learned.
6. **Local feedback is instant.** No spinners for local file operations. Use
   optimistic UI and a toast only when something changes.
7. **Reversible by default.** Destructive actions require confirmation and
   prefer trash over permanent deletion.
8. **Calm is a budget.** Every permanent control must justify its pixels. If it
   can live in the menu, palette, or context menu, it does not get a permanent
   button.

## 2. Personas and jobs

| Persona | Context | Job | What they need |
| --- | --- | --- | --- |
| **Docs-as-code writer** | A repo or docs folder, Git, code blocks, tables | Draft and revise technical documents without VS Code's noise | Tabs, search, outline, Mermaid/math, export, predictable files |
| **Long-form writer** | A folder of essays or a manuscript | Stay in flow and see the page as a reader will | Beautiful typography, focus mode, inline preview, word count, PDF |
| **Researcher / student** | Many notes, citations later, cross-platform | Find connections and navigate a large folder | Outline, search, math, links, recent files, keyboard speed |

The primary beachhead is the docs-as-code writer. The long-form writer is the
second audience and the reason the visual design is editorial rather than
IDE-like.

## 3. Information architecture

```text
MD Editor
├── Welcome
│   ├── New document
│   ├── Open file
│   ├── Open folder
│   ├── Recent files
│   └── Welcome guide (sample Markdown document)
├── Workspace
│   ├── App header (brand, breadcrumb, title, actions)
│   ├── Tabs (only when >1 document)
│   ├── Sidebar
│   │   ├── Workspace name + new file/folder
│   │   ├── Filter
│   │   ├── File tree
│   │   └── File count / status
│   ├── Document
│   │   ├── Write mode
│   │   ├── Split mode
│   │   ├── Read mode
│   │   └── Contextual formatting toolbar (selection only)
│   ├── Inspector
│   │   ├── Outline
│   │   └── Info (counts, file details)
│   └── Status bar (save, counts, cursor, mode, encoding)
├── Command palette
├── Quick open
├── Search panel
├── Settings
├── Modals (close, conflict, delete, save-as)
└── Toasts
```

## 4. App shell anatomy

### App header (48px)

- Left: 24px app mark, then workspace breadcrumb (11px uppercase tertiary) and
  document title (13px primary).
- Right: search, command palette, settings, theme, and overflow. These are ghost
  icon buttons with tooltips and shortcuts.
- No permanent “Open file” or “Open folder” buttons once the palette and native
  menus ship. They remain in the File menu and the welcome screen.
- The header is draggable on frameless platforms; buttons opt out.
- macOS traffic lights are native. Do not draw fake controls.

### Tab strip (36px, conditional)

- Only appears when more than one document is open.
- Active tab: raised surface, primary text, 2px accent bottom line.
- Dirty dot before the title; close button on hover/active; middle-click close.
- Drag to reorder; overflow menu for many tabs; max width 220px.
- `Cmd/Ctrl+W` closes the active tab; `Cmd/Ctrl+Shift+T` reopens the last one.

### Sidebar (264px, 200–420px)

- Workspace name, new file, new folder, collapse.
- Filter field with immediate local filtering and a clear action.
- Tree rows: 28px, 14px indent, chevron, file/folder icon, optional count badge.
- Active row: accent-soft background and a 2px accent left bar.
- Hover: raised surface. Focus: inset focus ring.
- Empty: “No Markdown files here.” + “Open another folder.”
- Footer: file count and “Markdown” scope label.

### Document area

- Two panes in Split; one pane in Write or Read.
- Editor measure 76ch, preview measure 68ch, both centered.
- Divider is a 1px hairline with an 8px hit area; hover turns accent; double-click
  resets to 55/45; keyboard arrows resize.
- Editor scrolls independently; preview follows with scroll sync.
- The document area never scrolls horizontally; code/tables scroll inside their
  own blocks.

### Inspector (280px, 240–360px)

- Tabs: Outline / Info.
- Outline: H1–H6, indented 12px per level, active heading follows the cursor.
- Info: words, characters, reading time, paragraphs, cursor, encoding, line
  endings, last saved.
- Collapsible; also available from the palette. Never required for the primary
  workflow.

### Status bar (28px)

- Left: save state with dot + text. `aria-live="polite"` only for save-state
  changes.
- Center: words · characters · reading time. Clicking opens Info.
- Right: cursor · mode segment (Write/Split/Read) · encoding/EOL.
- At <1100px, optional counts hide; at <900px, only save state, words, and mode
  remain.

## 5. Screen specifications

### Welcome

**Purpose:** get a first-time user to a first keystroke in under 30 seconds.

- Centered 720px column; no card, no illustration, no stock photo.
- App mark 40px; headline 34px serif: “Write in Markdown. Keep your files.”
- Subhead 15px: “Open a document, or bring a folder. Everything stays on your
  computer.”
- Primary: **New document**. Secondary: **Open file**. Ghost: **Open folder**.
- Recent list: up to five files with name, relative folder, relative time.
  Missing files are greyed with a remove action.
- Link: “Open the welcome guide” → a bundled Markdown tour.
- Footer: shield icon + “No account. No telemetry. Plain Markdown.”
- Keyboard: `Tab` cycles actions; `Enter` activates; `Cmd+N` creates a document.
- First-run focus lands on **New document**, not the recent list.

### Workspace (single document)

- Header shows the document title and breadcrumb.
- No tab strip.
- Sidebar only if a workspace is open.
- Inspector optional; default open on wide screens, closed on narrow.
- Status bar always visible once a document is open.

### Workspace (multiple documents)

- Tab strip appears; active tab is obvious.
- Opening a file from the tree or OS adds a tab; it does not replace the current
  document unless it is already open.
- Closing the last tab returns to the welcome screen if no workspace is open;
  otherwise it shows the workspace empty state.
- Dirty tabs show a dot and are included in the close prompt.

### Write mode

- Source with live styling; markers tertiary at rest, secondary on the active
  line.
- No preview; the editor is centered at 76ch.
- The status bar mode segment shows **Write**.
- The inspector remains available but optional.
- Focus/typewriter/zen are toggles, not modes.

### Split mode

- Editor and preview side by side; divider draggable.
- Scroll sync is on by default; a small “Sync scroll” toggle appears in the
  status bar or inspector.
- Below 900px, split becomes Write/Read tabs; the user is not forced into a
  400px-wide preview.
- The preview is never a light-only GitHub page in a dark theme.

### Read mode

- Rendered document only; 68ch; read-only.
- Clicking “Edit” or pressing `Cmd+1` returns to Write at the corresponding
  source position.
- Links, task checkboxes, code copy, and footnote backlinks are interactive.
- The mode is visibly read-only: no caret, no selection, no insertion.

### Command palette

- Opens at 14% from the top, 640px wide, 14px radius, raised surface, strong
  border, shadow.
- Input 48px; groups Recent/Files/Headings/Actions/Settings; results 44px.
- Selected row: accent-soft + 2px accent left bar.
- Shortcut chip on the right; footer hints; empty state.
- Fuzzy match; recent/frequent first on empty query; no more than 50 visible
  results (virtualize beyond that).
- Keyboard: ↑/↓, Enter, Esc, Home/End, Page Up/Down. Focus is trapped; focus
  returns to the previous element on close.
- Screen reader: combobox + listbox pattern; result count announced politely.

### Quick open

- Same visual language as the palette but file-first.
- Shows file name, relative path, and a file icon.
- Recent files first; then path matches; then fuzzy content matches later.
- `Cmd+P` opens; typing a path with `/` narrows by segments.
- Enter opens in the current tab if the file is already open, otherwise a new
  tab.

### Search

- In-document search uses the CodeMirror panel, restyled to the app tokens.
- Workspace search uses a right-side or sidebar panel with:
  - query field
  - case/word/regex toggles
  - include/exclude globs
  - result count
  - grouped results with file, line, snippet, and match highlight
- Results are keyboard navigable; Enter opens the match at the exact line and
  column.
- Search never sends content over the network.
- Empty result: “No matches in this workspace.” with a clear query action.

### Settings

- 760×560 modal, 180px left nav, live preview of changes.
- Sections: General, Appearance, Editor, Workspace, Shortcuts, About.
- Search filters settings; each row has a one-sentence help line.
- No Save button; “Restore defaults” per section.
- Close with Esc, the X, or clicking the backdrop. Changes are already applied.

### Modals

- Close/conflict/delete/save-as: 480px, 14px radius, serif title 18px.
- Primary action on the right; destructive action in danger color; cancel ghost.
- Focus is trapped; Esc cancels; focus returns to the trigger.
- The body names the file and the consequence. No vague “Are you sure?”

### Toasts

- Bottom-right, 320px, raised surface, 1px border, shadow 2.
- Icon + message + optional action + close.
- Success `role="status"`; error `role="alert"`; 4s auto-dismiss; max 3 stacked.
- Never use a toast for a decision that needs user input.

## 6. Flows

### First run

1. App opens to Welcome (no file).
2. Focus is on **New document**.
3. User opens a file/folder or creates a document.
4. If a folder is opened, the sidebar appears and the welcome guide is offered.
5. First successful save shows a subtle toast: “Saved. Autosave is on.”

### Open a file

1. `Cmd+O`, menu, palette, drag-drop, or OS “Open with”.
2. If the current document is dirty, flush it first; a failed save aborts.
3. Rust validates extension, size, encoding, canonical path.
4. The document opens in the active tab or a new tab.
5. Cursor/scroll restore if known; otherwise start at the top.
6. A missing/binary/oversized file shows an error toast and keeps the current
   document.

### Open a folder

1. `Cmd+Shift+O`, menu, palette, or drag-drop.
2. Rust canonicalizes and lists the top level; the tree loads lazily.
3. Sidebar opens; current document stays open.
4. Empty folder shows “No Markdown files here.”
5. A folder with dots in its name is still a folder; `get_path_kind` decides.

### Create and save

1. `Cmd+N` creates an untitled tab.
2. User types; autosave writes a recovery draft, not a file.
3. `Cmd+S` opens Save As for an untitled document.
4. On save, the tab title/path update, the file appears in the tree, and the
   draft is removed.
5. Cancel leaves the document untitled and dirty.

### Edit, autosave, conflict

1. Keystroke updates the Zustand document and the CodeMirror state.
2. Autosave timer (1.5s) saves if modified and path exists.
3. Before write, Rust checks mtime/status.
4. If the file changed on disk, save is refused; a banner appears with Review,
   Reload, Keep mine.
5. If the user keeps typing during a write, the new content remains dirty; the
   UI never says “Saved” for content that was not written.
6. On success, status becomes “Saved” and mtime updates.

### Close

1. Closing a dirty tab opens the tab close prompt.
2. Closing a dirty window opens the save-all prompt with a list.
3. Save retries once if edits arrive during the write.
4. Discard is explicit; Cancel returns to the document.
5. The window is destroyed only after success or explicit discard.

### Search and navigate

1. `Cmd+F` for in-document; `Cmd+Shift+F` for workspace.
2. Type a query; results update after a short debounce.
3. Arrow keys move; Enter opens the match.
4. `Esc` closes the panel and restores editor focus.
5. The outline follows the cursor independently of search.

### Switch modes and focus

1. `Cmd+1/2/3` switches Write/Split/Read.
2. The status-bar segment reflects the active mode.
3. `F8` toggles focus mode; `Esc` exits.
4. Typewriter mode is a toggle in the status bar or Settings → Editor.
5. Zen hides all chrome; a small floating hint says “Esc to exit.”

### Export

1. Palette or File → Export.
2. Choose HTML, PDF/Print, or Markdown/HTML copy.
3. For PDF, the system print dialog opens with the print stylesheet.
4. For HTML, a native save dialog chooses the destination.
5. Success toast with “Show in folder”; failure explains the path/permission.

## 7. States

| State | Where | Treatment |
| --- | --- | --- |
| Empty welcome | No file | Welcome screen, primary New document, recent list |
| Empty workspace | Folder with no Markdown | “No Markdown files here.” + Open another folder |
| Empty preview | Empty document | “Nothing to preview yet.” centered tertiary |
| Empty outline | No headings | “Add a heading to see the outline.” |
| Empty search | No matches | “No matches in this workspace.” + Clear |
| Loading tree | Folder expanding | Skeleton rows only if >200ms; no spinner for local files |
| Loading search | Workspace search | Inline progress in the result header; results stream in |
| Loading export | PDF/HTML | Button busy state + cancel where possible |
| Save error | Write failed | Status “Save error”, toast, content preserved, Retry action |
| Conflict | File changed on disk | Banner above editor; Review/Reload/Keep mine |
| Large file | >2MB | Preview paused notice; Render preview action; status shows size |
| Read-only | Read mode | No caret; Edit button; task/link interactions allowed |
| Missing recent | Welcome | Greyed row + Remove from recent |
| Missing file at restore | Tab | “File not found” tab with Locate/Remove |
| Offline | Update check only | App works fully; update check shows “Offline” and retries later |
| Reduced motion | All | No non-essential transitions; instant focus/selection |
| High contrast | All | Token overrides; no color-only status |

## 8. Interaction rules

### Keyboard

- All shortcuts are defined in [`KEYBOARD.md`](KEYBOARD.md).
- `Cmd/Ctrl+B` is **bold**, never sidebar. Sidebar is `Cmd/Ctrl+\`.
- `Cmd/Ctrl+K` is **insert link**, not the palette. Palette is
  `Cmd/Ctrl+Shift+P`.
- `Cmd/Ctrl+P` is quick open; `Cmd/Ctrl+Shift+F` is workspace search.
- Shortcuts are shown in tooltips, menus, and palette results.
- A `?` overlay (or Help → Keyboard shortcuts) shows the full map.

### Mouse

- Click selects; double-click selects a word; triple-click selects a paragraph.
- Drag selects text; drag a file in the tree to move it (with confirmation).
- Double-click the split divider resets it; drag resizes.
- Middle-click a tab closes it.
- Right-click opens a context menu (native for text, styled for app actions).

### Focus

- Focus ring is always visible and uses the accent token.
- Opening a modal/palette traps focus; closing restores it to the trigger.
- Switching tabs does not steal focus from the editor unless the user clicked
  the tab.
- The preview is not focusable as a document; interactive elements inside it
  are.

### Drag and drop

- File/folder onto the window → open in a tab/workspace.
- Image into the editor → save to `assets/` and insert a relative link.
- File in the tree → move within the workspace after confirmation.
- Drop target is highlighted with an accent-soft fill and a 1px accent border.

### Tooltips

- 400ms delay; 12px text; shortcut on the right; never cover the target.
- Icon-only buttons always have a label and a tooltip.
- Tooltips are not the only place an action is documented.

### Selection and caret

- Caret is 2px accent; selection is accent at 18–22% opacity.
- The active line has a barely visible surface tint; no strong highlight.
- Markdown markers dim to tertiary, never disappear entirely in Write mode.
- In Read mode there is no caret.

### Motion

- 120ms hover/focus, 180ms panels, 240ms modals.
- Ease `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- No bounce, parallax, or looping decoration.
- Reduced motion removes non-essential transitions.

## 9. Microcopy

| Context | Copy |
| --- | --- |
| Welcome headline | “Write in Markdown. Keep your files.” |
| Welcome subhead | “Open a document, or bring a folder. Everything stays on your computer.” |
| Welcome privacy | “No account. No telemetry. Plain Markdown.” |
| Empty workspace | “No Markdown files here.” |
| Empty preview | “Nothing to preview yet.” |
| Empty outline | “Add a heading to see the outline.” |
| Empty search | “No matches in this workspace.” |
| Save success | “Saved just now.” |
| Saving | “Saving…” |
| Unsaved | “Unsaved” |
| Save error | “Couldn't save. Your edits are still here.” |
| Conflict banner | “This file changed on disk. Your edits are still here.” |
| Conflict actions | “Review changes”, “Reload from disk”, “Keep mine” |
| Delete file | “Move ‘{name}’ to Trash?” |
| Large file | “Preview paused for large document.” |
| Missing file | “This file moved or was deleted.” |
| Offline update | “Couldn't check for updates. You're offline.” |

Rules: sentence case; no exclamation marks; no “Oops”; no anthropomorphism; no
marketing adjectives; name the object and the action.

## 10. Responsive behavior

| Width | Layout |
| --- | --- |
| ≥1200px | Sidebar + document + inspector |
| 900–1199px | Sidebar + document; inspector overlay |
| <900px | Sidebar drawer; split becomes Write/Read tabs; status bar trims |
| <640px | Single column; welcome actions stack; palette full-width minus 16px |

- At 200% zoom (1280×800), the shell reflows and no label clips.
- The editor/preview never cause page-level horizontal scroll.
- The palette max-width is `min(640px, calc(100vw - 32px))`.
- Settings becomes full-screen minus 24px on narrow windows.

## 11. Platform conventions

### macOS

- Native traffic lights, menu bar, Services, `open` events, standard shortcuts.
- `Cmd+,` opens Settings.
- Window title reflects the active document; proxy icon can reveal the file.
- Full-screen and Stage Manager behave natively.

### Windows

- Native caption buttons; Snap Layouts; menu bar.
- `Ctrl+,` opens Settings.
- Jump list recent files when available.
- High-contrast mode and OS text scaling respected.

### Linux

- Native decorations; menu bar; desktop file associations.
- Portal file dialogs on Flatpak.
- Test with GNOME/WebKitGTK and KDE/WebKitGTK font rendering.

## 12. Accessibility in UX

See [`ACCESSIBILITY.md`](ACCESSIBILITY.md). The UX non-negotiables:

- Keyboard path for every flow.
- Visible focus and restored focus.
- No color-only status.
- No `aria-live` preview.
- Reduced motion and 200% zoom.
- Semantic controls, not clickable divs.
- Accessible names for every icon-only control.

## 13. UX review checklist

Before a UI change is considered done:

- [ ] The primary action is obvious in every state.
- [ ] The writing surface has no permanent toolbar.
- [ ] The editor and preview share theme/typography.
- [ ] Empty, loading, error, conflict, read-only, and large-file states are designed.
- [ ] The flow works with keyboard only.
- [ ] Focus is visible and restored.
- [ ] Hover/focus/active/disabled states exist.
- [ ] Light, dark, narrow, and 200% zoom are checked.
- [ ] Copy follows the microcopy rules.
- [ ] No emoji icons, gradients, glass, or decorative blobs.
- [ ] The shortcut is shown in the menu/tooltip/palette.
- [ ] A screenshot is attached to the PR.
