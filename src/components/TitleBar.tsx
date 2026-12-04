import { pickFile, pickFolder } from "../lib/filePicker";
import { formatDisplayPath } from "../lib/pathDisplay";
import { useEditorStore } from "../stores/useEditorStore";

const statusColorMap: Record<string, string> = {
  saved: "bg-status-saved",
  saving: "bg-status-saving",
  unsaved: "bg-status-unsaved",
  error: "bg-status-error",
};

const statusLabelMap: Record<string, string> = {
  saved: "Saved",
  saving: "Saving...",
  unsaved: "Unsaved",
  error: "Save error",
};

export function TitleBar() {
  const currentFilePath = useEditorStore((s) => s.currentFilePath);
  const workspacePath = useEditorStore((s) => s.workspacePath);
  const saveStatus = useEditorStore((s) => s.saveStatus);

  const displayPath = formatDisplayPath(currentFilePath, workspacePath);

  return (
    <div
      className="h-10 bg-titlebar-bg border-b border-border flex items-center px-3 gap-3 select-none shrink-0"
      data-testid="titlebar"
    >
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={pickFile}
          className="text-xs px-2 py-1 rounded border border-border text-gray-300 hover:bg-sidebar-hover hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          title="Open a Markdown file (Ctrl+O)"
        >
          Open file
        </button>
        <button
          type="button"
          onClick={pickFolder}
          className="text-xs px-2 py-1 rounded border border-border text-gray-300 hover:bg-sidebar-hover hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          title="Open a folder (Ctrl+Shift+O)"
        >
          Open folder
        </button>
      </div>

      {/* File path */}
      <div className="text-sm text-gray-300 truncate flex-1">{displayPath}</div>

      {/* Save status indicator */}
      <div
        aria-live="polite"
        className="flex items-center gap-1.5 shrink-0"
        data-testid="save-status"
        role="status"
        title={statusLabelMap[saveStatus]}
      >
        <span className={`w-2 h-2 rounded-full ${statusColorMap[saveStatus]}`} />
        <span className="text-xs text-gray-500 hidden sm:inline">{statusLabelMap[saveStatus]}</span>
      </div>
    </div>
  );
}
