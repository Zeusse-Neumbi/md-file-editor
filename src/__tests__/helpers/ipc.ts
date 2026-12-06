import { vi } from "vitest";
import type * as Ipc from "../../lib/ipc";

type MockedIpc = {
  [K in keyof typeof Ipc]: ReturnType<typeof vi.fn<(typeof Ipc)[K]>>;
};

/**
 * Typed mock for src/lib/ipc. Use inside a `vi.mock` factory:
 *
 *   vi.mock("../../lib/ipc", async () => (await import("./ipc")).createIpcMock());
 */
export function createIpcMock(): MockedIpc {
  return {
    openFile: vi.fn<typeof Ipc.openFile>(),
    saveFile: vi.fn<typeof Ipc.saveFile>(),
    openDirectory: vi.fn<typeof Ipc.openDirectory>(),
    checkFileStatus: vi.fn<typeof Ipc.checkFileStatus>(),
    getPathKind: vi.fn<typeof Ipc.getPathKind>(),
    getAppVersion: vi.fn<typeof Ipc.getAppVersion>(),
    getAppName: vi.fn<typeof Ipc.getAppName>(),
    getDevStartupTarget: vi.fn<typeof Ipc.getDevStartupTarget>(),
  };
}

export type IpcMock = MockedIpc;
