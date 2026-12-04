import { describe, expect, it, vi } from "vitest";
import { handleGlobalShortcut, type ShortcutActions } from "../lib/shortcuts";

function actions(): ShortcutActions {
  return {
    pickFile: vi.fn(),
    pickFolder: vi.fn(),
    toggleSidebar: vi.fn(),
    save: vi.fn(),
  };
}

describe("handleGlobalShortcut", () => {
  it("opens a file with Ctrl+O", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "o", ctrlKey: true, cancelable: true });

    expect(handleGlobalShortcut(event, handlers)).toBe(true);
    expect(handlers.pickFile).toHaveBeenCalledTimes(1);
    expect(handlers.pickFolder).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  it("opens a folder with Cmd+Shift+O", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", {
      key: "O",
      metaKey: true,
      shiftKey: true,
      cancelable: true,
    });

    expect(handleGlobalShortcut(event, handlers)).toBe(true);
    expect(handlers.pickFolder).toHaveBeenCalledTimes(1);
    expect(handlers.pickFile).not.toHaveBeenCalled();
  });

  it("saves with Ctrl+S", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "s", ctrlKey: true, cancelable: true });

    expect(handleGlobalShortcut(event, handlers)).toBe(true);
    expect(handlers.save).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("saves with Cmd+S", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "S", metaKey: true, cancelable: true });

    expect(handleGlobalShortcut(event, handlers)).toBe(true);
    expect(handlers.save).toHaveBeenCalledTimes(1);
  });

  it("ignores Shift+Ctrl+S and Alt+Ctrl+S", () => {
    const handlers = actions();
    const shiftSave = new KeyboardEvent("keydown", {
      key: "s",
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    const altSave = new KeyboardEvent("keydown", {
      key: "s",
      ctrlKey: true,
      altKey: true,
      cancelable: true,
    });

    expect(handleGlobalShortcut(shiftSave, handlers)).toBe(false);
    expect(handleGlobalShortcut(altSave, handlers)).toBe(false);
    expect(handlers.save).not.toHaveBeenCalled();
  });

  it("toggles the sidebar with Ctrl+B", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "b", ctrlKey: true, cancelable: true });

    expect(handleGlobalShortcut(event, handlers)).toBe(true);
    expect(handlers.toggleSidebar).toHaveBeenCalledTimes(1);
  });

  it("ignores Shift+Ctrl+B", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", {
      key: "b",
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });

    expect(handleGlobalShortcut(event, handlers)).toBe(false);
    expect(handlers.toggleSidebar).not.toHaveBeenCalled();
  });

  it("ignores shortcuts without a modifier", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "o", cancelable: true });

    expect(handleGlobalShortcut(event, handlers)).toBe(false);
    expect(handlers.pickFile).not.toHaveBeenCalled();
  });

  it("ignores unrelated keys", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "x", ctrlKey: true, cancelable: true });

    expect(handleGlobalShortcut(event, handlers)).toBe(false);
  });

  it("ignores events another handler already consumed", () => {
    const handlers = actions();
    const event = new KeyboardEvent("keydown", { key: "s", ctrlKey: true, cancelable: true });
    event.preventDefault();

    expect(handleGlobalShortcut(event, handlers)).toBe(false);
    expect(handlers.save).not.toHaveBeenCalled();
  });
});
