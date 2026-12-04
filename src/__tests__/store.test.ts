import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEditorStore } from "../stores/useEditorStore";

// Mock the IPC module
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

import * as ipc from "../lib/ipc";

type StoreState = ReturnType<typeof useEditorStore.getState>;

function resetStore(overrides: Partial<StoreState> = {}) {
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
    isAutosaveEnabled: true,
    saveStatus: "saved",
    toastMessage: null,
    toastType: "info",
    ...overrides,
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useEditorStore", () => {
  beforeEach(() => {
    useEditorStore.getState().dismissToast();
    vi.clearAllMocks();
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 100]);
    resetStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should have initial state", () => {
    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBeNull();
    expect(state.currentContent).toBe("");
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
    expect(state.isAutosaveEnabled).toBe(true);
  });

  it("should update content and mark as modified", () => {
    useEditorStore.getState().updateContent("new content");
    const state = useEditorStore.getState();
    expect(state.currentContent).toBe("new content");
    expect(state.isModified).toBe(true);
    expect(state.saveStatus).toBe("unsaved");
  });

  it("should mark as saved when content matches savedContent", () => {
    useEditorStore.setState({ savedContent: "same", currentContent: "same" });
    useEditorStore.getState().updateContent("same");
    const state = useEditorStore.getState();
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
  });

  it("should open file and populate state", async () => {
    const mockFileState = {
      path: "/test/file.md",
      content: "# Hello",
      is_modified: false,
    };
    vi.mocked(ipc.openFile).mockResolvedValue(mockFileState);

    await useEditorStore.getState().openFile("/test/file.md");

    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBe("/test/file.md");
    expect(state.currentContent).toBe("# Hello");
    expect(state.savedContent).toBe("# Hello");
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
    expect(state.lastKnownMtime).toBe(100);
  });

  it("should show toast on openFile error", async () => {
    vi.mocked(ipc.openFile).mockRejectedValue("File not found");

    await useEditorStore.getState().openFile("/bad/file.md");

    const state = useEditorStore.getState();
    expect(state.toastMessage).toBe("File not found");
    expect(state.toastType).toBe("error");
  });

  it("should save file and update state", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "# Saved",
      isModified: true,
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);

    await expect(useEditorStore.getState().saveFile()).resolves.toBe(true);

    const state = useEditorStore.getState();
    expect(state.saveStatus).toBe("saved");
    expect(state.savedContent).toBe("# Saved");
    expect(state.isModified).toBe(false);
    expect(ipc.saveFile).toHaveBeenCalledWith("/test/file.md", "# Saved");
  });

  it("should show toast and return false on saveFile error", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "# Content",
      isModified: true,
    });
    vi.mocked(ipc.saveFile).mockRejectedValue("Permission denied");

    await expect(useEditorStore.getState().saveFile()).resolves.toBe(false);

    const state = useEditorStore.getState();
    expect(state.saveStatus).toBe("error");
    expect(state.toastMessage).toBe("Permission denied");
    expect(state.isModified).toBe(true);
  });

  it("reports when saving without an open file", async () => {
    await expect(useEditorStore.getState().saveFile()).resolves.toBe(false);

    expect(ipc.saveFile).not.toHaveBeenCalled();
    expect(useEditorStore.getState().toastMessage).toBe("No file is open to save.");
  });

  it("keeps newer edits modified when content changes during a save", async () => {
    const write = deferred<void>();
    vi.mocked(ipc.saveFile).mockImplementation(() => write.promise);
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "first",
      savedContent: "first",
      isModified: false,
    });

    const pending = useEditorStore.getState().saveFile();
    await vi.waitFor(() => expect(ipc.saveFile).toHaveBeenCalledWith("/test/file.md", "first"));

    useEditorStore.getState().updateContent("second");
    write.resolve();

    await expect(pending).resolves.toBe(true);
    let state = useEditorStore.getState();
    expect(state.isModified).toBe(true);
    expect(state.saveStatus).toBe("unsaved");
    expect(state.savedContent).toBe("first");

    // The newer content can still be saved afterwards.
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);
    await expect(useEditorStore.getState().saveFile()).resolves.toBe(true);

    state = useEditorStore.getState();
    expect(ipc.saveFile).toHaveBeenLastCalledWith("/test/file.md", "second");
    expect(state.savedContent).toBe("second");
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
  });

  it("serializes concurrent saves", async () => {
    const writes: Array<() => void> = [];
    let active = 0;
    let maxActive = 0;

    vi.mocked(ipc.saveFile).mockImplementation(async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise<void>((resolve) => writes.push(resolve));
      active -= 1;
    });

    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "# Concurrent",
      isModified: true,
    });

    const first = useEditorStore.getState().saveFile();
    const second = useEditorStore.getState().saveFile();

    await vi.waitFor(() => expect(writes).toHaveLength(1));
    writes[0]();
    await vi.waitFor(() => expect(writes).toHaveLength(2));
    writes[1]();

    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(maxActive).toBe(1);
    expect(ipc.saveFile).toHaveBeenCalledTimes(2);
  });

  it("continues the save queue after a failed write", async () => {
    vi.mocked(ipc.saveFile).mockRejectedValueOnce("Disk full").mockResolvedValueOnce(undefined);
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "# Retry",
      isModified: true,
    });

    const first = useEditorStore.getState().saveFile();
    const second = useEditorStore.getState().saveFile();

    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
    expect(ipc.saveFile).toHaveBeenCalledTimes(2);
    expect(useEditorStore.getState().saveStatus).toBe("saved");
  });

  it("flushes a dirty file before opening another", async () => {
    useEditorStore.setState({
      currentFilePath: "/a.md",
      currentContent: "edited",
      savedContent: "original",
      isModified: true,
    });
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/b.md",
      content: "# B",
      is_modified: false,
    });

    await useEditorStore.getState().openFile("/b.md");

    expect(ipc.saveFile).toHaveBeenCalledWith("/a.md", "edited");
    expect(ipc.openFile).toHaveBeenCalledWith("/b.md");
    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBe("/b.md");
    expect(state.currentContent).toBe("# B");
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
  });

  it("aborts opening another file when the dirty flush fails", async () => {
    useEditorStore.setState({
      currentFilePath: "/a.md",
      currentContent: "edited",
      savedContent: "original",
      isModified: true,
    });
    vi.mocked(ipc.saveFile).mockRejectedValue("Disk full");
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/b.md",
      content: "# B",
      is_modified: false,
    });

    await useEditorStore.getState().openFile("/b.md");

    expect(ipc.openFile).not.toHaveBeenCalled();
    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBe("/a.md");
    expect(state.currentContent).toBe("edited");
    expect(state.isModified).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.toastMessage).toBe("Disk full");
  });

  it("ignores an older open response that resolves after a newer one", async () => {
    const openA = deferred<ipc.FileState>();
    const openB = deferred<ipc.FileState>();

    vi.mocked(ipc.openFile).mockImplementation((path) =>
      path === "/a.md" ? openA.promise : openB.promise,
    );

    const first = useEditorStore.getState().openFile("/a.md");
    const second = useEditorStore.getState().openFile("/b.md");

    openB.resolve({ path: "/b.md", content: "# B", is_modified: false });
    await vi.waitFor(() => {
      expect(useEditorStore.getState().currentFilePath).toBe("/b.md");
    });

    openA.resolve({ path: "/a.md", content: "# A", is_modified: false });
    await first;
    await second;

    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBe("/b.md");
    expect(state.currentContent).toBe("# B");
  });

  it("ignores an older open error after a newer open succeeds", async () => {
    const openA = deferred<ipc.FileState>();
    const openB = deferred<ipc.FileState>();

    vi.mocked(ipc.openFile).mockImplementation((path) =>
      path === "/a.md" ? openA.promise : openB.promise,
    );

    const first = useEditorStore.getState().openFile("/a.md");
    const second = useEditorStore.getState().openFile("/b.md");

    openB.resolve({ path: "/b.md", content: "# B", is_modified: false });
    await vi.waitFor(() => {
      expect(useEditorStore.getState().currentFilePath).toBe("/b.md");
    });

    openA.reject("A failed");
    await first;
    await second;

    expect(useEditorStore.getState().currentFilePath).toBe("/b.md");
    expect(useEditorStore.getState().toastMessage).toBeNull();
  });

  it("refuses to overwrite a file that changed on disk", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 200]);

    await expect(useEditorStore.getState().saveFile()).resolves.toBe(false);

    expect(ipc.saveFile).not.toHaveBeenCalled();
    const state = useEditorStore.getState();
    expect(state.saveStatus).toBe("error");
    expect(state.isModified).toBe(true);
    expect(state.externalChangeDetected).toBe(true);
    expect(state.toastMessage).toContain("changed on disk");
  });

  it("keeps the conflict error while the user keeps editing", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 200]);

    await useEditorStore.getState().saveFile();
    useEditorStore.getState().updateContent("more local edits");

    const state = useEditorStore.getState();
    expect(state.isModified).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.externalChangeDetected).toBe(true);
  });

  it("clears the conflict flag after reopening the file", async () => {
    useEditorStore.setState({
      externalChangeDetected: true,
      saveStatus: "error",
      isModified: false,
    });
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/test/file.md",
      content: "# Disk version",
      is_modified: false,
    });

    await useEditorStore.getState().openFile("/test/file.md");

    const state = useEditorStore.getState();
    expect(state.externalChangeDetected).toBe(false);
    expect(state.saveStatus).toBe("saved");
    expect(state.currentContent).toBe("# Disk version");
  });

  it("refuses to recreate a file that disappeared from disk", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([false, 0]);

    await expect(useEditorStore.getState().saveFile()).resolves.toBe(false);

    expect(ipc.saveFile).not.toHaveBeenCalled();
    expect(useEditorStore.getState().toastMessage).toContain("no longer exists");
  });

  it("tracks the mtime written by a successful save", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "next",
      savedContent: "old",
      isModified: true,
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.checkFileStatus)
      .mockResolvedValueOnce([true, 100])
      .mockResolvedValueOnce([true, 101]);

    await expect(useEditorStore.getState().saveFile()).resolves.toBe(true);

    expect(useEditorStore.getState().lastKnownMtime).toBe(101);
  });

  it("increments conflictRevision for each refused save", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      lastKnownMtime: 100,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 200]);

    await useEditorStore.getState().saveFile();
    expect(useEditorStore.getState().conflictRevision).toBe(1);

    await useEditorStore.getState().saveFile();
    expect(useEditorStore.getState().conflictRevision).toBe(2);
  });

  it("force-saves over an external change and refreshes the mtime", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      saveStatus: "error",
      lastKnownMtime: 100,
      externalChangeDetected: true,
      conflictRevision: 1,
    });
    vi.mocked(ipc.saveFile).mockResolvedValue(undefined);
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 200]);

    await expect(useEditorStore.getState().saveFile({ force: true })).resolves.toBe(true);

    expect(ipc.saveFile).toHaveBeenCalledWith("/test/file.md", "local edit");
    // The conflict pre-check is skipped; only the post-write status read runs.
    expect(ipc.checkFileStatus).toHaveBeenCalledTimes(1);
    const state = useEditorStore.getState();
    expect(state.lastKnownMtime).toBe(200);
    expect(state.externalChangeDetected).toBe(false);
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
  });

  it("keeps the conflict when a forced save fails", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      saveStatus: "error",
      lastKnownMtime: 100,
      externalChangeDetected: true,
      conflictRevision: 1,
    });
    vi.mocked(ipc.saveFile).mockRejectedValue("Permission denied");

    await expect(useEditorStore.getState().saveFile({ force: true })).resolves.toBe(false);

    const state = useEditorStore.getState();
    expect(state.externalChangeDetected).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.isModified).toBe(true);
    expect(state.toastMessage).toBe("Permission denied");
  });

  it("reloads the file from disk and resets all file state", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      saveStatus: "error",
      lastKnownMtime: 100,
      externalChangeDetected: true,
      conflictRevision: 1,
    });
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/test/file.md",
      content: "# Disk version",
      is_modified: false,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 300]);

    await expect(useEditorStore.getState().reloadCurrentFile()).resolves.toBe(true);

    expect(ipc.openFile).toHaveBeenCalledWith("/test/file.md");
    // Reload discards local edits; it must not flush them first.
    expect(ipc.saveFile).not.toHaveBeenCalled();
    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBe("/test/file.md");
    expect(state.currentContent).toBe("# Disk version");
    expect(state.savedContent).toBe("# Disk version");
    expect(state.isModified).toBe(false);
    expect(state.saveStatus).toBe("saved");
    expect(state.lastKnownMtime).toBe(300);
    expect(state.externalChangeDetected).toBe(false);
  });

  it("keeps the conflict when reloading from disk fails", async () => {
    useEditorStore.setState({
      currentFilePath: "/test/file.md",
      currentContent: "local edit",
      savedContent: "original",
      isModified: true,
      saveStatus: "error",
      lastKnownMtime: 100,
      externalChangeDetected: true,
      conflictRevision: 1,
    });
    vi.mocked(ipc.openFile).mockRejectedValue("Read failed");

    await expect(useEditorStore.getState().reloadCurrentFile()).resolves.toBe(false);

    const state = useEditorStore.getState();
    expect(state.currentContent).toBe("local edit");
    expect(state.isModified).toBe(true);
    expect(state.saveStatus).toBe("error");
    expect(state.externalChangeDetected).toBe(true);
    expect(state.toastMessage).toBe("Read failed");
  });

  it("ignores a reload response if the file path changes", async () => {
    const reload = deferred<ipc.FileState>();
    vi.mocked(ipc.openFile).mockImplementation(() => reload.promise);
    useEditorStore.setState({
      currentFilePath: "/a.md",
      currentContent: "A",
      savedContent: "A",
      isModified: false,
      lastKnownMtime: 10,
    });

    const pending = useEditorStore.getState().reloadCurrentFile();
    await vi.waitFor(() => expect(ipc.openFile).toHaveBeenCalledWith("/a.md"));

    useEditorStore.setState({
      currentFilePath: "/b.md",
      currentContent: "B",
      savedContent: "B",
      isModified: false,
      saveStatus: "saved",
      lastKnownMtime: 20,
    });

    reload.resolve({ path: "/a.md", content: "stale disk A", is_modified: false });
    await expect(pending).resolves.toBe(false);

    const state = useEditorStore.getState();
    expect(state.currentFilePath).toBe("/b.md");
    expect(state.currentContent).toBe("B");
    expect(state.lastKnownMtime).toBe(20);
  });

  it("should open directory and populate file tree", async () => {
    const mockEntries = [
      { name: "subdir", path: "/ws/subdir", is_dir: true, is_markdown: false },
      { name: "doc.md", path: "/ws/doc.md", is_dir: false, is_markdown: true },
    ];
    vi.mocked(ipc.openDirectory).mockResolvedValue(mockEntries);

    await useEditorStore.getState().openDirectory("/ws");

    const state = useEditorStore.getState();
    expect(state.workspacePath).toBe("/ws");
    expect(state.fileTree).toEqual(mockEntries);
    expect(state.isSidebarOpen).toBe(true);
  });

  it("should toggle sidebar", () => {
    useEditorStore.getState().setSidebarOpen(false);
    expect(useEditorStore.getState().isSidebarOpen).toBe(false);

    useEditorStore.getState().setSidebarOpen(true);
    expect(useEditorStore.getState().isSidebarOpen).toBe(true);
  });

  it("should toggle autosave", () => {
    useEditorStore.getState().setAutosaveEnabled(false);
    expect(useEditorStore.getState().isAutosaveEnabled).toBe(false);

    useEditorStore.getState().setAutosaveEnabled(true);
    expect(useEditorStore.getState().isAutosaveEnabled).toBe(true);
  });

  it("should show and auto-dismiss toast", async () => {
    vi.useFakeTimers();
    useEditorStore.getState().showToast("Test message", "success");
    expect(useEditorStore.getState().toastMessage).toBe("Test message");
    expect(useEditorStore.getState().toastType).toBe("success");

    vi.advanceTimersByTime(4000);
    expect(useEditorStore.getState().toastMessage).toBeNull();
    vi.useRealTimers();
  });

  it("does not let an older toast timer dismiss a newer toast", () => {
    vi.useFakeTimers();

    useEditorStore.getState().showToast("First");
    vi.advanceTimersByTime(3000);

    useEditorStore.getState().showToast("Second");
    vi.advanceTimersByTime(1000);
    expect(useEditorStore.getState().toastMessage).toBe("Second");

    vi.advanceTimersByTime(3000);
    expect(useEditorStore.getState().toastMessage).toBeNull();
  });

  it("should dismiss toast manually", () => {
    useEditorStore.getState().showToast("Message");
    useEditorStore.getState().dismissToast();
    expect(useEditorStore.getState().toastMessage).toBeNull();
  });
});
