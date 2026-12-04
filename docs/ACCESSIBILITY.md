# Accessibility

Target: **WCAG 2.2 AA** across the primary desktop flows. Accessibility is a
release gate, not a cleanup task. The visual contract is in
[`../DESIGN.md`](../DESIGN.md); the interaction contract is in [`UX.md`](UX.md).

## 1. Principles

1. **Keyboard parity.** Every action reachable by mouse is reachable by
   keyboard, with a visible focus indicator.
2. **Semantics first.** Use native elements (`button`, `a`, `label`, `input`,
   `table`) before ARIA. ARIA is for patterns the platform does not provide.
3. **No color-only meaning.** Saved/unsaved/error states always include text or
   an icon; links are underlined on hover; selection is not the only cue.
4. **Calm by default.** Reduced motion, high contrast, and OS font scaling are
   respected without a separate “accessible mode.”
5. **Predictable focus.** Opening a dialog/palette traps focus; closing restores
   it to the trigger. Focus never jumps into the preview while typing.
6. **Readable type.** 13px minimum in chrome, 17px in the editor, 4.5:1 body
   contrast, 1.7 prose line-height, 68–76ch measure.
7. **No surprise announcements.** The preview is never `aria-live`. Only save
   state, conflicts, and toasts announce.

## 2. Contrast

| Pair | Minimum | Token check |
| --- | --- | --- |
| Primary text on canvas | 4.5:1 | Paper 15.8:1; Graphite 14.4:1 |
| Secondary text on canvas | 4.5:1 | Paper 6.6:1; Graphite 7.9:1 |
| Tertiary text on surface | 4.5:1 | Paper 4.9:1; Graphite 5.1:1 |
| Accent text/links on canvas | 4.5:1 | Paper 5.0:1; Graphite 7.3:1 |
| Text on accent fill | 4.5:1 | Paper 5.3:1; Graphite 7.3:1 |
| UI boundaries | 3:1 | `--border-strong` and focus ring |
| Focus indicator | 3:1 against adjacent colors | 2px ring + 2px offset |

Rules:

- Do not use `--text-tertiary` for long body copy.
- Disabled states still need to be perceivable; pair opacity with a cursor and
  an accessible description.
- Test both themes, not just the default.
- The accent-soft selected row uses primary text; accent text on accent-soft is
  for icons/large text only, and must be re-checked if the token changes.

## 3. Keyboard

- Full map: [`KEYBOARD.md`](KEYBOARD.md).
- Logical order: header → tabs → sidebar → editor → inspector → status bar.
- `Tab` moves between controls; arrow keys move inside trees, tabs, palettes,
  and segmented controls.
- `Esc` closes the topmost overlay and restores focus.
- `Enter`/`Space` activate buttons; `Enter` opens palette/search results.
- No keyboard trap except intentional modal focus traps, which `Esc` always
  exits.
- IME composition: ignore shortcuts while `event.isComposing` is true.
- No shortcut is the only path; every action has a menu/palette entry.

## 4. ARIA patterns

| Surface | Pattern |
| --- | --- |
| File tree | `role="tree"`, `treeitem`, `aria-expanded`, `aria-current="page"`; roving tabindex |
| Tabs | `role="tablist"`, `tab`, `tabpanel`; `aria-selected`; arrow keys |
| Command palette | combobox + listbox; `aria-expanded`, `aria-controls`, `aria-activedescendant`; polite result count |
| Settings | `role="dialog"`, `aria-modal="true"`, labelled by title; focus trap |
| Modals | `role="dialog"`, `aria-modal="true"`, labelled title/description; initial focus on the safest action |
| Toasts | `role="status"` for success, `role="alert"` for errors; no focus steal |
| Status bar | `role="status"` only for save state; `aria-live="polite"` |
| Editor | CodeMirror’s textbox role; label “Markdown editor”; `aria-multiline="true"` |
| Preview | `aria-label="Preview"` region; no `aria-live` |
| Outline | `role="tree"` or list of links; `aria-current` for active heading |

## 5. Screen readers

Test at least:

- **VoiceOver** (macOS): welcome, open file, edit, save, conflict, palette,
  settings, read mode.
- **NVDA** (Windows): same flows.
- **Orca** (Linux): same flows.

Requirements:

- The document title is announced when it changes.
- Save state changes announce once, not per keystroke.
- The conflict banner is announced and its actions are reachable.
- The palette announces “N results” politely; the active option is announced.
- The file tree announces expanded/collapsed and current file.
- The editor announces its label and multiline role.
- Images in the preview expose alt text; decorative images are `alt=""`.
- Code blocks announce language when available.
- Toasts do not steal focus; errors use `role="alert"`.

## 6. Focus

- `:focus-visible` ring: 2px accent-in-canvas + 2px accent ring, offset 2px.
- In compact rows (tree, tabs, outline, palette), use inset focus (`-2px`) so
  the ring does not collide with adjacent rows.
- Focus is never hidden by `overflow: hidden` without a visible alternative.
- On tab switch, focus stays on the tab unless the user activates “Edit.”
- On palette close, focus returns to the element that opened it.
- On modal close, focus returns to the trigger.
- On file open, focus moves to the editor only if the user opened via the
  welcome screen or a file picker; opening from the tree keeps focus in the tree
  for fast navigation.

## 7. Motion and vestibular safety

- Respect `prefers-reduced-motion: reduce`: remove panel/modal/palette
  transitions; keep focus and selection instant.
- No parallax, looping decoration, or auto-playing motion.
- Motion is limited to opacity/transform and 120–240ms.
- The caret and selection never animate.
- A “Reduce motion” setting mirrors the OS preference for users who need it.

## 8. Zoom and text scaling

- Test at 200% browser/webview zoom on 1280×800.
- The shell reflows: sidebar becomes a drawer, inspector overlays, split becomes
  Write/Read tabs.
- No clipped labels, no overlapping controls, no horizontal page scroll.
- Editor and preview can scroll horizontally only inside code/tables.
- Respect OS font scaling; rem-based type scale.
- Minimum hit target 28×28px desktop, 32px primary; 44px on touch.

## 9. Images, math, and diagrams

- Every image needs alt text; missing alt text is a non-blocking lint warning.
- Decorative images use `alt=""`.
- KaTeX MathML exposes the math semantics; include a text fallback in the
  surrounding prose when the equation is essential.
- Mermaid diagrams get a text description from the code fence’s surrounding
  paragraph or an `accTitle`/`accDescr` when present. A diagram-only explanation
  is not sufficient for screen-reader users.
- Code blocks expose the language label; copy buttons have `aria-label`.

## 10. Testing matrix

| Layer | Tool | What it proves |
| --- | --- | --- |
| Tokens | Node contrast script | Every text/background pair meets its target |
| Components | Vitest + Testing Library | Roles, labels, focus order, keyboard handlers |
| Browser | axe-core in E2E | No serious/critical violations on primary screens |
| Manual | Keyboard-only pass | Every flow without a mouse |
| Manual | VoiceOver/NVDA/Orca | Announcements and focus restore |
| Visual | Screenshots at 100%/200% | No clipping or overlap |
| Platform | macOS/Windows/Linux | Native controls, menus, file dialogs |

Required checks before merging UI work:

- [ ] `npm run verify`
- [ ] `npm run test:e2e`
- [ ] Keyboard-only pass for the changed flow
- [ ] axe-core with no serious/critical issues
- [ ] Light/dark and 200% zoom screenshots
- [ ] Screen-reader check for new announcements or dialogs
- [ ] Contrast check for any new color token

## 11. Known risks

- WebKitGTK (Linux) has different spellcheck and IME behavior; test early.
- CodeMirror’s contenteditable accessibility depends on the webview; verify the
  textbox role and announcements on all platforms.
- Mermaid SVG can be verbose for screen readers; provide a text alternative and
  avoid `aria-live`.
- Custom titlebars can break window dragging/focus; prefer native decorations.
- Animated theme switches can flash; apply the theme before paint.
- Toasts that stack can cover the status bar; cap at three and keep them above
  the status bar.

## 12. Reporting

If an accessibility issue is found, open a private security issue only if it
exposes data; otherwise use a normal issue with steps, platform, screen reader,
and expected/actual behavior. Accessibility regressions block release.
