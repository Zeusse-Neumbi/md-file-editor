export interface ShortcutActions {
  pickFile: () => void;
  pickFolder: () => void;
  toggleSidebar: () => void;
  save: () => void;
}

/**
 * Handles window-level shortcuts. Returns true when the event was consumed.
 */
export function handleGlobalShortcut(event: KeyboardEvent, actions: ShortcutActions): boolean {
  if (event.defaultPrevented) return false;

  const modifier = event.ctrlKey || event.metaKey;
  if (!modifier) return false;

  const key = event.key.toLowerCase();

  if (key === "o") {
    event.preventDefault();
    if (event.shiftKey) {
      actions.pickFolder();
    } else {
      actions.pickFile();
    }
    return true;
  }

  if (key === "s" && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    actions.save();
    return true;
  }

  if (key === "\\" && !event.shiftKey) {
    event.preventDefault();
    actions.toggleSidebar();
    return true;
  }

  return false;
}
