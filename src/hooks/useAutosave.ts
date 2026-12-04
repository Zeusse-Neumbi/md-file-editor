import { useEffect, useRef } from "react";
import type { SaveStatus } from "../stores/useEditorStore";

export const AUTOSAVE_DELAY_MS = 1500;

export interface UseAutosaveOptions {
  content: string;
  filePath: string | null;
  isAutosaveEnabled: boolean;
  isModified: boolean;
  saveStatus: SaveStatus;
  save: () => Promise<boolean>;
}

/**
 * Saves after the user stops typing. The timer resets on every content change,
 * even while `isModified` remains true.
 *
 * A save that finishes while newer edits exist leaves `saveStatus` as
 * `unsaved`, which reschedules this timer. `error` is intentionally terminal
 * until the next edit or manual save, so a failing write cannot loop.
 */
export function useAutosave({
  content,
  filePath,
  isAutosaveEnabled,
  isModified,
  saveStatus,
  save,
}: UseAutosaveOptions): void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: content resets the debounce timer even when isModified stays true.
  useEffect(() => {
    if (!isAutosaveEnabled || !isModified || !filePath) return;
    if (saveStatus === "saving" || saveStatus === "error") return;

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      void save();
    }, AUTOSAVE_DELAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [content, filePath, isAutosaveEnabled, isModified, saveStatus, save]);
}
