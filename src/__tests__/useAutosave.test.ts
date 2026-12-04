import { renderHook } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTOSAVE_DELAY_MS, type UseAutosaveOptions, useAutosave } from "../hooks/useAutosave";

const baseOptions: UseAutosaveOptions = {
  content: "# Hello",
  filePath: "/tmp/note.md",
  isAutosaveEnabled: true,
  isModified: true,
  saveStatus: "unsaved",
  save: vi.fn().mockResolvedValue(true),
};

describe("useAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("saves after the debounce delay", () => {
    const save = vi.fn().mockResolvedValue(true);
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
    const save = vi.fn().mockResolvedValue(true);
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
    const save = vi.fn().mockResolvedValue(true);
    renderHook(() => useAutosave({ ...baseOptions, isAutosaveEnabled: false, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not save when there is no file", () => {
    const save = vi.fn().mockResolvedValue(true);
    renderHook(() => useAutosave({ ...baseOptions, filePath: null, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not save when content is unmodified", () => {
    const save = vi.fn().mockResolvedValue(true);
    renderHook(() => useAutosave({ ...baseOptions, isModified: false, save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not start another save while one is in flight", () => {
    const save = vi.fn().mockResolvedValue(true);
    renderHook(() => useAutosave({ ...baseOptions, saveStatus: "saving", save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not retry automatically after a save error", () => {
    const save = vi.fn().mockResolvedValue(false);
    renderHook(() => useAutosave({ ...baseOptions, saveStatus: "error", save }));

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("reschedules after a save that left newer edits unsaved", () => {
    const save = vi.fn().mockResolvedValue(true);
    const { rerender } = renderHook((props: UseAutosaveOptions) => useAutosave(props), {
      initialProps: { ...baseOptions, save },
    });

    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    });
    expect(save).toHaveBeenCalledTimes(1);

    // The store moves to "saving" while the write is in flight...
    rerender({ ...baseOptions, saveStatus: "saving", save });
    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    });
    expect(save).toHaveBeenCalledTimes(1);

    // ...then back to "unsaved" because newer edits arrived. The debounce
    // must schedule another write for the newer content.
    rerender({ ...baseOptions, saveStatus: "unsaved", save });
    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    });
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("clears the pending timer on unmount", () => {
    const save = vi.fn().mockResolvedValue(true);
    const { unmount } = renderHook(() => useAutosave({ ...baseOptions, save }));

    unmount();
    act(() => {
      vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 2);
    });
    expect(save).not.toHaveBeenCalled();
  });
});
