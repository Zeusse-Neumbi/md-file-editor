import { useEditorStore } from "../stores/useEditorStore";

export function Sidebar() {
  const fileTree = useEditorStore((s) => s.fileTree);
  const workspacePath = useEditorStore((s) => s.workspacePath);
  const isLoadingFileTree = useEditorStore((s) => s.isLoadingFileTree);
  const openFile = useEditorStore((s) => s.openFile);
  const currentFilePath = useEditorStore((s) => s.currentFilePath);

  if (!workspacePath) return null;

  const visibleEntries = fileTree.filter((entry) => entry.is_dir || entry.is_markdown);
  const hasMarkdownEntry = fileTree.some((entry) => !entry.is_dir && entry.is_markdown);

  const handleFileClick = (path: string) => {
    openFile(path);
  };

  return (
    <aside
      aria-label="Workspace files"
      className="w-60 h-full bg-sidebar-bg border-r border-border flex flex-col overflow-hidden"
      data-testid="sidebar"
    >
      <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider border-b border-border">
        Explorer
      </div>
      <div className="flex-1 overflow-y-auto">
        {isLoadingFileTree ? (
          <div className="px-3 py-2 text-sm text-gray-500 italic">Loading...</div>
        ) : (
          <>
            {visibleEntries.length > 0 ? (
              <ul className="py-1">
                {visibleEntries.map((entry) => {
                  const isSelectable = !entry.is_dir && entry.is_markdown;
                  return (
                    <li key={entry.path}>
                      <button
                        type="button"
                        className={`w-full text-left px-3 py-1 text-sm flex items-center gap-2 hover:bg-sidebar-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          currentFilePath === entry.path
                            ? "bg-sidebar-hover text-white"
                            : "text-gray-300"
                        } ${isSelectable ? "cursor-pointer" : "cursor-default"}`}
                        onClick={() => {
                          if (isSelectable) handleFileClick(entry.path);
                        }}
                        disabled={!isSelectable}
                        aria-current={currentFilePath === entry.path ? "true" : undefined}
                      >
                        <span className="flex-shrink-0">{entry.is_dir ? "📁" : "📝"}</span>
                        <span className="truncate">{entry.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {!hasMarkdownEntry ? (
              <div className="px-3 py-2 text-sm text-gray-500 italic">No markdown files found</div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  );
}
