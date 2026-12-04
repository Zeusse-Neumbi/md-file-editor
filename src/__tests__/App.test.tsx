import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act, type ReactNode, StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const tauri = vi.hoisted(() => ({
  onCloseRequested: vi.fn(),
  destroy: vi.fn(),
  listen: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({
  isTauri: () => true,
}));

vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({
    onCloseRequested: tauri.onCloseRequested,
    destroy: tauri.destroy,
  }),
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: tauri.listen,
}));

vi.mock("../lib/filePicker", () => ({
  pickFile: vi.fn(),
  pickFolder: vi.fn(),
}));

vi.mock("../lib/ipc", () => ({
  openFile: vi.fn(),
  saveFile: vi.fn(),
  openDirectory: vi.fn(),
  checkFileStatus: vi.fn(),
  getPathKind: vi.fn(),
  getAppVersion: vi.fn(),
  getAppName: vi.fn(),
  getDevStartupTarget: vi.fn(),
}));

// Keep the test focused on App wiring; react-resizable-panels and Preview are
// covered elsewhere and pull in browser layout/asset APIs.
vi.mock("../components/SplitPane", () => ({
  SplitPane: ({ left, right }: { left: ReactNode; right: ReactNode }) => (
    <div>
      {left}
      {right}
    </div>
  ),
}));

vi.mock("../components/Preview", () => ({
  Preview: () => <div data-testid="preview" />,
}));

import { App } from "../components/App";
import * as ipc from "../lib/ipc";
import { useEditorStore } from "../stores/useEditorStore";

type CloseHandler = (event: { preventDefault: () => void }) => void;
type DragHandler = (event: { payload: { paths: string[] } }) => Promise<void>;

let closeHandler: CloseHandler | undefined;
let dragHandler: DragHandler | undefined;
let activeCloseListeners = 0;
let activeDragListeners = 0;

function resetStore(overrides: Partial<ReturnType<typeof useEditorStore.getState>> = {}) {
  useEditorStore.setState({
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
    // Close/shortcut tests drive saves explicitly; keep background timers out.
    isAutosaveEnabled: false,
    saveStatus: "saved",
    toastMessage: null,
    toastType: "info",
    ...overrides,
  });
}

function resetConflictStore(overrides: Partial<ReturnType<typeof useEditorStore.getState>> = {}) {
  resetStore({
    currentFilePath: "/ws/note.md",
    currentContent: "local edit",
    savedContent: "saved",
    isModified: true,
    saveStatus: "error",
    lastKnownMtime: 100,
    externalChangeDetected: true,
    conflictRevision: 1,
    ...overrides,
  });
}

async function renderApp({ waitForDrag = false }: { waitForDrag?: boolean } = {}) {
  const result = render(<App />);
  await waitFor(() => {
    expect(closeHandler).toBeDefined();
    if (waitForDrag) {
      expect(dragHandler).toBeDefined();
    }
  });
  return result;
}

function requestClose(): boolean {
  let prevented = false;
  act(() => {
    closeHandler?.({
      preventDefault: () => {
        prevented = true;
      },
    });
  });
  return prevented;
}

describe("App", () => {
  beforeEach(() => {
    useEditorStore.getState().dismissToast();
    vi.clearAllMocks();

    closeHandler = undefined;
    dragHandler = undefined;
    activeCloseListeners = 0;
    activeDragListeners = 0;

    tauri.onCloseRequested.mockImplementation(async (handler: unknown) => {
      closeHandler = handler as CloseHandler;
      activeCloseListeners += 1;
      return () => {
        activeCloseListeners -= 1;
      };
    });
    tauri.destroy.mockResolvedValue(undefined);
    tauri.listen.mockImplementation(async (_event: string, handler: unknown) => {
      dragHandler = handler as DragHandler;
      activeDragListeners += 1;
      return () => {
        activeDragListeners -= 1;
      };
    });

    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 100]);
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/ws/note.md",
      content: "# Note",
      is_modified: false,
    });
    vi.mocked(ipc.openDirectory).mockResolvedValue([]);
    vi.mocked(ipc.getPathKind).mockResolvedValue("file");
    vi.mocked(ipc.getDevStartupTarget).mockResolvedValue(null);

    resetStore();
  });

  it("does not prompt when there are no unsaved changes", async () => {
    await renderApp();

    expect(requestClose()).toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("saves before destroying the window", async () => {
    const user = userEvent.setup();
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "edited",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
      lastKnownMtime: 100,
    });

    await renderApp();
    expect(requestClose()).toBe(true);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Unsaved changes")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Save" })).toHaveFocus();

    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(tauri.destroy).toHaveBeenCalledTimes(1));
    expect(ipc.saveFile).toHaveBeenCalledWith("/ws/note.md", "edited");
    expect(useEditorStore.getState().isModified).toBe(false);
  });

  it("keeps the window open when saving before close fails", async () => {
    const user = userEvent.setup();
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "edited",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
    });
    vi.mocked(ipc.saveFile).mockRejectedValue("Disk full");

    await renderApp();
    requestClose();

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent("Disk full");
    });
    expect(ipc.saveFile).toHaveBeenCalledTimes(1);
    expect(tauri.destroy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(useEditorStore.getState().isModified).toBe(true);
  });

  it("discards without saving", async () => {
    const user = userEvent.setup();
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "edited",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
    });

    await renderApp();
    requestClose();

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Discard" }));

    await waitFor(() => expect(tauri.destroy).toHaveBeenCalledTimes(1));
    expect(ipc.saveFile).not.toHaveBeenCalled();
  });

  it("cancels the close and keeps the window open", async () => {
    const user = userEvent.setup();
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "edited",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
    });

    await renderApp();
    requestClose();

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(tauri.destroy).not.toHaveBeenCalled();
    expect(useEditorStore.getState().isModified).toBe(true);
  });

  it("closes the prompt with Escape", async () => {
    const user = userEvent.setup();
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "edited",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
    });

    await renderApp();
    requestClose();
    await screen.findByRole("dialog");

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(tauri.destroy).not.toHaveBeenCalled();
  });

  it("shows the file conflict modal when the file changed on disk", async () => {
    resetConflictStore();
    await renderApp();

    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    expect(within(dialog).getByText(/modified outside the editor/i)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Reload from disk" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Overwrite" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("shows the conflict modal after a save is refused", async () => {
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "local edit",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 200]);

    await renderApp();

    const openButton = screen.getByRole("button", { name: "Open file" });
    openButton.focus();
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    });

    await screen.findByRole("dialog", { name: "File changed on disk" });
    expect(ipc.saveFile).not.toHaveBeenCalled();
    const state = useEditorStore.getState();
    expect(state.externalChangeDetected).toBe(true);
    expect(state.conflictRevision).toBe(1);
    expect(state.saveStatus).toBe("error");
  });

  it("reloads from disk to resolve the conflict", async () => {
    const user = userEvent.setup();
    resetConflictStore();
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/ws/note.md",
      content: "# Disk version",
      is_modified: false,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 300]);

    await renderApp();
    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    await user.click(within(dialog).getByRole("button", { name: "Reload from disk" }));

    await waitFor(() => expect(useEditorStore.getState().externalChangeDetected).toBe(false));

    const state = useEditorStore.getState();
    expect(state.currentContent).toBe("# Disk version");
    expect(state.savedContent).toBe("# Disk version");
    expect(state.isModified).toBe(false);
    expect(state.lastKnownMtime).toBe(300);
    expect(ipc.saveFile).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "File changed on disk" })).not.toBeInTheDocument();
  });

  it("overwrites the external change to resolve the conflict", async () => {
    const user = userEvent.setup();
    resetConflictStore();
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 300]);

    await renderApp();
    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    await user.click(within(dialog).getByRole("button", { name: "Overwrite" }));

    await waitFor(() => expect(useEditorStore.getState().externalChangeDetected).toBe(false));

    expect(ipc.saveFile).toHaveBeenCalledWith("/ws/note.md", "local edit");
    const state = useEditorStore.getState();
    expect(state.isModified).toBe(false);
    expect(state.lastKnownMtime).toBe(300);
    expect(screen.queryByRole("dialog", { name: "File changed on disk" })).not.toBeInTheDocument();
  });

  it("keeps the conflict modal open when overwrite fails", async () => {
    const user = userEvent.setup();
    resetConflictStore();
    vi.mocked(ipc.saveFile).mockRejectedValue("Permission denied");

    await renderApp();
    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    await user.click(within(dialog).getByRole("button", { name: "Overwrite" }));

    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog", { name: "File changed on disk" })).getByRole("alert"),
      ).toHaveTextContent("Permission denied");
    });
    const state = useEditorStore.getState();
    expect(state.externalChangeDetected).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.isModified).toBe(true);
  });

  it("keeps the conflict modal open when reload fails", async () => {
    const user = userEvent.setup();
    resetConflictStore();
    vi.mocked(ipc.openFile).mockRejectedValue("Read failed");

    await renderApp();
    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    await user.click(within(dialog).getByRole("button", { name: "Reload from disk" }));

    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog", { name: "File changed on disk" })).getByRole("alert"),
      ).toHaveTextContent("Read failed");
    });
    const state = useEditorStore.getState();
    expect(state.externalChangeDetected).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.currentContent).toBe("local edit");
  });

  it("cancels the conflict prompt but keeps autosave suppressed", async () => {
    const user = userEvent.setup();
    resetConflictStore();

    await renderApp();
    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    let state = useEditorStore.getState();
    expect(state.externalChangeDetected).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.isModified).toBe(true);
    expect(ipc.saveFile).not.toHaveBeenCalled();

    // A new conflict occurrence reopens the prompt.
    act(() => {
      useEditorStore.setState({ conflictRevision: 2 });
    });
    state = useEditorStore.getState();
    expect(state.conflictRevision).toBe(2);
    expect(screen.getByRole("dialog", { name: "File changed on disk" })).toBeInTheDocument();
  });

  it("does not stack the close and file-conflict modals", async () => {
    const user = userEvent.setup();
    resetConflictStore();

    await renderApp();
    expect(screen.getByRole("dialog", { name: "File changed on disk" })).toBeInTheDocument();

    expect(requestClose()).toBe(true);
    const closeDialog = screen.getByRole("dialog", { name: "Unsaved changes" });
    expect(closeDialog).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "File changed on disk" })).not.toBeInTheDocument();

    await user.click(within(closeDialog).getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("dialog", { name: "File changed on disk" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Unsaved changes" })).not.toBeInTheDocument();
  });

  it("saves from Ctrl+S when focus is outside the editor", async () => {
    resetStore({
      currentFilePath: "/ws/note.md",
      currentContent: "edited",
      savedContent: "saved",
      isModified: true,
      saveStatus: "unsaved",
    });

    await renderApp();

    const openButton = screen.getByRole("button", { name: "Open file" });
    openButton.focus();
    expect(document.activeElement).toBe(openButton);

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    });

    await waitFor(() => expect(ipc.saveFile).toHaveBeenCalledWith("/ws/note.md", "edited"));
  });

  it("opens a markdown file from a Tauri drag-drop event", async () => {
    await renderApp({ waitForDrag: true });
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/ws/dropped.md",
      content: "# Dropped",
      is_modified: false,
    });

    await act(async () => {
      await dragHandler?.({ payload: { paths: ["/ws/dropped.md"] } });
    });

    expect(ipc.getPathKind).toHaveBeenCalledWith("/ws/dropped.md");
    expect(ipc.openFile).toHaveBeenCalledWith("/ws/dropped.md");
    expect(useEditorStore.getState().currentFilePath).toBe("/ws/dropped.md");
  });

  it("opens a folder from a Tauri drag-drop event", async () => {
    await renderApp({ waitForDrag: true });
    vi.mocked(ipc.getPathKind).mockResolvedValue("directory");

    await act(async () => {
      await dragHandler?.({ payload: { paths: ["/ws/folder"] } });
    });

    expect(ipc.openDirectory).toHaveBeenCalledWith("/ws/folder");
    expect(ipc.openFile).not.toHaveBeenCalled();
  });

  it("ignores non-markdown files from a Tauri drag-drop event", async () => {
    await renderApp({ waitForDrag: true });

    await act(async () => {
      await dragHandler?.({ payload: { paths: ["/ws/notes.txt"] } });
    });

    expect(ipc.openFile).not.toHaveBeenCalled();
    expect(ipc.openDirectory).not.toHaveBeenCalled();
  });

  it("keeps only one active close listener under StrictMode", async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    await waitFor(() => {
      expect(activeCloseListeners).toBe(1);
      expect(activeDragListeners).toBe(1);
    });
  });
});
