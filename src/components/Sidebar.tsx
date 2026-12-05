import { useState } from "react";
import { baseName } from "../lib/pathDisplay";
import { useEditorStore } from "../stores/useEditorStore";
import { Icon } from "./Icon";

export function Sidebar() {
  const fileTree = useEditorStore((s) => s.fileTree);
  const workspacePath = useEditorStore((s) => s.workspacePath);
  const isLoadingFileTree = useEditorStore((s) => s.isLoadingFileTree);
  const openFile = useEditorStore((s) => s.openFile);
  const currentFilePath = useEditorStore((s) => s.currentFilePath);
  const [query, setQuery] = useState("");

  if (!workspacePath) return null;

  const visibleEntries = fileTree.filter((entry) => entry.is_dir || entry.is_markdown);
  const hasMarkdownEntry = fileTree.some((entry) => !entry.is_dir && entry.is_markdown);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredEntries = normalizedQuery
    ? visibleEntries.filter((entry) => entry.name.toLowerCase().includes(normalizedQuery))
    : visibleEntries;

  return (
    <aside
      aria-label="Workspace files"
      className="flex h-full w-[264px] shrink-0 flex-col overflow-hidden border-r border-subtle bg-surface"
      data-testid="sidebar"
    >
      <div className="flex h-10 shrink-0 items-center gap-1.5 px-3.5">
        <div
          className="min-w-0 flex-1 truncate text-xs font-semibold text-primary"
          title={workspacePath}
        >
          {baseName(workspacePath)}
        </div>
        <button
          aria-label="Collapse sidebar"
          className="grid h-6 w-6 place-items-center rounded text-tertiary transition-colors hover:bg-surface-raised hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          title="Collapse sidebar (Ctrl+\\)"
          type="button"
        >
          <Icon className="h-3.5 w-3.5" name="panel-left" />
        </button>
      </div>

      <label className="file-filter mx-2.5 mb-2 flex h-7 items-center gap-1.5 rounded-md border border-transparent bg-surface-sunken px-2 text-tertiary">
        <Icon className="h-3.5 w-3.5" name="search" />
        <input
          aria-label="Filter files"
          className="min-w-0 flex-1 border-0 bg-transparent text-xs text-primary outline-none placeholder:text-tertiary"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter files"
          type="search"
          value={query}
        />
        {query ? (
          <button
            aria-label="Clear filter"
            className="grid h-4 w-4 place-items-center rounded text-tertiary hover:text-primary"
            onClick={() => setQuery("")}
            type="button"
          >
            <Icon className="h-3 w-3" name="x" />
          </button>
        ) : null}
      </label>

      <div className="flex-1 overflow-y-auto px-1.5 pb-3">
        {isLoadingFileTree ? (
          <div className="px-2 py-2 text-xs italic text-tertiary">Loading...</div>
        ) : (
          <>
            {filteredEntries.length > 0 ? (
              <ul className="py-0.5">
                {filteredEntries.map((entry) => {
                  const isSelectable = !entry.is_dir && entry.is_markdown;
                  const isActive = currentFilePath === entry.path;
                  return (
                    <li key={entry.path}>
                      <button
                        aria-current={isActive ? "page" : undefined}
                        className={`relative flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          isActive
                            ? "bg-accent-soft text-primary"
                            : "text-secondary hover:bg-surface-raised hover:text-primary"
                        } ${isSelectable ? "cursor-pointer" : "cursor-default text-tertiary"}`}
                        disabled={!isSelectable}
                        onClick={() => {
                          if (isSelectable) void openFile(entry.path);
                        }}
                        title={entry.path}
                        type="button"
                      >
                        {isActive ? (
                          <span className="absolute bottom-1.5 left-0 top-1.5 w-0.5 rounded-full bg-accent" />
                        ) : null}
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? "text-accent" : "text-tertiary"
                          }`}
                          name={entry.is_dir ? "folder" : "file"}
                        />
                        <span className="truncate">{entry.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {normalizedQuery && filteredEntries.length === 0 ? (
              <div className="px-2 py-2 text-xs text-tertiary">No matches.</div>
            ) : null}

            {!hasMarkdownEntry && !normalizedQuery ? (
              <div className="px-2 py-2 text-xs text-tertiary">No markdown files found</div>
            ) : null}
          </>
        )}
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between border-t border-subtle px-3 text-[10.5px] text-tertiary">
        <span>
          {visibleEntries.filter((entry) => !entry.is_dir).length} file
          {visibleEntries.filter((entry) => !entry.is_dir).length === 1 ? "" : "s"}
        </span>
        <span>Markdown</span>
      </div>
    </aside>
  );
}
