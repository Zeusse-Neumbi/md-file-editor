import { isTauri } from "@tauri-apps/api/core";
import { useCallback, useEffect } from "react";
import { useAutosave } from "../hooks/useAutosave";
import { useStartupTarget } from "../hooks/useStartupTarget";
import { pickFile, pickFolder } from "../lib/filePicker";
import { getPathKind } from "../lib/ipc";
import { handleGlobalShortcut } from "../lib/shortcuts";
import { useEditorStore } from "../stores/useEditorStore";
import { Editor } from "./Editor";
import { Preview } from "./Preview";
import { Sidebar } from "./Sidebar";
import { SplitPane } from "./SplitPane";
import { TitleBar } from "./TitleBar";
import { Toast } from "./Toast";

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

  useAutosave({
    content: currentContent,
    filePath: currentFilePath,
    isAutosaveEnabled,
    isModified,
    save: saveFile,
  });

  useStartupTarget({ openDirectory, openFile });

  // Drag and drop handler
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const files = Array.from(e.dataTransfer.files);
      if (files.length === 0) return;

      const first = files[0] as File & { path?: string };
      if (/\.(md|markdown)$/i.test(first.name)) {
        const path = first.path;
        if (path) {
          await openFile(path);
        }
      }
    },
    [openFile],
  );

  // Keyboard shortcuts for the same actions exposed in the title bar.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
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
      });
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Listen for Tauri drag-drop events
  useEffect(() => {
    if (!isTauri()) return;

    let unlisten: (() => void) | undefined;

    async function setup() {
      const { listen } = await import("@tauri-apps/api/event");
      unlisten = await listen<{ paths: string[] }>("tauri://drag-drop", async (event) => {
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
    }

    setup();

    return () => {
      if (unlisten) unlisten();
    };
  }, [openFile, openDirectory]);

  // Listen for unsaved changes on window close
  useEffect(() => {
    if (!isTauri()) return;

    async function setup() {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();

      await win.onCloseRequested(async (event) => {
        const state = useEditorStore.getState();
        if (state.isModified) {
          event.preventDefault();
          const { ask } = await import("@tauri-apps/plugin-dialog");
          const answer = await ask(
            "You have unsaved changes. Do you want to save before closing?",
            {
              title: "Unsaved Changes",
              kind: "warning",
            },
          );
          if (answer) {
            await state.saveFile();
          }
          win.close();
        }
      });
    }

    setup();
  }, []);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: this is the window-level drop target for files.
    <div className="h-screen flex flex-col" onDragOver={handleDragOver} onDrop={handleDrop}>
      <TitleBar />

      <div className="flex-1 flex overflow-hidden">
        {workspacePath && isSidebarOpen && <Sidebar />}

        <SplitPane left={<Editor />} right={<Preview />} defaultLeftSize={55} />
      </div>

      <Toast />
    </div>
  );
}
