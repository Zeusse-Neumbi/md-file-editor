import { isTauri } from "@tauri-apps/api/core";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useStartupTarget } from "../hooks/useStartupTarget";
import { getDevStartupTarget } from "../lib/ipc";

vi.mock("@tauri-apps/api/core", () => ({
  isTauri: vi.fn(),
}));

vi.mock("../lib/ipc", () => ({
  getDevStartupTarget: vi.fn(),
}));

function options() {
  return {
    openFile: vi.fn().mockResolvedValue(undefined),
    openDirectory: vi.fn().mockResolvedValue(undefined),
  };
}

describe("useStartupTarget", () => {
  beforeEach(() => {
    vi.mocked(isTauri).mockReturnValue(true);
    vi.mocked(getDevStartupTarget).mockResolvedValue(null);
    vi.clearAllMocks();
  });

  it("opens a file target", async () => {
    const handlers = options();
    vi.mocked(getDevStartupTarget).mockResolvedValue({ path: "/tmp/note.md", is_dir: false });

    renderHook(() => useStartupTarget(handlers));

    await waitFor(() => {
      expect(handlers.openFile).toHaveBeenCalledWith("/tmp/note.md");
    });
    expect(handlers.openDirectory).not.toHaveBeenCalled();
  });

  it("opens a directory target", async () => {
    const handlers = options();
    vi.mocked(getDevStartupTarget).mockResolvedValue({
      path: "/tmp/workspace",
      is_dir: true,
    });

    renderHook(() => useStartupTarget(handlers));

    await waitFor(() => {
      expect(handlers.openDirectory).toHaveBeenCalledWith("/tmp/workspace");
    });
    expect(handlers.openFile).not.toHaveBeenCalled();
  });

  it("does nothing when no target is configured", async () => {
    const handlers = options();
    renderHook(() => useStartupTarget(handlers));

    await waitFor(() => {
      expect(getDevStartupTarget).toHaveBeenCalledTimes(1);
    });
    expect(handlers.openFile).not.toHaveBeenCalled();
    expect(handlers.openDirectory).not.toHaveBeenCalled();
  });

  it("ignores startup errors", async () => {
    const handlers = options();
    vi.mocked(getDevStartupTarget).mockRejectedValue("no bridge");

    renderHook(() => useStartupTarget(handlers));

    await waitFor(() => {
      expect(getDevStartupTarget).toHaveBeenCalledTimes(1);
    });
    expect(handlers.openFile).not.toHaveBeenCalled();
  });

  it("does nothing outside a Tauri webview", async () => {
    const handlers = options();
    vi.mocked(isTauri).mockReturnValue(false);

    renderHook(() => useStartupTarget(handlers));

    expect(getDevStartupTarget).not.toHaveBeenCalled();
    expect(handlers.openFile).not.toHaveBeenCalled();
  });
});
