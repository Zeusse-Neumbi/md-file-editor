import { countCharacters, countWords, readingMinutes } from "../lib/textStats";
import { type SaveStatus, useEditorStore } from "../stores/useEditorStore";

const statusLabel: Record<SaveStatus, string> = {
  saved: "Saved",
  saving: "Saving...",
  unsaved: "Unsaved",
  error: "Save error",
};

const statusDot: Record<SaveStatus, string> = {
  saved: "bg-success",
  saving: "bg-warning",
  unsaved: "bg-tertiary",
  error: "bg-danger",
};

export function StatusBar() {
  const content = useEditorStore((s) => s.currentContent);
  const saveStatus = useEditorStore((s) => s.saveStatus);

  const words = countWords(content);
  const characters = countCharacters(content);
  const minutes = readingMinutes(words);

  return (
    <footer
      className="flex h-7 shrink-0 items-center gap-3 overflow-hidden border-t border-subtle bg-surface px-3 text-[11px] text-secondary select-none"
      data-testid="statusbar"
    >
      <span
        aria-live="polite"
        className="flex shrink-0 items-center gap-1.5"
        data-testid="save-status"
        role="status"
        title={statusLabel[saveStatus]}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${statusDot[saveStatus]}`} />
        {statusLabel[saveStatus]}
      </span>

      <span className="text-strong">·</span>
      <span className="tabular-nums">{words.toLocaleString()} words</span>
      <span className="hidden tabular-nums md:inline">
        {characters.toLocaleString()} characters
      </span>
      <span className="hidden tabular-nums sm:inline">
        {minutes === 0 ? "0 min read" : `${minutes} min read`}
      </span>

      <span className="flex-1" />

      <span className="hidden text-tertiary lg:inline">UTF-8</span>
      <span className="hidden text-strong lg:inline">·</span>
      <span className="text-tertiary">Split</span>
    </footer>
  );
}
