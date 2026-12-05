import { useEditorStore } from "../stores/useEditorStore";
import { Icon } from "./Icon";

const tone = {
  info: "text-accent",
  success: "text-success",
  error: "text-danger",
} as const;

export function Toast() {
  const message = useEditorStore((s) => s.toastMessage);
  const type = useEditorStore((s) => s.toastType);
  const dismissToast = useEditorStore((s) => s.dismissToast);

  if (!message) return null;

  return (
    <div
      className="fixed bottom-10 right-4 z-50 flex max-w-[360px] items-center gap-2 rounded-md border border-strong bg-surface-raised px-3 py-2.5 text-xs text-primary shadow-2"
      data-testid="toast"
      role="alert"
    >
      <Icon className={`h-4 w-4 shrink-0 ${tone[type] ?? tone.info}`} name="check" />
      <span className="min-w-0 flex-1">{message}</span>
      <button
        aria-label="Dismiss notification"
        className="grid h-5 w-5 shrink-0 place-items-center rounded text-tertiary transition-colors hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        onClick={dismissToast}
        type="button"
      >
        <Icon className="h-3 w-3" name="x" />
      </button>
    </div>
  );
}
