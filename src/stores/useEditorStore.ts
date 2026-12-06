import { create } from "zustand";
import * as ipc from "../lib/ipc";
import type { SaveStatus } from "../types/contracts";

export type { SaveStatus };

interface EditorStore {
  // File
  currentFilePath: string | null;
  currentContent: string;
  savedContent: string;
  isModified: boolean;
  /** On-disk modification time (seconds) observed after the last open/save. */
  lastKnownMtime: number | null;
  /** Set when the file changed on disk and a save was refused. */
  externalChangeDetected: boolean;
  /** Increments on every new conflict so the UI can reopen its prompt. */
  conflictRevision: number;

  // Workspace
  workspacePath: string | null;
  fileTree: ipc.FileEntry[];
  isLoadingFileTree: boolean;

  // UI
  isSidebarOpen: boolean;
  isAutosaveEnabled: boolean;
  saveStatus: SaveStatus;
  toastMessage: string | null;
  toastType: "info" | "error" | "success";

  // Actions
  openFile: (path: string) => Promise<void>;
  saveFile: (options?: { force?: boolean }) => Promise<boolean>;
  reloadCurrentFile: () => Promise<boolean>;
  openDirectory: (path: string) => Promise<void>;
  updateContent: (content: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setAutosaveEnabled: (enabled: boolean) => void;
  showToast: (message: string, type?: "info" | "error" | "success") => void;
  dismissToast: () => void;
}

interface OnDiskStatus {
  exists: boolean;
  mtime: number;
}

// Saves are serialized so two writes never race and a second save always sees
// the state left by the first. The queue never rejects; callers observe the
// per-save promise instead.
let saveQueue: Promise<unknown> = Promise.resolve();

// Only the response for the most recent open request may replace the editor.
let latestOpenRequest = 0;

// A single timer for the toast, so an older toast cannot dismiss a newer one.
let toastTimer: ReturnType<typeof setTimeout> | null = null;

/** Test-only: reset module-level save and open coordination. */
export function __resetStoreInternals(): void {
  saveQueue = Promise.resolve();
  latestOpenRequest = 0;
}

function enqueueSave<T>(task: () => Promise<T>): Promise<T> {
  const result = saveQueue.then(task, task);
  saveQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/**
 * Reads the file's on-disk state. Returns null when the check itself fails
 * (for example in browser-only development), which disables the conflict guard
 * for that write rather than blocking every save.
 */
async function readOnDiskStatus(path: string): Promise<OnDiskStatus | null> {
  try {
    const result = await ipc.checkFileStatus(path);
    if (!Array.isArray(result) || result.length < 2) return null;
    const [exists, mtime] = result;
    return { exists: Boolean(exists), mtime: Number(mtime) };
  } catch {
    return null;
  }
}

/**
 * Flushes pending edits before a file switch. A second attempt covers the
 * case where the user kept typing while the first save was in flight.
 */
async function flushPendingChanges(getState: () => EditorStore): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const state = getState();
    if (!state.isModified) return true;
    if (!state.currentFilePath) return false;

    const saved = await state.saveFile();
    if (!saved) return false;
  }

  return !getState().isModified;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  // File
  currentFilePath: null,
  currentContent: "",
  savedContent: "",
  isModified: false,
  lastKnownMtime: null,
  externalChangeDetected: false,
  conflictRevision: 0,

  // Workspace
  workspacePath: null,
  fileTree: [],
  isLoadingFileTree: false,

  // UI
  isSidebarOpen: true,
  isAutosaveEnabled: true,
  saveStatus: "saved",
  toastMessage: null,
  toastType: "info",

  // Actions
  openFile: async (path: string) => {
    const requestId = ++latestOpenRequest;

    // Flush the current document before replacing it. A failed save aborts the
    // switch so edits are never silently discarded.
    const current = get();
    if (current.isModified && current.currentFilePath) {
      const saved = await flushPendingChanges(get);
      if (!saved) {
        // A failed save already showed its own toast. A still-dirty document
        // after successful writes means typing outran both attempts.
        if (get().saveStatus !== "error") {
          get().showToast(
            "Could not finish saving the current file before opening another.",
            "error",
          );
        }
        return;
      }
    }

    if (requestId !== latestOpenRequest) return;

    try {
      const state = await ipc.openFile(path);
      if (requestId !== latestOpenRequest) return;

      const disk = await readOnDiskStatus(state.path);
      if (requestId !== latestOpenRequest) return;

      set({
        currentFilePath: state.path,
        currentContent: state.content,
        savedContent: state.content,
        isModified: false,
        saveStatus: "saved",
        lastKnownMtime: disk?.exists ? disk.mtime : null,
        externalChangeDetected: false,
      });
    } catch (err) {
      if (requestId !== latestOpenRequest) return;
      const message = typeof err === "string" ? err : "Failed to open file";
      if (import.meta.env.DEV) console.error("[ipc] openFile failed", err);
      get().showToast(message, "error");
    }
  },

  saveFile: (options?: { force?: boolean }) =>
    enqueueSave(async () => {
      const { currentFilePath, currentContent, lastKnownMtime } = get();
      if (!currentFilePath) {
        get().showToast("No file is open to save.", "error");
        return false;
      }

      const capturedPath = currentFilePath;
      const capturedContent = currentContent;
      const force = options?.force === true;

      set({ saveStatus: "saving" });

      // Refuse to clobber a file that changed on disk since we last read or
      // wrote it. The conflict modal can retry with `{ force: true }` after the
      // user explicitly chooses to overwrite the external version.
      if (!force && lastKnownMtime !== null) {
        const disk = await readOnDiskStatus(capturedPath);
        if (disk && (!disk.exists || disk.mtime !== lastKnownMtime)) {
          if (get().currentFilePath === capturedPath) {
            set({
              saveStatus: "error",
              externalChangeDetected: true,
              conflictRevision: get().conflictRevision + 1,
            });
          }
          get().showToast(
            disk.exists
              ? "This file changed on disk. Saving was stopped to avoid overwriting those changes."
              : "This file no longer exists on disk. Saving was stopped to avoid recreating it.",
            "error",
          );
          return false;
        }
      }

      try {
        await ipc.saveFile(capturedPath, capturedContent);
      } catch (err) {
        const message = typeof err === "string" ? err : "Failed to save file";
        if (import.meta.env.DEV) console.error("[ipc] saveFile failed", err);
        if (get().currentFilePath === capturedPath) {
          set({ saveStatus: "error" });
        }
        get().showToast(message, "error");
        return false;
      }

      const disk = await readOnDiskStatus(capturedPath);
      const state = get();

      if (state.currentFilePath === capturedPath) {
        // The captured content was written, but newer edits may have arrived
        // while the write was in flight. Never mark those as saved.
        const contentStillCurrent = state.currentContent === capturedContent;
        set({
          savedContent: capturedContent,
          isModified: !contentStillCurrent,
          saveStatus: contentStillCurrent ? "saved" : "unsaved",
          lastKnownMtime: disk?.exists ? disk.mtime : null,
          externalChangeDetected: false,
        });
        if (force) get().dismissToast();
      }

      return true;
    }),

  reloadCurrentFile: async () => {
    const requestedPath = get().currentFilePath;
    if (!requestedPath) {
      get().showToast("No file is open to reload.", "error");
      return false;
    }

    const requestId = ++latestOpenRequest;

    // Reload intentionally discards local edits, but it should not read while a
    // write is already in flight. The queue never rejects.
    await saveQueue;
    if (requestId !== latestOpenRequest || get().currentFilePath !== requestedPath) {
      return false;
    }

    try {
      const state = await ipc.openFile(requestedPath);
      if (requestId !== latestOpenRequest || get().currentFilePath !== requestedPath) {
        return false;
      }

      const disk = await readOnDiskStatus(state.path);
      if (requestId !== latestOpenRequest || get().currentFilePath !== requestedPath) {
        return false;
      }

      set({
        currentFilePath: state.path,
        currentContent: state.content,
        savedContent: state.content,
        isModified: false,
        saveStatus: "saved",
        lastKnownMtime: disk?.exists ? disk.mtime : null,
        externalChangeDetected: false,
      });
      get().dismissToast();
      return true;
    } catch (err) {
      if (requestId !== latestOpenRequest || get().currentFilePath !== requestedPath) {
        return false;
      }
      const message = typeof err === "string" ? err : "Failed to reload file";
      if (import.meta.env.DEV) console.error("[ipc] reloadCurrentFile failed", err);
      set({ saveStatus: "error" });
      get().showToast(message, "error");
      return false;
    }
  },

  openDirectory: async (path: string) => {
    set({ isLoadingFileTree: true });
    try {
      const entries = await ipc.openDirectory(path);
      set({
        workspacePath: path,
        fileTree: entries,
        isSidebarOpen: true,
        isLoadingFileTree: false,
      });
    } catch (err) {
      const message = typeof err === "string" ? err : "Failed to open directory";
      if (import.meta.env.DEV) console.error("[ipc] openDirectory failed", err);
      set({ isLoadingFileTree: false });
      get().showToast(message, "error");
    }
  },

  updateContent: (content: string) => {
    const { savedContent, externalChangeDetected } = get();
    const isModified = content !== savedContent;
    set({
      currentContent: content,
      isModified,
      // Keep the error state while a disk conflict is unresolved so autosave
      // does not retry (and re-toast) after every edit.
      saveStatus: isModified ? (externalChangeDetected ? "error" : "unsaved") : "saved",
    });
  },

  setSidebarOpen: (open: boolean) => set({ isSidebarOpen: open }),

  setAutosaveEnabled: (enabled: boolean) => set({ isAutosaveEnabled: enabled }),

  showToast: (message: string, type: "info" | "error" | "success" = "info") => {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    set({ toastMessage: message, toastType: type });
    toastTimer = setTimeout(() => {
      toastTimer = null;
      set({ toastMessage: null });
    }, 4000);
  },

  dismissToast: () => {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    set({ toastMessage: null });
  },
}));
