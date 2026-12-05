# ADR-0016: Command palette and keyboard-first navigation

- Status: Accepted
- Date: 2026-12-04
- Related: `docs/KEYBOARD.md`, `DESIGN.md`

## Context

The app is gaining tabs, search, modes, export, and settings. Permanent buttons
for every action would make the writing surface noisy. At the same time, hidden
actions are not discoverable.

## Decision

Adopt a keyboard-first power surface:

- `Mod+Shift+P` opens the command palette.
- `Mod+P` opens quick open.
- `Mod+K` inserts a link; `Mod+B` is bold; `Mod+\` toggles the sidebar.
- The palette groups actions, files, headings, and settings; it shows shortcuts,
  supports fuzzy matching, ranks recent/frequent first, and uses the combobox
  pattern.
- Every essential action also has a native menu or visible control. The palette
  is never the only path.
- A `?` overlay and Help → Keyboard shortcuts show the full map.

## Consequences

- Shortcut conflicts are treated as bugs.
- Menus, tooltips, and palette results must agree.
- The palette needs focus trap/restore, screen-reader announcements, and an
  empty state.
- IME composition must not trigger shortcuts.
- Custom keybindings are a later feature; the default map is stable first.
