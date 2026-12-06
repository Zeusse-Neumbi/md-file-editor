import { describe, expect, it } from "vitest";
import ipcSource from "../lib/ipc.ts?raw";
import {
  CONTRACT_VERSION,
  FILE_CHANGED_EVENT,
  IPC_COMMANDS,
  isCommandCategory,
  isLineEnding,
  isSaveStatus,
  isThemePreference,
  isTypographyPreset,
  isUpdateChannel,
  isViewMode,
  isWorkspaceEventKind,
  SEARCH_PROGRESS_EVENT,
  SESSION_RESTORED_EVENT,
  WORKSPACE_CHANGED_EVENT,
} from "../types/contracts";

const GUARDS = [
  {
    name: "save status",
    guard: isSaveStatus,
    valid: ["saved", "saving", "unsaved", "error"],
    invalid: ["dirty", ""],
  },
  {
    name: "view mode",
    guard: isViewMode,
    valid: ["write", "split", "read"],
    invalid: ["preview", ""],
  },
  { name: "line ending", guard: isLineEnding, valid: ["lf", "crlf"], invalid: ["mixed", ""] },
  {
    name: "theme",
    guard: isThemePreference,
    valid: ["paper", "graphite", "system"],
    invalid: ["dark", ""],
  },
  {
    name: "typography",
    guard: isTypographyPreset,
    valid: ["editorial", "studio", "mono"],
    invalid: ["serif", ""],
  },
  {
    name: "update channel",
    guard: isUpdateChannel,
    valid: ["stable", "beta"],
    invalid: ["nightly", ""],
  },
  {
    name: "command category",
    guard: isCommandCategory,
    valid: ["file", "edit", "format", "view", "navigate", "export", "settings"],
    invalid: ["other", ""],
  },
  {
    name: "workspace event",
    guard: isWorkspaceEventKind,
    valid: ["tree-changed", "index-progress", "file-changed", "error"],
    invalid: ["other", ""],
  },
];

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

  it("keeps IPC command names unique, snake_case, and in sync with ipc.ts", () => {
    const commands = Object.values(IPC_COMMANDS);
    expect(new Set(commands).size).toBe(commands.length);
    for (const command of commands) {
      expect(command).toMatch(/^[a-z][a-z0-9_]*$/);
    }
    expect(commands).toContain("open_update_check");

    const implemented = [...ipcSource.matchAll(/invoke(?:<[^>]*>)?\(\s*"([a-z0-9_]+)"/g)].map(
      (match) => match[1],
    );
    expect(implemented.length).toBeGreaterThan(0);
    for (const command of implemented) {
      expect(commands, command).toContain(command);
    }
  });

  it("guards every closed enum and event kind", () => {
    for (const { name, guard, valid, invalid } of GUARDS) {
      for (const value of valid) expect(guard(value), `${name}: ${value}`).toBe(true);
      for (const value of invalid) expect(guard(value), `${name}: ${value}`).toBe(false);
    }
  });
});
