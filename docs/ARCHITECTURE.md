# Architecture

MD Editor is a Tauri 2 application with a React renderer and a Rust core. The
renderer never touches the filesystem; Rust owns path handling, file I/O,
watching, search, and validation. This document describes the system as it is
and the target architecture; status is marked explicitly.

```mermaid
flowchart LR
    UI[React 19 + CodeMirror 6] -->|typed wrappers| IPC[src/lib/ipc.ts]
    IPC -->|invoke| CMD[Tauri commands]
    CMD --> FS[(Local filesystem)]
    CMD -->|events| UI
    UI --> MD[Markdown pipeline]
    MD --> PREVIEW[Preview pane]
    WATCH[notify watcher] --> CMD
    SEARCH[ignore + grep] --> CMD
```

## 1. Current architecture (v0.1)

| Layer | Location | Responsibility |
| --- | --- | --- |
| UI | `src/components/` | Layout, title bar, editor, preview, sidebar, toast, modals |
| State | `src/stores/useEditorStore.ts` | One document, workspace, save queue, conflict state, UI flags, toast |
| Hooks | `src/hooks/` | Autosave debounce, debug startup target |
| IPC client | `src/lib/ipc.ts` | The only frontend surface for Tauri commands |
| Markdown | `src/lib/markdown.ts` | GFM rendering, highlight.js, DOMPurify |
| Editor theme | `src/lib/editorTheme.ts` | CodeMirror typography, syntax colors, selection |
| Design tokens | `src/styles/tokens.css` | Paper/Graphite roles, type, spacing, motion |
| File picker | `src/lib/filePicker.ts` | Native dialog wrappers |
| Rust entry | `src-tauri/src/lib.rs` | Plugins, command registry, setup |
| Rust commands | `src-tauri/src/commands/` | File and app operations |
| Rust models | `src-tauri/src/models.rs` | Serialized request/response shapes |
| Capabilities | `src-tauri/capabilities/default.json` | Frontend permissions |

### Current data flow

#### Open a file

1. `pickFile()` or a Tauri drag-drop event produces a path. Drops are classified
   with `get_path_kind`, so a folder name containing dots is still a folder.
2. If the current document is dirty, `openFile(path)` flushes it first; a failed
   save aborts the switch.
3. Rust `open_file` validates the Markdown extension, size (5 MB), UTF-8
   content, canonicalizes the path, and records it as the only writable file.
4. The store sets `currentFilePath`, `currentContent`, `savedContent`, and
   `lastKnownMtime`; `isModified` resets.
5. `Editor` rebuilds its CodeMirror state (clearing undo history); `Preview`
   re-renders after 200 ms.

#### Edit and preview

1. CodeMirror's update listener calls `updateContent`.
2. The store updates `currentContent`, `isModified`, and `saveStatus`.
3. `Preview` debounces rendering by 200 ms.
4. `marked` renders GFM, `highlight.js` highlights code, DOMPurify sanitizes.
5. Preview clicks open web/mail links externally; relative images resolve
   through the scoped asset protocol. Relative links and local/active schemes
   are blocked.

#### Autosave and save

1. `useAutosave` watches content, modification state, save status, and path.
2. A 1.5-second timer calls `saveFile`; writes are serialized through a
   module-level queue.
3. Before writing, the store checks `check_file_status` against
   `lastKnownMtime`. If another app changed or removed the file, the save is
   refused and a conflict modal offers Reload, Overwrite, or Cancel.
4. Rust writes atomically (temporary file, flush, rename) and only within the
   current file or open workspace.
5. `Cmd/Ctrl+S` works from anywhere in the window.
6. Closing a modified window shows Save / Discard / Cancel.

## 2. Target architecture

The target keeps the same trust boundary and adds the structures needed for
tabs, a workspace, rich Markdown, and search.

```text
src/
├── components/          # Presentational + composed UI
├── features/
│   ├── documents/       # Document model, tabs, save queue, recovery
│   ├── workspace/       # Tree, index, watcher, file operations
│   ├── search/          # Find, workspace search, quick open
│   ├── command/         # Command registry, palette, keybindings
│   ├── markdown/        # Parser, renderers, sanitizer, source map
│   └── settings/        # Typed settings and theme
├── hooks/
├── lib/
├── stores/
└── styles/
    ├── tokens.css       # Canonical semantic tokens
    ├── globals.css
    └── preview.css
```

### Module responsibilities

| Module | Responsibility |
| --- | --- |
| `features/documents` | Document collection, tab order, per-document editor state, save queues, recovery, close-all |
| `features/workspace` | Tree model, lazy listing, file operations, watcher events, recent files |
| `features/search` | In-document find, workspace search, quick-open index, result ranking |
| `features/command` | Action registry, palette, shortcut map, native menu mirror |
| `features/markdown` | Markdown pipeline, source maps, sanitizer, math/Mermaid renderers |
| `features/settings` | Settings schema, defaults, persistence, theme application |
| `lib/ipc.ts` | The only renderer-to-Rust surface |
| Rust commands | Validation, I/O, watcher, search, settings, attachments |

## 3. Document model

```ts
type DocumentId = string;

interface Document {
  id: DocumentId;
  path: string | null;          // null for untitled
  title: string;                // file name or "Untitled"
  content: string;
  savedContent: string;
  mtimeMs: number | null;
  isModified: boolean;
  saveStatus: "saved" | "saving" | "unsaved" | "error";
  viewMode: "write" | "split" | "read";
  cursor: { anchor: number; head: number };
  scrollTop: number;
  lineEnding: "lf" | "crlf";
  hasBom: boolean;
  lastActiveAt: number;
}

interface DocumentState {
  documents: Record<DocumentId, Document>;
  tabOrder: DocumentId[];
  activeDocumentId: DocumentId | null;
}
```

- One `EditorView` mounted once. Each document owns an `EditorState`; tab switches
  call `view.setState(state)` to preserve undo history.
- Save queues are per document. A background document can finish saving while
  the user edits another tab.
- The active document is the autosave target; background dirty documents are
  saved on close-all or explicitly.
- Session restore writes tab order, active id, cursor, scroll, mode, workspace,
  and window state to a local settings file. Document content is not stored
  except for untitled draft recovery.

## 4. Workspace model

```ts
interface Workspace {
  root: string;
  expanded: Set<string>;
  children: Map<string, FileEntry[]>;
  index: FileEntry[];            // flat index for quick open
  isIndexing: boolean;
  watcherActive: boolean;
}

interface FileEntry {
  name: string;
  path: string;
  isDir: boolean;
  isMarkdown: boolean;
  size?: number;
  mtimeMs?: number;
}
```

- `list_directory(path)` returns one level; the tree expands lazily.
- The flat index is built in Rust on open and updated by watcher events.
- Ignore rules: `.git`, `node_modules`, configured globs, and optionally
  dotfiles.
- File operations go through Rust: create, rename, duplicate, move, delete to
  trash. Every path is canonicalized and checked against the workspace root.
- Watch events are debounced; bulk changes trigger a directory refresh, not one
  event per file.

## 5. Markdown pipeline

### Current

`marked` (GFM, breaks) → `highlight.js` → DOMPurify (explicit tag/attribute
allowlist, class token allowlist) → preview HTML.

### Target

```text
Source
  → markdown-it + plugins (GFM, footnotes, frontmatter, callouts, anchors)
  → KaTeX (MathML) and Mermaid (lazy, strict) for special fences
  → DOMPurify (tag/attribute/class allowlist)
  → preview HTML with data-source-line attributes
```

- **Editor:** CodeMirror + Lezer Markdown for syntax, folding, and decorations.
- **Preview:** `markdown-it` or an equivalent parser with a shared fixture corpus
  so editor and preview do not drift silently.
- **Math:** KaTeX `output: "mathml"`; no `trust`; unsupported input shows source.
- **Mermaid:** `securityLevel: "strict"`, no HTML labels, SVG sanitized with
  DOMPurify’s SVG profile, cached by hash, stale renders cancelled.
- **Source maps:** every block gets `data-source-line`; scroll sync uses binary
  search, not percentage scroll.
- **Sanitization:** one render path; new tags/attributes require tests and
  security review. `class` remains limited to known renderer tokens.

## 6. IPC contract

Every command is registered in `src-tauri/src/lib.rs` and wrapped in
`src/lib/ipc.ts`. `npm run check:ipc` compares the lists.

### Current commands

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

### Planned commands

Status: `Planned`; do not implement without updating this table and the IPC
contract check.

| Command | Purpose | Security notes |
| --- | --- | --- |
| `save_file_as` | Save an untitled document to a new path | Native Save dialog; validate extension; atomic write |
| `create_file` / `create_directory` | Workspace file operations | Canonicalize; must stay inside workspace |
| `rename_path` | Rename file/folder | Validate name; update open tabs; no traversal |
| `delete_path` | Move to trash / permanent delete | Confirmation; trash preference |
| `list_directory` | Lazy tree expansion | One level; ignore rules |
| `search_workspace` | Search file contents | Read-only; result caps; ignore rules |
| `watch_workspace` / `unwatch` | File watcher lifecycle | Debounce; no network drives assumptions |
| `read_settings` / `write_settings` | Typed local settings | App data dir only; schema validation |
| `save_attachment` | Paste/drag image to `assets/` | Image extensions; collision-safe; workspace allowlist |
| `reveal_in_file_manager` | Native reveal | Use opener plugin where possible |

Serialized shapes stay snake_case on the wire and in `src/lib/ipc.ts`.

## 7. State model (target)

`useEditorStore` remains the single renderer source of truth, split into slices:

| Slice | Fields |
| --- | --- |
| Documents | `documents`, `tabOrder`, `activeDocumentId` |
| Workspace | `workspacePath`, `tree`, `expanded`, `index`, `isIndexing` |
| Search | `findQuery`, `workspaceQuery`, `results`, `isSearching` |
| UI | `isSidebarOpen`, `isInspectorOpen`, `paletteOpen`, `toast`, `theme` |
| Settings | `settings`, `settingsOpen` |

The store never reads files. It calls IPC and stores the result.

## 8. Performance budgets

| Action | Budget |
| --- | --- |
| Cold start to interactive | < 500 ms |
| Open a 1 MB file | < 100 ms |
| Keystroke latency | < 16 ms |
| Preview update, 100 KB | < 200 ms |
| Workspace index, 10k files | < 2 s |
| Workspace search, first page | < 200 ms |
| Quick open filter | < 50 ms |
| Memory, 10 tabs | < 150 MB |
| Installer size | < 15 MB (lazy-load Mermaid/KaTeX) |

- CodeMirror virtualizes the editor.
- Preview pauses above 2 MB; full render is manual.
- Mermaid/KaTeX are loaded only when the document uses them.
- Search streams results and caps the first page.

## 9. Error handling

Rust commands return `Result<T, String>`. Tauri rejects the frontend promise
with that string. The store catches errors, switches to the `error` save status
where relevant, and shows a toast or banner. Preserve the
`typeof err === "string"` fallback; do not assume an `Error` instance.

User-facing errors:

- Name the object and the action.
- Say what was preserved.
- Offer one recovery action.
- Log the raw error only in development.

## 10. Security boundaries

- Markdown is untrusted; `renderMarkdown` is the only path to
  `dangerouslySetInnerHTML`.
- Custom Tauri commands are allowed for the app webview by default, so
  validation belongs in Rust.
- Saves are atomic and reject symlink escapes, dangling links, missing parents,
  and non-Markdown paths.
- The MCP bridge is compiled in but only registered in debug builds, on
  `127.0.0.1`.
- CSP and the image-only asset protocol are defined in
  `src-tauri/tauri.conf.json`.
- New renderers (KaTeX, Mermaid, callouts, task checkboxes) extend the sanitizer
  and its tests.
- Watcher/search never read outside the open workspace.
- No network calls by default; update checks are opt-in.

See [`SECURITY_MODEL.md`](SECURITY_MODEL.md) for the full trust model.

## 11. Testing seams

| Layer | Tool | What it proves |
| --- | --- | --- |
| Rust commands | `cargo test` + `tempfile` | Path handling, atomic writes, symlink escapes, watcher/search |
| Store | Vitest | Document collection, save queues, tabs, conflicts, session |
| Components | Vitest + Testing Library | Rendering, modals, shortcuts, palette, tree, settings |
| Markdown | Vitest fixtures | GFM+, math, Mermaid, sanitizer, source maps |
| Browser E2E | WebdriverIO Tauri browser mode | Full renderer flow with mocked IPC |
| Visual | Screenshot diffs | Light/dark/narrow/welcome/palette/settings |
| Desktop | Tauri MCP | Real webview, screenshots, console, IPC |
| Performance | Benchmark scripts | Startup, typing, preview, search, memory |

## 12. Migration plan

1. **Phase 0:** tokens, themes, typography, welcome, status bar, icons; no
   document model change.
2. **Phase 1:** document collection + tabs + per-tab editor state + session;
   then new/save-as, palette, quick open, find/replace, outline, settings.
3. **Phase 2:** Rust workspace commands, recursive tree, file ops, watcher,
   search, recent.
4. **Phase 3:** parser upgrade, math/Mermaid, images, scroll sync, live styling,
   export.
5. **Phase 4:** optional Git, local AI, sync/publish, mobile.

Each phase updates `PRODUCT.md`, `FEATURES.md`, `UX.md`, `DESIGN.md`, the ADRs,
and the tests in the same change.
