/// <reference types="@wdio/tauri-service" />

export {};

declare global {
  interface MdEditorState {
    currentFilePath: string | null;
    currentContent: string;
    savedContent: string;
    isModified: boolean;
    workspacePath: string | null;
    isSidebarOpen: boolean;
    isAutosaveEnabled: boolean;
    saveStatus: "saved" | "saving" | "unsaved" | "error";
    openFile: (path: string) => Promise<void>;
    openDirectory: (path: string) => Promise<void>;
    saveFile: () => Promise<boolean>;
    updateContent: (content: string) => void;
    setAutosaveEnabled: (enabled: boolean) => void;
    setSidebarOpen: (open: boolean) => void;
  }

  interface Window {
    __MD_EDITOR__?: {
      getState: () => MdEditorState;
      store: {
        getState: () => MdEditorState;
        setState: (partial: Partial<MdEditorState>) => void;
      };
    };
    __TAURI_INTERNALS__?: {
      invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown>;
    };
    __xss?: boolean;
  }
}
