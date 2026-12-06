import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/ipc", async () => (await import("./ipc")).createIpcMock());

import * as ipc from "../../lib/ipc";
import { useEditorStore } from "../../stores/useEditorStore";
import { createIpcMock } from "./ipc";
import { resetEditorStore } from "./store";

beforeEach(() => {
  resetEditorStore();
  vi.clearAllMocks();
});

describe("test harness", () => {
  it("AT-00.2.2-1: resets store state and exposes a typed IPC mock", async () => {
    vi.mocked(ipc.openFile).mockResolvedValue({
      path: "/test/harness.md",
      content: "# Harness",
      is_modified: false,
    });
    vi.mocked(ipc.checkFileStatus).mockResolvedValue([true, 100]);

    await useEditorStore.getState().openFile("/test/harness.md");
    expect(useEditorStore.getState().currentFilePath).toBe("/test/harness.md");
    expect(useEditorStore.getState().currentContent).toBe("# Harness");

    resetEditorStore();
    expect(useEditorStore.getState().currentFilePath).toBeNull();
    expect(useEditorStore.getState().currentContent).toBe("");

    expect(Object.keys(createIpcMock()).sort()).toEqual(Object.keys(ipc).sort());
  });

  it("accepts per-test overrides without leaking them", () => {
    resetEditorStore({ isSidebarOpen: false, saveStatus: "error" });
    expect(useEditorStore.getState().isSidebarOpen).toBe(false);
    expect(useEditorStore.getState().saveStatus).toBe("error");

    resetEditorStore();
    expect(useEditorStore.getState().isSidebarOpen).toBe(true);
    expect(useEditorStore.getState().saveStatus).toBe("saved");
  });
});
