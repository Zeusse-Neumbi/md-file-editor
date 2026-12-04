# Architecture

MD Editor is a Tauri 2 application with a React renderer and a Rust core. The renderer never
touches the filesystem; Rust owns path handling, file I/O, and validation.

```mermaid
flowchart LR
    UI[React 19 + CodeMirror 6] -->|typed wrappers| IPC[src/lib/ipc.ts]
    IPC -->|invoke| CMD[Tauri commands]
    CMD --> FS[(Local filesystem)]
    UI --> MD[marked + DOMPurify]
    MD --> PREVIEW[Preview pane]
```

## Module map

| Layer | Location | Responsibility |
| --- | --- | --- |
| UI | `src/components/` | Layout, editor, preview, sidebar, title bar, toast |
| State | `src/stores/useEditorStore.ts` | File, workspace, save queue, conflict state, UI flags, toast |
| Hooks | `src/hooks/` | Autosave debounce and debug startup target |
| IPC client | `src/lib/ipc.ts` | The only frontend surface for Tauri commands |
| Markdown | `src/lib/markdown.ts` | GFM rendering, syntax highlighting, DOMPurify sanitization |
| File picker | `src/lib/filePicker.ts` | Native dialog wrappers that feed store actions |
| Rust entry | `src-tauri/src/lib.rs` | Plugin registration, command registry, app setup |
| Rust commands | `src-tauri/src/commands/` | File and app operations |
| Rust models | `src-tauri/src/models.rs` | Serialized request/response shapes |
| Capabilities | `src-tauri/capabilities/default.json` | Frontend permissions for Tauri plugins |

## Data flow

### Open a file

1. `pickFile()` or a Tauri drag-drop event produces a path. Drops are classified with
   `get_path_kind`, so a folder name containing dots is still a folder.
2. If the current document is dirty, `useEditorStore.openFile(path)` flushes it first; a failed
   save aborts the switch.
3. Rust `open_file` validates the Markdown extension, size (5 MB), UTF-8 content, canonicalizes
   the path, and records it as the only writable file.
4. The store sets `currentFilePath`, `currentContent`, `savedContent`, and `lastKnownMtime`;
   `isModified` resets.
5. `Editor` rebuilds its CodeMirror state (clearing undo history) and `Preview` re-renders after
   200 ms.

### Edit and preview

1. CodeMirror's update listener calls `updateContent`.
2. The store updates `currentContent`, `isModified`, and `saveStatus`.
3. `Preview` debounces rendering by 200 ms.
4. `marked` renders GFM, the registered `highlight.js` languages highlight code, and DOMPurify
   sanitizes the HTML.
5. Preview clicks open web/mail links externally; relative images resolve through the scoped
   asset protocol. Relative links and local/active schemes are blocked.

### Autosave and save

1. `useAutosave` watches `currentContent`, `isModified`, `saveStatus`, and `currentFilePath`.
2. A 1.5-second timer calls `saveFile`; writes are serialized through a module-level queue.
3. Before writing, the store checks `check_file_status` against `lastKnownMtime`. If another app
   changed or removed the file, the save is refused and a conflict modal offers Reload, Overwrite,
   or Cancel.
4. Rust writes atomically (temporary file, flush, rename) and only within the current file or open
   workspace.
5. `Ctrl/Cmd+S` works from anywhere in the window, not only when the editor has focus.
6. Closing a modified window shows Save, Discard, and Cancel; the window is destroyed only after a
   successful save or an explicit discard.

### Open a folder

1. `pickFolder()` or a drop event produces a path.
2. `openDirectory` calls Rust `open_directory`, which lists one directory level.
3. The store sets `workspacePath` and `fileTree`, opens the sidebar, and keeps the current file.

Directory entries are shown but not navigable; recursive trees are a non-goal for now.
The sidebar hides non-Markdown files.

### Debug startup

In debug builds, `useStartupTarget` calls `get_dev_startup_target` once. If
`MD_EDITOR_OPEN_PATH` points to a file or folder, the store opens it through the same
`openFile`/`openDirectory` actions. Release builds return `null`.

## State model

`useEditorStore` is the single source of truth:

| Field | Meaning |
| --- | --- |
| `currentFilePath` | Absolute path of the open file, or `null` |
| `currentContent` | Live editor content |
| `savedContent` | Last successfully written content |
| `isModified` | `currentContent !== savedContent` |
| `lastKnownMtime` | On-disk mtime (ms) after the last open/save |
| `externalChangeDetected` | A save was refused because the file changed on disk |
| `conflictRevision` | Increments when a new conflict must reopen the dialog |
| `workspacePath` | Open folder, or `null` |
| `fileTree` | Top-level entries for the workspace |
| `isSidebarOpen` | Sidebar visibility |
| `isAutosaveEnabled` | Internal autosave flag (always on today) |
| `saveStatus` | `saved`, `saving`, `unsaved`, or `error` |
| `toastMessage` / `toastType` | Transient notification |

## IPC contract

Every command is registered in `src-tauri/src/lib.rs` and wrapped in `src/lib/ipc.ts`.
`npm run check:ipc` compares the two lists.

| Command | Rust | TypeScript | Arguments | Returns |
| --- | --- | --- | --- | --- |
| `open_file` | `commands::file::open_file` | `openFile` | `{ path }` | `FileState` |
| `save_file` | `commands::file::save_file` | `saveFile` | `{ path, content }` | `void` |
| `open_directory` | `commands::file::open_directory` | `openDirectory` | `{ path }` | `FileEntry[]` |
| `check_file_status` | `commands::file::check_file_status` | `checkFileStatus` | `{ path }` | `[exists, mtimeMs]` |
| `get_path_kind` | `commands::file::get_path_kind` | `getPathKind` | `{ path }` | `PathKind` |
| `get_app_version` | `commands::app::get_app_version` | `getAppVersion` | none | `string` |
| `get_app_name` | `commands::app::get_app_name` | `getAppName` | none | `string` |
| `get_dev_startup_target` | `commands::app::get_dev_startup_target` | `getDevStartupTarget` | none | `StartupTarget \| null` |

Serialized shapes:

```ts
interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  is_markdown: boolean;
}

interface FileState {
  path: string;
  content: string;
  is_modified: boolean;
}

interface StartupTarget {
  path: string;
  is_dir: boolean;
}

type PathKind = "file" | "directory" | "missing";
```

`get_dev_startup_target` is debug-only: it reads `MD_EDITOR_OPEN_PATH`, returns `null` in
release builds, and exists so agents can launch into a known file or folder without driving
a native dialog. Use an absolute path (or `$PWD/...`); the app process runs from `src-tauri`.

## Error handling

Rust commands return `Result<T, String>`. Tauri rejects the frontend promise with that string.
The store catches errors, switches to the `error` save status where relevant, and shows a toast.
Preserve the `typeof err === "string"` fallback; do not assume an `Error` instance.

## Security boundaries

- Markdown is untrusted; `renderMarkdown` is the only path to `dangerouslySetInnerHTML`.
- Custom Tauri commands are allowed by default for the app webview, so validation belongs in
  Rust. The unused `fs` plugin capability and scope were removed; saves are restricted to the
  canonical current file or workspace root.
- Saves are atomic and reject symlink escapes, dangling links, missing parents, and non-Markdown
  paths.
- The MCP bridge is compiled in but only registered in debug builds, on `127.0.0.1`.
- The CSP and the image-only asset-protocol scope are defined in `src-tauri/tauri.conf.json`.

See `docs/SECURITY_MODEL.md` for the full trust model.

## Testing seams

| Layer | Tool | What it proves |
| --- | --- | --- |
| Rust commands | `cargo test` + `tempfile` | Path handling, canonicalization, atomic writes, symlink escapes |
| Store | Vitest | Save queue, races, conflicts, state transitions |
| Components | Vitest + Testing Library | Rendering, modals, shortcuts, preview links/images |
| Browser E2E | WebdriverIO Tauri browser mode | Full renderer flow with mocked IPC |
| Desktop verification | Tauri MCP | Real webview, screenshots, console, IPC |

Current totals: 145 frontend tests, 40 Rust tests, and 3 browser E2E specs. `npm run verify` is the
required local gate; `npm run test:e2e` is required for renderer or user-flow changes.

See `docs/TESTING.md` for commands and recipes.
