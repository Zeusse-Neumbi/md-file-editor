import { useEffect, useRef } from "react";

interface FileConflictProps {
  open: boolean;
  isResolving: boolean;
  error: string | null;
  onReload: () => void;
  onOverwrite: () => void;
  onCancel: () => void;
}

const buttonBase =
  "rounded-md border border-subtle px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function FileConflict({
  open,
  isResolving,
  error,
  onReload,
  onOverwrite,
  onCancel,
}: FileConflictProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && !isResolving) {
      cancelButtonRef.current?.focus();
    }
  }, [open, isResolving]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isResolving) {
        event.preventDefault();
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isResolving, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay">
      <div
        aria-describedby="file-conflict-description"
        aria-labelledby="file-conflict-title"
        aria-modal="true"
        aria-busy={isResolving}
        className="w-full max-w-md rounded-[var(--radius-lg)] border border-subtle bg-surface-raised p-5 shadow-3"
        data-testid="file-conflict"
        role="dialog"
      >
        <h2 id="file-conflict-title" className="font-serif text-lg font-semibold text-primary">
          File changed on disk
        </h2>
        <p id="file-conflict-description" className="mt-2 text-sm text-secondary">
          This file was modified outside the editor. Your local changes have not been saved.
        </p>

        {error ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelButtonRef}
            type="button"
            className={`${buttonBase} text-secondary hover:bg-surface-raised hover:text-primary`}
            disabled={isResolving}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`${buttonBase} border-danger text-danger hover:bg-danger hover:text-accent-contrast disabled:opacity-60`}
            disabled={isResolving}
            onClick={onOverwrite}
          >
            Overwrite
          </button>
          <button
            type="button"
            className={`${buttonBase} bg-accent text-accent-contrast hover:bg-accent-hover disabled:opacity-60`}
            disabled={isResolving}
            onClick={onReload}
          >
            Reload from disk
          </button>
        </div>
      </div>
    </div>
  );
}
