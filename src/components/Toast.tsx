import { useEditorStore } from "../stores/useEditorStore";

const bgColorMap: Record<string, string> = {
  info: "bg-toast-bg",
  error: "bg-status-error",
  success: "bg-status-saved",
};

export function Toast() {
  const message = useEditorStore((s) => s.toastMessage);
  const type = useEditorStore((s) => s.toastType);
  const dismissToast = useEditorStore((s) => s.dismissToast);

  if (!message) return null;

  return (
    <div
      className={`fixed bottom-4 right-4 flex items-center gap-3 px-4 py-2 rounded shadow-lg text-white text-sm z-50 ${bgColorMap[type] || bgColorMap.info}`}
      data-testid="toast"
      role="alert"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        ×
      </button>
    </div>
  );
}
