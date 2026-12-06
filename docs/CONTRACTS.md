# Contract pack v1

This file freezes the shared shapes that cross a module, IPC, or event boundary.
It exists so parallel workers cannot invent different versions of the same data.
The TypeScript mirror is [`../src/types/contracts.ts`](../src/types/contracts.ts).

**Version:** 1. Any change needs a `contract-change` issue and a T4 review. Add a
new version; do not silently mutate a shipped shape.

## 1. Document model

```ts
type DocumentId = string;

type SaveStatus = "saved" | "saving" | "unsaved" | "error";
type ViewMode = "write" | "split" | "read";
type LineEnding = "lf" | "crlf";

interface CursorPosition {
  anchor: number;
  head: number;
}

interface Document {
  id: DocumentId;
  path: string | null;          // null for an untitled document
  title: string;                // file name or "Untitled"
  content: string;
  savedContent: string;
  mtimeMs: number | null;
  isModified: boolean;
  saveStatus: SaveStatus;
  viewMode: ViewMode;
  cursor: CursorPosition;
  scrollTop: number;
  lineEnding: LineEnding;
  hasBom: boolean;
  lastActiveAt: number;
}
```

Rules:

- `isModified` means `content !== savedContent`.
- A background save updates only its document.
- `path` is canonical and absolute when non-null.
- `mtimeMs` is the on-disk value after the last successful open or save.
- Untitled documents have no path and are backed by a draft recovery file.

## 2. Session model

```ts
interface SessionTab {
  documentId: DocumentId;
  path: string | null;
  cursor: CursorPosition;
  scrollTop: number;
  viewMode: ViewMode;
}

interface SessionState {
  version: 1;
  workspacePath: string | null;
  activeDocumentId: DocumentId | null;
  tabOrder: DocumentId[];
  tabs: Record<DocumentId, SessionTab>;
  updatedAt: number;
}
```

- Content is not stored in a session file. Untitled content lives in the draft
  store.
- Missing files at restore keep the tab with `path` preserved and a missing
  state in the UI; they are not silently dropped.
- The tab limit is 20; the session writer must never persist more.

## 3. Workspace model

```ts
interface WorkspaceEntry {
  name: string;
  path: string;
  isDir: boolean;
  isMarkdown: boolean;
  size?: number;
  mtimeMs?: number;
  hasChildren?: boolean;
}
```

`hasChildren` lets a lazy tree show an expand affordance without listing the
directory. `path` is canonical.

## 4. Settings

```ts
interface Settings {
  version: 1;
  theme: "paper" | "graphite" | "system";
  typography: "editorial" | "studio" | "mono";
  fontSize: number;              // 13–24
  readingWidth: number;         // 52–80ch
  accent: string;                // semantic accent token name, not raw hex
  autosaveEnabled: boolean;
  autosaveDelayMs: number;      // 500–5000
  liveStyling: boolean;
  livePreview: boolean;
  spellcheck: boolean;
  lineNumbers: boolean;
  lineWrapping: boolean;
  focusModeDefault: boolean;
  typewriterDefault: boolean;
  showHiddenFiles: boolean;
  showNonMarkdownFiles: boolean;
  excludePatterns: string[];
  restoreSession: boolean;
  recentFiles: string[];
  recentFolders: string[];
  checkForUpdates: boolean;
  updateChannel: "stable" | "beta";
}
```

Rules:

- The file lives in the app data directory, owned by Rust.
- Reads validate and fill defaults; writes are atomic and schema-versioned.
- Recent lists are capped at 10 entries. No content or path leaves the machine.
- `accent` names a token role; components never receive raw hex from settings.

## 5. Commands

```ts
type CommandCategory = "file" | "edit" | "format" | "view" | "navigate" | "export" | "settings";

interface CommandDescriptor {
  id: string;                    // stable, e.g. "file.save"
  title: string;
  category: CommandCategory;
  keywords: string[];
  shortcut?: string;             // display form, e.g. "Mod+S"
  when?: string;                 // context expression, e.g. "documentOpen"
}

interface Command extends CommandDescriptor {
  run: () => void | Promise<void>;
}
```

- Native menus, the palette, the shortcut dispatcher, the context menu, and
  tooltips derive from this registry. No parallel action lists.
- Shortcut strings use `Mod` for the platform primary modifier.
- Every command has a visible home; a shortcut is never the only path.

## 6. Search

```ts
interface SearchQuery {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
  includeGlobs: string[];
  excludeGlobs: string[];
  maxResults: number;            // hard cap, default 500
}

interface SearchMatch {
  path: string;
  line: number;                  // 1-based
  column: number;                // 1-based
  endLine: number;
  endColumn: number;
  snippet: string;
}

interface SearchResult {
  matches: SearchMatch[];
  truncated: boolean;
  filesScanned: number;
  durationMs: number;
}
```

- Search is read-only and scoped to the canonical workspace root.
- Results stream in batches; the first page is capped.
- Symlinks outside the workspace are never followed.

## 7. Events

Event names are part of the contract:

```ts
const WORKSPACE_CHANGED = "workspace://changed";
const FILE_CHANGED = "file://changed";
const SEARCH_PROGRESS = "search://progress";
const SESSION_RESTORED = "session://restored";
```

Payloads:

```ts
type WorkspaceEvent =
  | { type: "tree-changed"; paths: string[] }
  | { type: "index-progress"; scanned: number; total: number | null }
  | { type: "file-changed"; path: string; kind: "created" | "modified" | "deleted" }
  | { type: "error"; message: string };
```

- Events are debounced and coalesced; bulk changes emit one tree event.
- The watcher ignores `.git`, `node_modules`, and configured globs.
- Events never carry file content.

## 8. IPC commands

The implemented command list is checked by `npm run check:ipc` against
[`../src/lib/ipc.ts`](../src/lib/ipc.ts). Planned commands below are a planning
contract, not callable until the Rust command and TypeScript wrapper land
together in the same PR. [`../src/types/contracts.ts`](../src/types/contracts.ts)
mirrors the full list.

Existing: `open_file`, `save_file`, `open_directory`, `check_file_status`,
`get_path_kind`, `get_app_version`, `get_app_name`, `get_dev_startup_target`.

Planned in this program: `save_file_as`, `list_directory`, `create_file`,
`create_directory`, `rename_path`, `duplicate_path`, `move_path`, `delete_path`,
`reveal_path`, `read_settings`, `write_settings`, `read_session`,
`write_session`, `read_draft`, `write_draft`, `delete_draft`,
`search_workspace`, `watch_workspace`, `unwatch_workspace`, `save_attachment`,
`export_html`, `detect_pandoc`, `export_with_pandoc`, `open_update_check`.

Rules:

- Commands are domain-specific. No general `read_file`/`write_file`.
- Arguments are camelCase on the wire from JavaScript and snake_case in Rust
  command functions, matching the existing convention.
- Errors are strings with a stable prefix and a user-readable sentence.
- Blocking I/O uses `#[tauri::command(async)]`.

## 9. Error and state copy

These strings are the target copy and must not change without a `spec-change`.
The current store has interim wording for some save/conflict toasts; M2 aligns
it with this table.

| State | Copy |
| --- | --- |
| Save error | “Couldn't save. Your edits are still here.” |
| Conflict | “This file changed on disk. Your edits are still here.” |
| Conflict actions | “Review changes”, “Reload from disk”, “Keep mine” |
| Missing file | “This file moved or was deleted.” |
| Empty workspace | “No Markdown files here.” |
| Empty preview | “Nothing to preview yet.” |
| Empty outline | “Add a heading to see the outline.” |
| Empty search | “No matches in this workspace.” |
| Large file | “Preview paused for large document.” |
| Delete file | “Move ‘{name}’ to Trash?” |

## 10. Change process

1. Open a `contract-change` issue with the old shape, new shape, migration, and
   affected tests.
2. Get a T4 review and human notification if the change affects behavior.
3. Add the new version to this file and `src/types/contracts.ts`.
4. Update the IPC wrappers, Rust models, fixtures, and tests in the same PR.
5. Never leave two shapes with the same name; use an explicit adapter during a
   migration and remove it in the final leaf.
