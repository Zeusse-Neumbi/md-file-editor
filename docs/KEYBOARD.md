# Keyboard map

MD Editor is keyboard-complete. This table is the contract; menus, tooltips, and
the command palette must show the same bindings. `Mod` means `Cmd` on macOS and
`Ctrl` on Windows/Linux.

## Global

| Shortcut | Action |
| --- | --- |
| `Mod+N` | New document |
| `Mod+O` | Open file |
| `Mod+Shift+O` | Open folder |
| `Mod+S` | Save |
| `Mod+Shift+S` | Save as |
| `Mod+W` | Close tab |
| `Mod+Shift+W` | Close window |
| `Mod+Shift+T` | Reopen closed tab |
| `Ctrl+Tab` | Next tab |
| `Ctrl+Shift+Tab` | Previous tab |
| `Ctrl+1..9` (macOS) / `Alt+1..9` (Win/Linux) | Go to tab 1–9 |
| `Mod+P` | Quick open |
| `Mod+Shift+P` | Command palette |
| `Mod+,` | Settings |
| `Mod+Shift+L` | Toggle light/dark theme |
| `Mod+=` | Increase editor font size |
| `Mod+-` | Decrease editor font size |
| `Mod+0` | Reset editor font size |

## View

| Shortcut | Action |
| --- | --- |
| `Mod+1` | Write mode |
| `Mod+2` | Split mode |
| `Mod+3` | Read mode |
| `Mod+\` | Toggle sidebar |
| `Mod+Shift+I` | Toggle inspector |
| `F8` | Toggle focus mode |
| `Mod+Shift+Y` | Toggle typewriter mode |
| `Mod+Shift+Enter` | Toggle zen mode |
| `Esc` | Exit focus/zen, close palette/search/modal |

> **Conflict resolved:** `Mod+B` is **bold**, not sidebar. `Mod+K` is **insert
> link**, not the palette. This follows writing-app conventions and avoids the
> most common shortcut collision in Markdown editors.

## Editing

| Shortcut | Action |
| --- | --- |
| `Mod+B` | Bold |
| `Mod+I` | Italic |
| `Mod+Shift+X` | Strikethrough |
| `Mod+E` | Inline code |
| `Mod+K` | Insert link |
| `Mod+Shift+K` | Insert image |
| `Mod+Shift+7` | Ordered list |
| `Mod+Shift+8` | Bullet list |
| `Mod+Shift+9` | Task list |
| `Mod+Alt+1..6` | Heading 1–6 |
| `Mod+Shift+.` | Blockquote |
| `Mod+Alt+C` | Code block |
| `Mod+Alt+T` | Table |
| `Mod+Enter` | Toggle task checkbox |
| `Tab` | Indent list item / accept completion |
| `Shift+Tab` | Outdent list item |
| `Alt+Up/Down` | Move line up/down |
| `Mod+]` / `Mod+[` | Indent / outdent |
| `Mod+D` | Select next occurrence |
| `Mod+Shift+V` | Paste as plain text |
| `Mod+Z` / `Mod+Shift+Z` | Undo / redo |
| `Mod+A` | Select all |
| `Mod+C` / `Mod+X` / `Mod+V` | Copy / cut / paste |

## Find and navigation

| Shortcut | Action |
| --- | --- |
| `Mod+F` | Find in document |
| `Mod+Alt+F` | Replace in document |
| `Mod+Shift+F` | Search workspace |
| `Mod+G` | Go to line |
| `Enter` | Open selected search/palette result |
| `Shift+Enter` | Open result in a new tab |
| `Esc` | Close search/palette and restore focus |

## Export and print

| Shortcut | Action |
| --- | --- |
| `Mod+Shift+E` | Export HTML |
| `Mod+Alt+P` | Print / export PDF |
| `Mod+Shift+C` | Copy as HTML |

## Platform differences

| Action | macOS | Windows/Linux |
| --- | --- | --- |
| Command modifier | `Cmd` | `Ctrl` |
| Settings | `Cmd+,` | `Ctrl+,` |
| Close window | `Cmd+Shift+W` | `Ctrl+Shift+W` |
| Full screen | OS `Ctrl+Cmd+F` | `F11` |
| Emoji picker | OS `Ctrl+Cmd+Space` | OS-specific |
| Menu bar | App menu + menu bar | In-window menu bar |

## Shortcut rules

1. **No destructive shortcut without confirmation.** `Mod+Backspace` does not
   delete a file; delete is a menu/palette action with a confirmation.
2. **No OS conflict.** Do not bind `Mod+Space`, `Mod+Tab`, `Alt+F4`, `Cmd+Q`, or
   `Ctrl+Alt+Delete`.
3. **One meaning per chord.** `Mod+1/2/3` are modes everywhere. Tab jumps use
   `Ctrl+1..9` on macOS and `Alt+1..9` on Windows/Linux when tabs are present;
   the palette always offers “Go to tab N.” `Ctrl+Tab` cycles tabs.
4. **Discoverability.** Every shortcut appears in the native menu, the tooltip,
   or the palette result. The full map is available from Help → Keyboard
   shortcuts and the `?` overlay.
5. **Custom bindings are a later feature.** The default map is stable first.
6. **Input methods win.** Never intercept a key while an IME composition is
   active. Check `event.isComposing` before handling shortcuts.
7. **Accessibility.** Shortcuts are additive, never the only path. Every action
   has a visible menu/palette entry.

## CodeMirror defaults to preserve

These are already provided by CodeMirror and should not be rebound:

- `Mod+F` search (we restyle the panel; the command stays).
- `Mod+G` / `F3` find next.
- `Mod+Shift+G` / `Shift+F3` find previous.
- `Mod+Alt+G` go to line.
- `Mod+D` select next occurrence.
- `Alt+Up/Down` move line.
- `Mod+/` toggle comment (where supported).

## Keymap tests

- Unit-test the global handler for `Mod+B`, `Mod+K`, `Mod+\`, `Mod+Shift+P`,
  `Mod+F`, and `Mod+1/2/3`.
- Assert that `Mod+B` never toggles the sidebar.
- Assert shortcuts are ignored while a modal/palette is open, except `Esc`.
- E2E: open palette by keyboard, filter, run an action, verify focus returns.
- Desktop: verify macOS `Cmd` and Windows/Linux `Ctrl` variants on the real
  webview.
