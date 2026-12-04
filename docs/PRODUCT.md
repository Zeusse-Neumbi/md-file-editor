# Product behavior

MD Editor is a focused desktop Markdown editor: one file at a time, live preview, optional
workspace sidebar, autosave. This document is the behavior spec agents should implement and
test. If code and this document disagree, treat the document as intent and raise the conflict.

## Open a file

- Toolbar **Open file**, `Ctrl/Cmd+O`, or dropping a file opens a Markdown file.
- Accepted extensions: `.md` and `.markdown`, case-insensitive.
- A missing path, a directory, a binary file, a non-Markdown file, or a file over 5 MB produces a
  visible error toast and leaves the current file unchanged.
- If the current document has unsaved changes, opening another file saves it first. A failed save
  aborts the switch instead of discarding edits.
- Opening a file replaces the editor content, resets modification state, clears undo history, and
  sets the title path.
- In workspace mode, the opened file stays within the workspace; the sidebar highlights it.

## Open a folder

- Toolbar **Open folder**, `Ctrl/Cmd+Shift+O`, or dropping a folder opens a workspace.
- The sidebar lists the folder's top-level directories and Markdown files, directories first,
  then files, each alphabetically. Markdown files are selectable; directories are displayed but
  not navigable. Non-Markdown files are not shown.
- A folder with dots in its name (for example `notes.v2`) is still a folder.
- A workspace with no Markdown files shows "No markdown files found".
- Opening a folder opens the sidebar. `Ctrl/Cmd+B` toggles it when a workspace is open.

## Edit and preview

- The left pane is a CodeMirror Markdown editor; the right pane is the live preview.
- Preview uses GitHub Flavored Markdown, line breaks, tables, task lists, and syntax-highlighted
  fenced code blocks. Highlighting covers the bundled common languages (JavaScript/TypeScript,
  Rust, Python, shell, CSS, HTML/XML, JSON, YAML, TOML/INI, SQL, Dockerfile, diff, Markdown);
  other languages render as plain code.
- Preview updates 200 ms after the last edit.
- Rendered HTML is sanitized; scripts, event-handler attributes, arbitrary utility classes, and
  other active content never reach the DOM.
- Web and mail links open in the user's browser. Relative links and active/local schemes are
  blocked. Local relative images render through the scoped asset protocol; remote images are not
  fetched.
- Empty content renders an empty preview.

## Save and autosave

- Autosave runs 1.5 seconds after the last edit, and only when the content is modified and a file
  is open.
- `Ctrl/Cmd+S` saves immediately from anywhere in the window.
- Save status is visible: saved, saving, unsaved, or error.
- A failed save shows an error toast and leaves the content in the editor.
- Saves are atomic. A crash or failed write must not truncate the original file.
- If the file changed on disk since it was opened or last saved, the save is refused and a modal
  offers **Reload from disk**, **Overwrite**, or **Cancel**.
- Closing a window with unsaved changes prompts with **Save**, **Discard**, and **Cancel**.
  Save retries once if edits arrive during the write and keeps the window open on failure.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd+O` | Open file |
| `Ctrl/Cmd+Shift+O` | Open folder |
| `Ctrl/Cmd+S` | Save |
| `Ctrl/Cmd+B` | Toggle sidebar (workspace mode) |

## Non-goals

These are intentionally out of scope unless a new spec says otherwise:

- Multi-tab editing or multiple editor panes.
- Recursive workspace trees, renaming, creating, or deleting files.
- Search and replace across a workspace.
- Git integration or file watching.
- Network sync, accounts, telemetry, or AI features in the editor.
- Rendering raw HTML from files without sanitization.

## Known limitations

- The sidebar lists one directory level; nested folders are not expandable yet.
- Large documents render in one pass; virtualized preview is future work.
- Release packages are unsigned, so macOS and Windows show first-launch warnings.
- External changes are detected when a save is attempted; there is no live file watcher yet.
- Local images are limited to common image extensions under `$HOME`, `$DESKTOP`, or `$DOCUMENT`.
  Remote images are blocked by the CSP.
