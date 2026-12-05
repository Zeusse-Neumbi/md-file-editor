import { isTauri } from "@tauri-apps/api/core";
import { useCallback, useEffect, useState } from "react";
import { useAutosave } from "../hooks/useAutosave";
import { useStartupTarget } from "../hooks/useStartupTarget";
import { pickFile, pickFolder } from "../lib/filePicker";
import { getPathKind } from "../lib/ipc";
import { handleGlobalShortcut } from "../lib/shortcuts";
import { useEditorStore } from "../stores/useEditorStore";
import { CloseConfirm } from "./CloseConfirm";
import { Editor } from "./Editor";
import { FileConflict } from "./FileConflict";
import { Preview } from "./Preview";
import { Sidebar } from "./Sidebar";
import { SplitPane } from "./SplitPane";
import { StatusBar } from "./StatusBar";
import { TitleBar } from "./TitleBar";
import { Toast } from "./Toast";
import { Welcome } from "./Welcome";

async function destroyCurrentWindow(): Promise<void> {
  // Requires `core:window:allow-destroy` in src-tauri/capabilities/default.json.
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().destroy();
}

export function App() {
  const workspacePath = useEditorStore((s) => s.workspacePath);
  const isSidebarOpen = useEditorStore((s) => s.isSidebarOpen);
  const currentFilePath = useEditorStore((s) => s.currentFilePath);
  const openFile = useEditorStore((s) => s.openFile);
  const openDirectory = useEditorStore((s) => s.openDirectory);
  const saveFile = useEditorStore((s) => s.saveFile);
  const isAutosaveEnabled = useEditorStore((s) => s.isAutosaveEnabled);

  const isModified = useEditorStore((s) => s.isModified);
  const currentContent = useEditorStore((s) => s.currentContent);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const externalChangeDetected = useEditorStore((s) => s.externalChangeDetected);
  const conflictRevision = useEditorStore((s) => s.conflictRevision);

  const [isCloseConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const [dismissedConflictRevision, setDismissedConflictRevision] = useState<number | null>(null);
  const [isConflictResolving, setIsConflictResolving] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const isFileConflictOpen =
    externalChangeDetected && !isCloseConfirmOpen && dismissedConflictRevision !== conflictRevision;
  const isAnyModalOpen = isCloseConfirmOpen || isFileConflictOpen;
  const hasDocument = Boolean(currentFilePath) || currentContent.length > 0;

  // A fresh conflict should always show its prompt again, even if the previous
  // one was cancelled.
  useEffect(() => {
    if (conflictRevision > 0) {
      setConflictError(null);
    }
  }, [conflictRevision]);

  useEffect(() => {
    if (!externalChangeDetected) {
      setDismissedConflictRevision(null);
    }
  }, [externalChangeDetected]);

  useAutosave({
    content: currentContent,
    filePath: currentFilePath,
    isAutosaveEnabled: isAutosaveEnabled && !isAnyModalOpen,
    isModified,
    saveStatus,
    save: saveFile,
  });

  useStartupTarget({ openDirectory, openFile });

  // Keyboard shortcuts for the same actions exposed in the title bar.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // A prompt is modal; don't open files or save behind it.
      if (isAnyModalOpen) return;

      handleGlobalShortcut(event, {
        pickFile: () => {
          void pickFile();
        },
        pickFolder: () => {
          void pickFolder();
        },
        toggleSidebar: () => {
          const state = useEditorStore.getState();
          state.setSidebarOpen(!state.isSidebarOpen);
        },
        save: () => {
          void useEditorStore.getState().saveFile();
        },
      });
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnyModalOpen]);

  // Tauri owns native drag and drop. The DOM `File.path` property does not
  // exist in Tauri 2, so no DOM drop handler is registered here.
  useEffect(() => {
    if (!isTauri() || isAnyModalOpen) return;

    let cancelled = false;
    let unlisten: (() => void) | undefined;

    async function setup() {
      const { listen } = await import("@tauri-apps/api/event");
      const stop = await listen<{ paths: string[] }>("tauri://drag-drop", async (event) => {
        const paths = event.payload.paths;
        if (paths.length === 0) return;

        const first = paths[0];
        const kind = await getPathKind(first).catch(() => "missing" as const);
        if (kind === "directory") {
          await openDirectory(first);
        } else if (kind === "file" && /\.(md|markdown)$/i.test(first)) {
          await openFile(first);
        }
      });

      if (cancelled) {
        stop();
        return;
      }
      unlisten = stop;
    }

    void setup().catch((err) => {
      if (import.meta.env.DEV) console.error("[tauri] drag-drop listener failed", err);
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [openFile, openDirectory, isAnyModalOpen]);

  // Ask before closing a modified window. The actual close goes through
  // destroy() after the decision so it cannot re-trigger this handler.
  useEffect(() => {
    if (!isTauri()) return;

    let cancelled = false;
    let unlisten: (() => void) | undefined;

    void (async () => {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();

      const stop = await win.onCloseRequested((event) => {
        const state = useEditorStore.getState();
        if (!state.isModified) return;

        event.preventDefault();
        setCloseError(null);
        setCloseConfirmOpen(true);
      });

      if (cancelled) {
        stop();
        return;
      }
      unlisten = stop;
    })().catch((err) => {
      if (import.meta.env.DEV) console.error("[tauri] close listener failed", err);
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  const handleCloseSave = useCallback(async () => {
    setIsClosing(true);
    setCloseError(null);

    try {
      let saved = await useEditorStore.getState().saveFile();
      // If edits landed while the write was in flight, try once more with the
      // newer content before giving up.
      if (saved && useEditorStore.getState().isModified) {
        saved = await useEditorStore.getState().saveFile();
      }

      if (!saved) {
        setCloseError(
          useEditorStore.getState().toastMessage ??
            "Could not save the file. Your changes are still in the editor.",
        );
        return;
      }

      if (useEditorStore.getState().isModified) {
        setCloseError("The file kept changing while saving. Try again.");
        return;
      }

      await destroyCurrentWindow();
      setCloseConfirmOpen(false);
    } catch {
      setCloseError("Could not close the window.");
    } finally {
      setIsClosing(false);
    }
  }, []);

  const handleCloseDiscard = useCallback(async () => {
    setCloseError(null);
    setCloseConfirmOpen(false);

    try {
      await destroyCurrentWindow();
    } catch {
      setCloseError("Could not close the window.");
      setCloseConfirmOpen(true);
    }
  }, []);

  const handleCloseCancel = useCallback(() => {
    setCloseError(null);
    setCloseConfirmOpen(false);
  }, []);

  const handleConflictReload = useCallback(async () => {
    setIsConflictResolving(true);
    setConflictError(null);

    try {
      const reloaded = await useEditorStore.getState().reloadCurrentFile();
      if (!reloaded) {
        setConflictError(
          useEditorStore.getState().toastMessage ?? "Could not reload the file from disk.",
        );
      }
    } catch {
      setConflictError("Could not reload the file from disk.");
    } finally {
      setIsConflictResolving(false);
    }
  }, []);

  const handleConflictOverwrite = useCallback(async () => {
    setIsConflictResolving(true);
    setConflictError(null);

    try {
      const saved = await useEditorStore.getState().saveFile({ force: true });
      if (!saved) {
        setConflictError(useEditorStore.getState().toastMessage ?? "Could not overwrite the file.");
      }
    } catch {
      setConflictError("Could not overwrite the file.");
    } finally {
      setIsConflictResolving(false);
    }
  }, []);

  const handleConflictCancel = useCallback(() => {
    setConflictError(null);
    setDismissedConflictRevision(conflictRevision);
  }, [conflictRevision]);

  return (
    <div className="h-screen flex flex-col">
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        {workspacePath && isSidebarOpen && <Sidebar />}

        {hasDocument ? (
          <SplitPane left={<Editor />} right={<Preview />} defaultLeftSize={55} />
        ) : (
          <Welcome />
        )}
      </div>

      {hasDocument ? <StatusBar /> : null}

      <Toast />

      <CloseConfirm
        error={closeError}
        isSaving={isClosing}
        onCancel={handleCloseCancel}
        onDiscard={handleCloseDiscard}
        onSave={handleCloseSave}
        open={isCloseConfirmOpen}
      />

      <FileConflict
        error={conflictError}
        isResolving={isConflictResolving}
        onCancel={handleConflictCancel}
        onOverwrite={handleConflictOverwrite}
        onReload={handleConflictReload}
        open={isFileConflictOpen}
      />
    </div>
  );
}
