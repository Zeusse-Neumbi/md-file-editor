import { renderHook } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTOSAVE_DELAY_MS, type UseAutosaveOptions, useAutosave } from "../hooks/useAutosave";

const baseOptions: UseAutosaveOptions = {
  content: "# Hello",
  filePath: "/tmp/note.md",
  isAutosaveEnabled: true,
  isModified: true,
  save: vi.fn().mockResolvedValue(undefined),
};

describe("useAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("saves after the debounce delay", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    renderHook(() => useAutosave({ ...baseOptions, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS - 1);
    });
    expect(save).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("resets the timer when content changes", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { rerender } = renderHook((props: UseAutosaveOptions) => useAutosave(props), {
      initialProps: { ...baseOptions, save },
    });

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS - 500);
    });

    rerender({ ...baseOptions, content: "# Changed", save });

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS - 1);
    });
    expect(save).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("does not save when autosave is disabled", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    renderHook(() => useAutosave({ ...baseOptions, isAutosaveEnabled: false, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not save when there is no file", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    renderHook(() => useAutosave({ ...baseOptions, filePath: null, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not save when content is unmodified", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    renderHook(() => useAutosave({ ...baseOptions, isModified: false, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("clears the pending timer on unmount", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { unmount } = renderHook(() => useAutosave({ ...baseOptions, save }));

    unmount();
    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });
});
