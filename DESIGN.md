# MD Editor Design System

> **OpenDesign contract.** This file is the brand and interface contract for
> MD Editor. It was produced with the OpenDesign workflow (`design-brief` →
> `frontend-design` → `impeccable-design-polish` → `web-design-guidelines`) and
> adapted from the bundled `warm-editorial` design system. The brief is in
> [`design/open-design-brief.md`](design/open-design-brief.md). The runnable
> prototype is in [`design/prototype/index.html`](design/prototype/index.html).

## 1. Visual theme and atmosphere

**Direction:** a warm editorial page inside a quiet desktop workspace.

MD Editor should feel like a well-set manuscript on a desk, not like a code
editor with a Markdown plugin. The canvas is warm paper, the text is ink, the
single accent is terracotta, and the chrome is deliberately thin. The interface
has three visual weights only:

1. **Document** — prose, headings, code, and the cursor.
2. **Selection** — the active file, the active heading, the focused control.
3. **Chrome** — the minimum structure needed to move around.

Everything else recedes.

**References:** Monocle and Cereal page rhythm; iA Writer's focus on type;
Craft's document-first composition; Linear's restraint in chrome; Bear's
warmth without cuteness.

**Not this:** purple-blue gradients, glass cards, neon accents, emoji icons,
oversized rounded cards, decorative blobs, dashboard density, fake window
controls, or a white preview next to a dark editor.

## 2. Color palette and roles

The palette is semantic. Components must use roles, never raw hex values.
`paper` is the light theme; `graphite` is the dark theme.

| Role | Token | Paper | Graphite | Use |
| --- | --- | --- | --- | --- |
| Canvas | `--canvas` | `#FAF7F1` | `#171513` | Editor and preview background |
| Surface | `--surface` | `#F2ECE2` | `#1E1B18` | Sidebar, inspector, status bar |
| Raised | `--surface-raised` | `#FFFDF8` | `#26221E` | Palette, modals, active tab, code blocks |
| Sunken | `--surface-sunken` | `#F5EFE5` | `#141210` | Search wells, inset areas |
| Primary text | `--text-primary` | `#201C18` | `#EAE4DA` | Body, headings, active labels |
| Secondary text | `--text-secondary` | `#5F574E` | `#B3A99C` | Descriptions, metadata |
| Tertiary text | `--text-tertiary` | `#6E6459` | `#948A7D` | Placeholders, dimmed markers |
| Border | `--border` | `#E2D8CA` | `#332E28` | Hairlines, dividers |
| Strong border | `--border-strong` | `#D2C3B1` | `#463E35` | Inputs, focus-adjacent edges |
| Accent | `--accent` | `#A6532F` | `#E09166` | Cursor, links, active tab, selection |
| Accent hover | `--accent-hover` | `#8C4426` | `#F0A77C` | Hover and pressed accent |
| Accent soft | `--accent-soft` | `#F7EBE2` | `#3A2A22` | Selected row, selected tab, callout tint |
| Accent contrast | `--accent-contrast` | `#FFFDF8` | `#1A1512` | Text on accent fill |
| Selection | `--selection` | `rgba(166, 83, 47, 0.18)` | `rgba(224, 145, 102, 0.22)` | Text selection |
| Success | `--success` | `#46704D` | `#7FB08A` | Saved, success |
| Warning | `--warning` | `#8F5F18` | `#D6A85A` | Unsaved, caution |
| Danger | `--danger` | `#B33A3A` | `#E07A7A` | Error, destructive action |
| Code background | `--code-bg` | `#F1E8DB` | `#211D19` | Inline code and fenced code |
| Code border | `--code-border` | `#E4D8C7` | `#3A342D` | Code block edge |
| Focus ring | `--focus-ring` | `rgba(166, 83, 47, 0.45)` | `rgba(224, 145, 102, 0.50)` | `:focus-visible` ring |

### Color rules

- One accent per viewport. Terracotta may mark the active file, the cursor, the
  primary action, and links, but not all at full saturation at once.
- Never use pure black or pure white as a surface.
- Elevation in dark mode is a lighter surface, not a stronger shadow.
- Status color is always paired with an icon or text. Color alone never carries
  meaning.
- Accent fills use `--accent-contrast` for text; never white by assumption.
- Disabled text is `--text-tertiary` at 70% opacity, never a new gray.

## 3. Typography

### Families

| Role | Family | Fallback | Why |
| --- | --- | --- | --- |
| UI | Inter | `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | Precise, neutral, excellent at 12–14px |
| Prose and display | Newsreader | `"Iowan Old Style", Charter, Georgia, serif` | Editorial voice with a real italic |
| Code and data | JetBrains Mono | `"SFMono-Regular", Consolas, monospace` | Clear at small sizes, good numerals |

Inter and Newsreader are bundled OFL fonts. JetBrains Mono is OFL. If a font
fails to load, the fallback stack must preserve the same hierarchy. Do not use
more than two personality faces; mono is a utility face.

### Scale

| Role | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Micro label | 11px | 600 | 1.3 | 0.06em uppercase |
| UI small | 12px | 400/500 | 1.4 | 0 |
| UI base | 13px | 400/500 | 1.45 | 0 |
| UI emphasis | 14px | 600 | 1.4 | -0.005em |
| Editor prose | 17px | 400 | 1.7 | 0 |
| Preview prose | 18px | 400 | 1.72 | 0 |
| Document H1 | 2.0em | 600 | 1.2 | -0.02em |
| Document H2 | 1.6em | 600 | 1.25 | -0.015em |
| Document H3 | 1.35em | 600 | 1.3 | -0.01em |
| Welcome display | 34px | 500 | 1.15 | -0.02em |
| Code | 13.5px | 400 | 1.6 | 0 |
| Mono metadata | 11px | 500 | 1.4 | 0.01em |

### Typography rules

- The editor and preview use the **same prose face, size relationship, and
  line-height rhythm**. The preview is not a GitHub page.
- Body copy is never smaller than 13px in chrome or 17px in the editor.
- Editor measure: `76ch`. Preview measure: `68ch`. Welcome text: `52ch`.
- Headings use the serif face; UI labels use Inter. Do not set a heading in
  all-caps.
- Markdown markers (`#`, `**`, `[]()`) are `--text-tertiary` at rest and become
  `--text-secondary` on the active line. They are structure, not content.
- Inline code uses mono at 0.88em with `--code-bg` and 4px radius.
- Use tabular numerals for status-bar counts.
- No letter-spacing below `-0.025em`; no artificial small caps.

## 4. Spacing, grid, and layout

### Spacing scale

`4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · 64 · 96`

Use the smallest value that creates the intended separation. Prefer whitespace
over borders, and borders over shadows.

### App shell

| Region | Size | Notes |
| --- | --- | --- |
| App header | 48px | Brand, breadcrumb, document title, actions |
| Tab strip | 36px | Only visible with more than one document |
| Sidebar | 264px | 200–420px, resizable, remembered |
| Inspector | 280px | 240–360px, collapsible, Outline/Info |
| Status bar | 28px | Save, counts, cursor, mode, encoding |
| Content padding | 48px | 24px at narrow widths |
| Editor measure | 76ch | Centered in the pane |
| Preview measure | 68ch | Centered in the pane |
| Window default | 1280×820 | Minimum 900×600 |

### Layout principles

- The document is centered in its pane, not stretched edge to edge.
- The sidebar is optional. Single-file mode has no sidebar.
- The inspector is optional and secondary; the outline is also reachable from
  the command palette.
- The status bar is always present once a document is open. It never competes
  with the document: 12px text, one row, hairline top border.
- Split view is 55/45 by default, remembered per workspace. Double-click the
  divider to reset; keyboard resize is supported.
- At widths below 900px, split view becomes Write/Read tabs rather than two
  cramped panes.
- Hit areas are at least 28×28px; primary controls are 32px high.

## 5. Components

### App header

- Background `--canvas`, 1px bottom border, 48px.
- Left: 24px app mark (a page corner + caret, monochrome), then a two-line
  breadcrumb: workspace name in 11px uppercase tertiary, document title in
  13px primary.
- Center: nothing. The document title is the header.
- Right: ghost icon buttons for Search (`⌘⇧F`), Command palette (`⌘⇧P`), and a
  theme menu. Open file/folder live in the native File menu and the palette;
  do not repeat them as permanent buttons once the palette ships.
- On macOS, the OS traffic lights occupy the left inset. The app header starts
  after them; do not draw fake controls.

### Tabs

- 36px, `--surface`, 1px bottom border.
- Active tab: `--surface-raised`, primary text, 2px accent bottom line.
- Inactive tab: transparent, secondary text; hover `--surface-raised`.
- Dirty state: 6px accent dot before the title. Close button appears on hover
  or when active.
- Max width 220px; horizontal overflow with a `»` menu. Drag to reorder.
- The tab strip appears only when there is more than one tab.

### Sidebar

- 264px, `--surface`, 1px right border.
- Header: workspace name (13px, 600), a `+` icon button, and a collapse action.
- Filter field: 28px, `--surface-sunken`, search icon, placeholder “Filter
  files”. Filtering is local and immediate.
- Tree rows: 28px, 14px indent per level, 14px chevron, 15px file/folder icon.
- Active row: `--accent-soft` background, 2px accent left bar, primary text.
- Hover: `--surface-raised`. Focus: 2px focus ring inside the row.
- Empty state: “No Markdown files here.” plus “Open another folder.”
- Do not use emoji. Do not disable a directory button without explaining that
  nested folders are not expandable yet.

### Editor

- Background `--canvas`, no visible border except the split divider.
- 48px top padding; at least 40% of the viewport as scroll room below the last
  line.
- Prose 17px/1.7, measure 76ch, selection `--selection`, caret 2px accent.
- Markdown styling: headings serif and sized; bold 600; italic; links accent
  with underline on hover; blockquotes with a 2px accent-soft left rule; lists
  with accent markers; task checkboxes as 15px controls; inline code mono on
  `--code-bg`; fenced code on `--code-bg` with a 1px `--code-border` and 10px
  radius.
- Current line: a barely visible `--surface` tint, never a strong highlight.
- Line numbers are off by default; code-editor chrome is opt-in.
- Placeholder: “Start writing. Markdown works here.” in tertiary.
- Focus mode dims all but the active paragraph to 35% opacity; typewriter mode
  keeps the caret at 45% viewport height.

### Preview

- Background `--canvas`, same theme as the editor.
- 18px/1.72, measure 68ch, 48px padding.
- H1/H2 use the serif face and a subtle bottom rule only for H1/H2 when the
  document is long; do not reproduce GitHub's heavy borders everywhere.
- Links: accent, 1px underline at 40% opacity; hover underline solid.
- Blockquote: 3px accent-soft left rule, secondary text, no background fill.
- Code blocks: `--code-bg`, 1px `--code-border`, 10px radius, 16px padding,
  language label in 11px mono, copy button on hover.
- Tables: full width, 1px `--border` rules, no zebra striping by default;
  header row in 12px uppercase tertiary. Sticky header for long tables.
- Task lists: interactive checkboxes update the source. Checked text is
  secondary, not struck through.
- Callouts (`> [!NOTE]`, `[!TIP]`, `[!WARNING]`, `[!CAUTION]`) use a 3px left
  rule, a 14px icon, and a tinted surface at 40% of the accent/semantic color.
- Images: max-width 100%, 10px radius, 1px border; caption from alt text in
  12px tertiary.
- Footnotes: superscript accent number; footnote section separated by a
  hairline.
- Empty state: “Nothing to preview yet.” in tertiary, centered.

### Inspector

- 280px, `--surface`, 1px left border.
- Tabs: Outline / Info, 32px, underline active.
- Outline rows: 28px, indent by heading level (12px per level), active heading
  accent with a 2px left bar. Click scrolls the editor and preview.
- Info: word count, character count, reading time, paragraph count, cursor
  position, encoding, line endings, last saved.
- Collapsible with `⌘⇧O` (or the status-bar control). The inspector is never
  required for the primary flow.

### Status bar

- 28px, `--surface`, 1px top border, 12px text, `--text-secondary`.
- Left: save state with a 6px dot and text (“Saved”, “Saving…”, “Unsaved”,
  “Save error”). Use `aria-live="polite"` only for save-state changes.
- Center: words · characters · reading time. Clicking opens the Info panel.
- Right: cursor `Ln 12, Col 8` · mode segmented control `Write | Split | Read` ·
  `UTF-8 · LF`.
- The status bar is the home of mode switching, not the header.

### Command palette

- 640px wide, top 14%, `--surface-raised`, 14px radius, 1px `--border-strong`,
  `--app-shadow-3`, no blur.
- Backdrop: `rgba(20, 18, 16, 0.38)` in paper, `rgba(0, 0, 0, 0.55)` in graphite.
- Input: 48px, 16px Inter, no border, placeholder “Type a command or file…”.
- Results: 44px rows, 16px icon, title 14px, secondary hint, shortcut chip on
  the right in 11px mono.
- Group labels: 11px uppercase tertiary, 8px top margin.
- Selected row: `--accent-soft`, 2px accent left bar, primary text.
- Footer: 32px with `↑↓ navigate`, `↵ open`, `esc close`.
- Sections: Recent, Files, Headings, Actions, Settings. Fuzzy match on title and
  keywords; recency first when the query is empty.
- Use the combobox/dialog ARIA pattern; trap focus; restore focus on close;
  announce the result count politely.

### Welcome

- Centered 720px column on `--canvas`; no card, no illustration.
- 40px app mark; 34px serif headline “Write in Markdown. Keep your files.”
- 15px secondary sentence: “Open a document, or bring a folder. Everything stays
  on your computer.”
- Actions: primary “New document”, secondary “Open file”, ghost “Open folder”.
- Recent list: up to five files, 44px rows, file name + relative path + time.
- Drag-and-drop hint in 12px tertiary.
- Footer: “No account. No telemetry. Plain Markdown.” with a small shield icon.
- “Open the welcome guide” opens a bundled Markdown tour that demonstrates
  headings, lists, code, math, tables, and shortcuts.

### Settings

- 760×560 modal, `--surface-raised`, 14px radius.
- Left nav 180px: General, Appearance, Editor, Workspace, Shortcuts, About.
- Section title 18px serif; helper text 12px secondary.
- Inputs 32px, 1px `--border-strong`, 6px radius; focus ring accent.
- Toggles 28×16px, accent when on, 150ms transition.
- Changes apply live. No Save button. “Restore defaults” is a text action.
- Settings search filters sections and setting labels.

### Modals and toasts

- Modal: 480px, 14px radius, title 18px serif, body 13px, actions right.
  Destructive action uses `--danger`; cancel is ghost. `Esc` cancels; focus is
  trapped and restored.
- Toast: bottom-right, 320px, 10px radius, `--surface-raised`, 1px border,
  `--app-shadow-2`; icon, message, optional action, close. 4s auto-dismiss; stack up
  to 3; `role="status"` for success, `role="alert"` for errors.
- Confirm destructive file operations with a modal that names the file and the
  consequence. Never use a native `confirm()`.

### Empty, loading, and error states

- Each state has: 24px icon, 14px title, 13px explanation, one action.
- Loading: skeleton rows only if the operation can exceed 200ms; local file
  operations should show no spinner.
- Error: plain language, the affected path, and one recovery action. Never show
  a raw Rust error string as the only message.
- Conflict: a banner above the editor, not a modal, with “Review changes”,
  “Reload”, “Keep mine”. The modal is reserved for the close/overwrite decision.

## 6. Depth, elevation, and shape

| Token | Paper | Graphite |
| --- | --- | --- |
| `--app-shadow-1` | `0 1px 2px rgba(32, 28, 24, 0.05)` | `0 1px 2px rgba(0, 0, 0, 0.35)` |
| `--app-shadow-2` | `0 12px 32px rgba(32, 28, 24, 0.12)` | `0 16px 36px rgba(0, 0, 0, 0.45)` |
| `--app-shadow-3` | `0 24px 64px rgba(32, 28, 24, 0.18)` | `0 28px 72px rgba(0, 0, 0, 0.55)` |

- Radius: 6px controls, 10px panels/code, 14px modals/palette. No pill buttons
  except status chips.
- Borders are 1px at `--border`; strong borders only for inputs and the palette.
- Shadows are for floating layers only. The document surface is flat.
- No glassmorphism, no neumorphism, no inner bevels.

## 7. Motion

| Token | Duration | Use |
| --- | --- | --- |
| `--motion-fast` | 120ms | Hover, focus, checkbox, tab indicator |
| `--motion-base` | 180ms | Panel reveal, palette open, toast |
| `--motion-slow` | 240ms | Modal, inspector, split resize settle |

- Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Animate opacity and transform only; never animate width/height/top/left for
  frequent interactions.
- No bounce, no spring overshoot, no parallax, no decorative looping motion.
- `prefers-reduced-motion: reduce` removes all non-essential transitions and
  keeps focus/selection feedback instant.
- The cursor and selection must respond instantly; never transition them.

## 8. Iconography

- One family: 1.5px stroke, 16px default, 14px inline, 20px empty states.
- Use Lucide-compatible geometry. No emoji, no mixed filled/outlined sets.
- Every icon-only button has an `aria-label` and a tooltip with the shortcut.
- File icons: a single Markdown mark for `.md`/`.markdown`; a folder glyph for
  directories; a chevron for expand/collapse. No colored brand logos.
- Decorative icons are `aria-hidden="true"`.

## 9. Voice and microcopy

- Calm, precise, human. No exclamation marks. No “Oops!”. No cute empty states.
- Use sentence case for labels and buttons, except 11px section labels.
- Name the object and the action: “Open folder”, “Save as”, “Reload from disk”.
- Errors say what happened, what was preserved, and what to do next.
- Examples:
  - “This file changed on disk. Your edits are still here.”
  - “Saved just now.”
  - “No Markdown files here.”
  - “Nothing to preview yet.”
  - “Open a document, or bring a folder.”
- Never claim “AI-powered”, “blazing fast”, or “seamless” in the product UI.

## 10. Responsive and narrow-window behavior

- ≥1200px: sidebar + document + optional inspector.
- 900–1199px: sidebar + document; inspector becomes an overlay.
- <900px: sidebar becomes a drawer; split view becomes Write/Read tabs; status
  bar keeps only save state, word count, and mode.
- The command palette is max-width `min(640px, calc(100vw - 32px))`.
- No horizontal scrolling in the app shell. Code blocks and tables scroll
  inside their own containers.
- At 200% zoom, the shell must reflow without clipped labels; test at 1280×800
  with 200% zoom.

## 11. Accessibility baseline

- WCAG 2.2 AA: 4.5:1 for body text, 3:1 for large text and UI boundaries.
- Visible `:focus-visible` ring on every interactive element:
  2px solid `var(--focus-ring)` with a 2px offset. Compact rows use an inset
  ring (`outline-offset: -2px`).
- Full keyboard path: header → tabs → sidebar → editor → inspector → status.
- File tree uses the ARIA tree pattern (`role="tree"`, `treeitem`,
  `aria-expanded`, `aria-current`).
- Tabs use `role="tablist"`/`tab`/`tabpanel`.
- Palette uses the combobox/dialog pattern; results are announced politely.
- The preview is **not** an `aria-live` region. Announce only meaningful events.
- Respect `prefers-reduced-motion`, `prefers-contrast`, and OS font scaling.
- No text below 11px. No color-only status.
- Test with VoiceOver, NVDA, and Orca; test keyboard-only before merge.

## 12. Do's and don'ts

**Do**

- Use the token set exclusively.
- Let whitespace separate regions before adding a border.
- Keep the document visually dominant in every state.
- Use one accent and one serif/sans pairing.
- Design empty, loading, error, conflict, read-only, and large-file states.
- Show shortcuts in tooltips and the palette.
- Keep the writing surface free of permanent toolbars.

**Don't**

- Don't use gradients, glass, neon, or decorative blobs.
- Don't use emoji as icons.
- Don't use pure black or pure white.
- Don't use more than two personality typefaces.
- Don't put a white preview next to a dark editor.
- Don't animate layout properties or the caret.
- Don't hide essential actions only in the command palette.
- Don't add a setting without a clear sentence describing it.
- Don't use a modal for recoverable states; use a banner.
- Don't make the user choose a theme before they can write.

## 13. Implementation rules

- Canonical tokens live in `src/styles/tokens.css`; Tailwind maps them through
  `@theme inline` in `src/styles/globals.css`. Components use semantic utility
  names (`bg-canvas`, `text-secondary`, `border-subtle`, `bg-accent-soft`).
- No component may contain a raw hex color or a Tailwind palette class
  (`gray-300`, `white`, `black`). Use tokens.
- Do not add unlayered element resets such as `button { color: inherit; font: inherit; }`.
  Tailwind preflight already owns form inheritance; an unlayered reset beats the
  utility layer and silently breaks button colors and font sizes.
- Theme is set on `<html data-theme="paper|graphite">`; `system` resolves
  before paint and listens for OS changes.
- Editor and preview must import the same token sheet. The preview must not
  import a light-only highlight.js theme.
- New Markdown renderers must use the sanitizer pipeline and add sanitizer
  tests before they reach `dangerouslySetInnerHTML`.
- Every new screen needs: light, dark, narrow, empty, loading, error, focus,
  and reduced-motion coverage.
- Every new component gets a short entry in this file and a visual regression
  screenshot in `docs/design/screenshots/` (when that folder exists).

## 14. OpenDesign traceability

| Item | Value |
| --- | --- |
| Brief | `design/open-design-brief.md` |
| Design system base | OpenDesign `warm-editorial` (Apache-2.0) |
| Skills | `design-brief`, `frontend-design`, `impeccable-design-polish`, `web-design-guidelines` |
| Source commit | `de4359c6ee6b4f36f9585b7d6c146e26ccb7f2bf` |
| Prototype | `design/prototype/index.html` |
| Review checklist | WCAG 2.2 AA, Vercel Web Interface Guidelines, OpenDesign anti-AI-slop pass |

The design is intentionally opinionated. New features must extend this
contract, not bypass it. If a new feature needs a new visual pattern, add it
here first and review it against the principles above.
