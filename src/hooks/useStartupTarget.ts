import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useRef } from "react";
import { getDevStartupTarget } from "../lib/ipc";

interface UseStartupTargetOptions {
  openDirectory: (path: string) => Promise<void>;
  openFile: (path: string) => Promise<void>;
}

/**
 * Opens the debug startup path once per app launch.
 * The command returns null in release builds, so this is a no-op outside dev.
 */
export function useStartupTarget({ openDirectory, openFile }: UseStartupTargetOptions): void {
  const handled = useRef(false);

  useEffect(() => {
    if (!isTauri() || handled.current) return;
    handled.current = true;

    void (async () => {
      const target = await getDevStartupTarget().catch(() => null);
      if (!target) return;

      if (target.is_dir) {
        await openDirectory(target.path);
      } else {
        await openFile(target.path);
      }
    })();
  }, [openDirectory, openFile]);
}
