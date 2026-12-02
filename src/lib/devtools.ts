import { isTauri } from "@tauri-apps/api/core";
import { useEditorStore } from "../stores/useEditorStore";

export interface DevtoolsApi {
  store: typeof useEditorStore;
  getState: () => ReturnType<typeof useEditorStore.getState>;
}

declare global {
  interface Window {
    __MD_EDITOR__?: DevtoolsApi;
  }
}

/**
 * Development-only handle for agent-driven UI automation.
 * Not installed in production builds or outside a Tauri webview.
 */
export function installDevtools(): void {
  const hasTauriBridge =
    isTauri() || Boolean((window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
  if (!import.meta.env.DEV || !hasTauriBridge) return;

  window.__MD_EDITOR__ = {
    store: useEditorStore,
    getState: () => useEditorStore.getState(),
  };
}
