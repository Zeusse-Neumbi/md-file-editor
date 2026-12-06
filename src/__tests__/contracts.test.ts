import { describe, expect, it } from "vitest";
import {
  CONTRACT_VERSION,
  FILE_CHANGED_EVENT,
  IPC_COMMANDS,
  isLineEnding,
  isSaveStatus,
  isViewMode,
  SEARCH_PROGRESS_EVENT,
  SESSION_RESTORED_EVENT,
  WORKSPACE_CHANGED_EVENT,
} from "../types/contracts";

describe("contract pack v1", () => {
  it("has a stable version", () => {
    expect(CONTRACT_VERSION).toBe(1);
  });

  it("AT-00.3.1-1: keeps event names namespaced and unique", () => {
    const events = [
      WORKSPACE_CHANGED_EVENT,
      FILE_CHANGED_EVENT,
      SEARCH_PROGRESS_EVENT,
      SESSION_RESTORED_EVENT,
    ];
    expect(new Set(events).size).toBe(events.length);
    for (const event of events) {
      expect(event).toMatch(/^[a-z]+:\/\/[a-z-]+$/);
    }
  });

  it("keeps IPC command names unique and snake_case", () => {
    const commands = Object.values(IPC_COMMANDS);
    expect(new Set(commands).size).toBe(commands.length);
    for (const command of commands) {
      expect(command).toMatch(/^[a-z][a-z0-9_]*$/);
    }
  });

  it("guards the closed state enums", () => {
    expect(isSaveStatus("saved")).toBe(true);
    expect(isSaveStatus("dirty")).toBe(false);
    expect(isViewMode("split")).toBe(true);
    expect(isViewMode("preview")).toBe(false);
    expect(isLineEnding("crlf")).toBe(true);
    expect(isLineEnding("mixed")).toBe(false);
  });
});
