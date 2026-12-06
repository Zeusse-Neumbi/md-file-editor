import { vi } from "vitest";

/**
 * Typed mock for src/lib/ipc. Use inside a `vi.mock` factory:
 *
 *   vi.mock("../../lib/ipc", async () => (await import("./ipc")).createIpcMock());
 */
export function createIpcMock() {
  return {
    openFile: vi.fn(),
    saveFile: vi.fn(),
    openDirectory: vi.fn(),
    checkFileStatus: vi.fn(),
    getPathKind: vi.fn(),
    getAppVersion: vi.fn(),
    getAppName: vi.fn(),
    getDevStartupTarget: vi.fn(),
  };
}

export type IpcMock = ReturnType<typeof createIpcMock>;
