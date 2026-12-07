import { useCallback, useMemo, useRef, useState } from "react";
import { ToastContext } from "./toastContext";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";


const ICONS = {
  success: <CheckCircle2 className="w-4 h-4 text-accent-text animate-check" />,
  error: <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />,
  info: <Info className="w-4 h-4 text-ink-muted" />,
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message, opts = {}) => {
      const id = ++idRef.current;
      setToasts((list) => [...list.slice(-3), { id, type, message, title: opts.title }]);
      setTimeout(() => dismiss(id), opts.duration || 3500);
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (m, o) => push("success", m, o),
      error: (m, o) => push("error", m, o),
      info: (m, o) => push("info", m, o),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="fixed z-[60] bottom-4 right-4 left-4 sm:left-auto sm:w-80 flex flex-col gap-2 pointer-events-none"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className="pointer-events-auto animate-toast flex items-start gap-3 p-3.5 rounded-lg border border-line bg-surface text-ink shadow-[0_8px_30px_rgba(0,0,0,0.12)]"
          >
            <span className="mt-0.5">{ICONS[t.type]}</span>
            <div className="flex-1 min-w-0">
              {t.title && <p className="text-sm font-semibold">{t.title}</p>}
              <p className={`text-sm ${t.title ? "text-ink-muted" : ""}`}>{t.message}</p>
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="w-6 h-6 -mr-1 rounded-md flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-muted"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
