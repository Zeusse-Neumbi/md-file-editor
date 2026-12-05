import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyTheme,
  initializeTheme,
  readThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  useTheme,
} from "../hooks/useTheme";

function mockSystemDark(dark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: dark && query.includes("dark"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
}

describe("useTheme", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = "paper";
    mockSystemDark(false);
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = "paper";
  });

  it("defaults to system and resolves to paper in a light system", () => {
    expect(readThemePreference()).toBe("system");
    expect(resolveTheme("system")).toBe("paper");
  });

  it("resolves system to graphite when the OS prefers dark", () => {
    mockSystemDark(true);
    expect(resolveTheme("system")).toBe("graphite");
  });

  it("applies and persists an explicit theme", () => {
    expect(applyTheme("graphite")).toBe("graphite");
    expect(document.documentElement.dataset.theme).toBe("graphite");

    window.localStorage.setItem(THEME_STORAGE_KEY, "paper");
    expect(readThemePreference()).toBe("paper");
  });

  it("initializes before render", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "graphite");
    initializeTheme();
    expect(document.documentElement.dataset.theme).toBe("graphite");
  });

  it("toggles between paper and graphite", () => {
    const { result } = renderHook(() => useTheme());

    act(() => result.current.setPreference("paper"));
    expect(document.documentElement.dataset.theme).toBe("paper");

    act(() => result.current.toggle());
    expect(document.documentElement.dataset.theme).toBe("graphite");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("graphite");
  });
});
