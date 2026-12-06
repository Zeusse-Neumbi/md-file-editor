import { useEditorStore } from "../../stores/useEditorStore";

type EditorStoreState = ReturnType<typeof useEditorStore.getState>;

const INITIAL_STATE = {
  currentFilePath: null,
  currentContent: "",
  savedContent: "",
  isModified: false,
  lastKnownMtime: null,
  externalChangeDetected: false,
  conflictRevision: 0,
  workspacePath: null,
  fileTree: [],
  isLoadingFileTree: false,
  isSidebarOpen: true,
  isAutosaveEnabled: true,
  saveStatus: "saved",
  toastMessage: null,
  toastType: "info",
} satisfies Partial<EditorStoreState>;

/**
 * Reset the editor store to a clean state between tests. Clears the toast timer
 * first so a previous test cannot dismiss a later toast.
 */
export function resetEditorStore(overrides: Partial<EditorStoreState> = {}): void {
  useEditorStore.getState().dismissToast();
  useEditorStore.setState({ ...INITIAL_STATE, ...overrides });
}
