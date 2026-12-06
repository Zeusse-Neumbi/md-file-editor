/**
 * Frozen cross-module contract (v1).
 *
 * These shapes are shared by the store, IPC layer, Markdown pipeline, and UI.
 * Changes require a `contract-change` issue and a T4 review; see
 * `docs/CONTRACTS.md`.
 */

export type DocumentId = string;

// Canonical definition. `useEditorStore` re-exports it during the M2 migration.
export type SaveStatus = "saved" | "saving" | "unsaved" | "error";
export type ViewMode = "write" | "split" | "read";
export type LineEnding = "lf" | "crlf";
export type ThemePreference = "paper" | "graphite" | "system";
export type TypographyPreset = "editorial" | "studio" | "mono";
export type UpdateChannel = "stable" | "beta";

export interface CursorPosition {
  anchor: number;
  head: number;
}

export interface Document {
  id: DocumentId;
  path: string | null;
  title: string;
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

export interface SessionTab {
  documentId: DocumentId;
  path: string | null;
  cursor: CursorPosition;
  scrollTop: number;
  viewMode: ViewMode;
}

export interface SessionState {
  version: 1;
  workspacePath: string | null;
  activeDocumentId: DocumentId | null;
  tabOrder: DocumentId[];
  tabs: Record<DocumentId, SessionTab>;
  updatedAt: number;
}

export interface WorkspaceEntry {
  name: string;
  path: string;
  isDir: boolean;
  isMarkdown: boolean;
  size?: number;
  mtimeMs?: number;
  hasChildren?: boolean;
}

export interface Settings {
  version: 1;
  theme: ThemePreference;
  typography: TypographyPreset;
  fontSize: number;
  readingWidth: number;
  accent: string;
  autosaveEnabled: boolean;
  autosaveDelayMs: number;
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
  updateChannel: UpdateChannel;
}

export type CommandCategory =
  | "file"
  | "edit"
  | "format"
  | "view"
  | "navigate"
  | "export"
  | "settings";

export interface CommandDescriptor {
  id: string;
  title: string;
  category: CommandCategory;
  keywords: string[];
  shortcut?: string;
  when?: string;
}

export interface Command extends CommandDescriptor {
  run: () => void | Promise<void>;
}

export interface SearchQuery {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
  includeGlobs: string[];
  excludeGlobs: string[];
  maxResults: number;
}

export interface SearchMatch {
  path: string;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  snippet: string;
}

export interface SearchResult {
  matches: SearchMatch[];
  truncated: boolean;
  filesScanned: number;
  durationMs: number;
}

export interface ConflictState {
  kind: "modified" | "deleted";
  detectedAt: number;
  diskMtimeMs: number | null;
}

export const CONTRACT_VERSION = 1 as const;

export const WORKSPACE_CHANGED_EVENT = "workspace://changed";
export const FILE_CHANGED_EVENT = "file://changed";
export const SEARCH_PROGRESS_EVENT = "search://progress";
export const SESSION_RESTORED_EVENT = "session://restored";

export type WorkspaceEvent =
  | { type: "tree-changed"; paths: string[] }
  | { type: "index-progress"; scanned: number; total: number | null }
  | { type: "file-changed"; path: string; kind: "created" | "modified" | "deleted" }
  | { type: "error"; message: string };

export const IPC_COMMANDS = {
  openFile: "open_file",
  saveFile: "save_file",
  openDirectory: "open_directory",
  checkFileStatus: "check_file_status",
  getPathKind: "get_path_kind",
  getAppVersion: "get_app_version",
  getAppName: "get_app_name",
  getDevStartupTarget: "get_dev_startup_target",
  saveFileAs: "save_file_as",
  listDirectory: "list_directory",
  createFile: "create_file",
  createDirectory: "create_directory",
  renamePath: "rename_path",
  duplicatePath: "duplicate_path",
  movePath: "move_path",
  deletePath: "delete_path",
  revealPath: "reveal_path",
  readSettings: "read_settings",
  writeSettings: "write_settings",
  readSession: "read_session",
  writeSession: "write_session",
  readDraft: "read_draft",
  writeDraft: "write_draft",
  deleteDraft: "delete_draft",
  searchWorkspace: "search_workspace",
  watchWorkspace: "watch_workspace",
  unwatchWorkspace: "unwatch_workspace",
  saveAttachment: "save_attachment",
  exportHtml: "export_html",
  detectPandoc: "detect_pandoc",
  exportWithPandoc: "export_with_pandoc",
  openUpdateCheck: "open_update_check",
} as const;

export type IpcCommand = (typeof IPC_COMMANDS)[keyof typeof IPC_COMMANDS];

export function isSaveStatus(value: string): value is SaveStatus {
  return value === "saved" || value === "saving" || value === "unsaved" || value === "error";
}

export function isViewMode(value: string): value is ViewMode {
  return value === "write" || value === "split" || value === "read";
}

export function isLineEnding(value: string): value is LineEnding {
  return value === "lf" || value === "crlf";
}

export function isThemePreference(value: string): value is ThemePreference {
  return value === "paper" || value === "graphite" || value === "system";
}

export function isTypographyPreset(value: string): value is TypographyPreset {
  return value === "editorial" || value === "studio" || value === "mono";
}

export function isUpdateChannel(value: string): value is UpdateChannel {
  return value === "stable" || value === "beta";
}

const COMMAND_CATEGORIES: CommandCategory[] = [
  "file",
  "edit",
  "format",
  "view",
  "navigate",
  "export",
  "settings",
];

export function isCommandCategory(value: string): value is CommandCategory {
  return COMMAND_CATEGORIES.includes(value as CommandCategory);
}

export type WorkspaceEventKind = WorkspaceEvent["type"];

export function isWorkspaceEventKind(value: string): value is WorkspaceEventKind {
  return (
    value === "tree-changed" ||
    value === "index-progress" ||
    value === "file-changed" ||
    value === "error"
  );
}
