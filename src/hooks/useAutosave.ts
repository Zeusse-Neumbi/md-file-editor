import { useEffect, useRef } from "react";

export const AUTOSAVE_DELAY_MS = 1500;

export interface UseAutosaveOptions {
  content: string;
  filePath: string | null;
  isAutosaveEnabled: boolean;
  isModified: boolean;
  save: () => Promise<void>;
}

/**
 * Saves after the user stops typing. The timer resets on every content change,
 * even while `isModified` remains true.
 */
export function useAutosave({
  content,
  filePath,
  isAutosaveEnabled,
  isModified,
  save,
}: UseAutosaveOptions): void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: content resets the debounce timer even when isModified stays true.
  useEffect(() => {
    if (!isAutosaveEnabled || !isModified || !filePath) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      void save();
    }, AUTOSAVE_DELAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [content, filePath, isAutosaveEnabled, isModified, save]);
}
