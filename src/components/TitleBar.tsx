import { useTheme } from "../hooks/useTheme";
import { pickFile, pickFolder } from "../lib/filePicker";
import { baseName, formatDisplayPath } from "../lib/pathDisplay";
import { useEditorStore } from "../stores/useEditorStore";
import { Icon } from "./Icon";

const actionButton =
  "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-secondary transition-colors hover:bg-surface-raised hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function TitleBar() {
  const currentFilePath = useEditorStore((s) => s.currentFilePath);
  const workspacePath = useEditorStore((s) => s.workspacePath);
  const { resolved, toggle } = useTheme();

  const displayPath = formatDisplayPath(currentFilePath, workspacePath);
  const workspaceLabel = workspacePath ? baseName(workspacePath) : "Markdown workspace";

  return (
    <header
      className="flex h-12 shrink-0 select-none items-center gap-3 border-b border-subtle bg-canvas px-3.5"
      data-testid="titlebar"
    >
      <div aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center text-accent">
        <Icon className="h-[22px] w-[22px]" name="mark" />
      </div>

      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-tertiary">
          {workspaceLabel}
        </div>
        <div className="mt-0.5 truncate text-[13px] font-medium text-primary" title={displayPath}>
          {displayPath}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          className={actionButton}
          onClick={pickFile}
          title="Open a Markdown file (Ctrl+O)"
          type="button"
        >
          <Icon className="h-3.5 w-3.5" name="file" />
          Open file
        </button>
        <button
          className={actionButton}
          onClick={pickFolder}
          title="Open a folder (Ctrl+Shift+O)"
          type="button"
        >
          <Icon className="h-3.5 w-3.5" name="folder" />
          Open folder
        </button>
        <button
          aria-label={resolved === "graphite" ? "Switch to light theme" : "Switch to dark theme"}
          className="grid h-7 w-7 place-items-center rounded-md text-secondary transition-colors hover:bg-surface-raised hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          data-testid="theme-toggle"
          onClick={toggle}
          title="Toggle theme"
          type="button"
        >
          <Icon className="h-4 w-4" name={resolved === "graphite" ? "sun" : "moon"} />
        </button>
      </div>
    </header>
  );
}
