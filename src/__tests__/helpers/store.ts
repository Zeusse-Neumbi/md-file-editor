import { __resetStoreInternals, useEditorStore } from "../../stores/useEditorStore";

type EditorStoreState = ReturnType<typeof useEditorStore.getState>;

/**
 * Reset the editor store to a clean state between tests. Clears the toast timer
 * and the module-level save/open coordination first so one test cannot leak into
 * the next.
 */
export function resetEditorStore(overrides: Partial<EditorStoreState> = {}): void {
  useEditorStore.getState().dismissToast();
  __resetStoreInternals();
  useEditorStore.setState({ ...useEditorStore.getInitialState(), ...overrides }, true);
}
