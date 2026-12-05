import { useEffect, useRef } from "react";

interface CloseConfirmProps {
  open: boolean;
  isSaving: boolean;
  error: string | null;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

const buttonBase =
  "rounded-md border border-subtle px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function CloseConfirm({
  open,
  isSaving,
  error,
  onSave,
  onDiscard,
  onCancel,
}: CloseConfirmProps) {
  const saveButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && !isSaving) {
      saveButtonRef.current?.focus();
    }
  }, [open, isSaving]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) {
        event.preventDefault();
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSaving, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay">
      <div
        aria-describedby="close-confirm-description"
        aria-labelledby="close-confirm-title"
        aria-modal="true"
        aria-busy={isSaving}
        className="w-full max-w-md rounded-[var(--radius-lg)] border border-subtle bg-surface-raised p-5 shadow-3"
        data-testid="close-confirm"
        role="dialog"
      >
        <h2 id="close-confirm-title" className="font-serif text-lg font-semibold text-primary">
          Unsaved changes
        </h2>
        <p id="close-confirm-description" className="mt-2 text-sm text-secondary">
          Save your changes before closing the window?
        </p>

        {error ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className={`${buttonBase} text-secondary hover:bg-surface-raised hover:text-primary`}
            disabled={isSaving}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`${buttonBase} text-secondary hover:bg-surface-raised hover:text-primary`}
            disabled={isSaving}
            onClick={onDiscard}
          >
            Discard
          </button>
          <button
            ref={saveButtonRef}
            type="button"
            className={`${buttonBase} bg-accent text-accent-contrast hover:bg-accent-hover disabled:opacity-60`}
            disabled={isSaving}
            onClick={onSave}
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
