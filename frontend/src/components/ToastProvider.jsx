import { useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { ToastContext } from "../context/ToastContext";

const TOAST_STYLES = {
  success: {
    container: "bg-emerald-50 border-emerald-200 text-emerald-950 shadow-emerald-500/10",
    iconWrap: "bg-emerald-600 text-white",
    titleColor: "text-emerald-950",
    textColor: "text-emerald-800",
    Icon: CheckCircle2,
  },
  error: {
    container: "bg-red-50 border-red-200 text-red-950 shadow-red-500/10",
    iconWrap: "bg-red-600 text-white",
    titleColor: "text-red-950",
    textColor: "text-red-800",
    Icon: AlertCircle,
  },
  info: {
    container: "bg-blue-50 border-blue-200 text-blue-950 shadow-blue-500/10",
    iconWrap: "bg-blue-600 text-white",
    titleColor: "text-blue-950",
    textColor: "text-blue-800",
    Icon: Info,
  },
};

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "success", title = "") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const defaultTitle =
        type === "success" ? "Success" : type === "error" ? "Error" : "Notice";

      setToasts((prev) => [
        ...prev,
        { id, message, type, title: title || defaultTitle },
      ]);

      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {/* On-Screen Floating Notification Container */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[100] flex flex-col gap-3 pointer-events-none"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const IconComponent = style.Icon;

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto p-4 rounded-2xl border shadow-xl backdrop-blur-md transition-all duration-300 flex items-start gap-3 ${style.container}`}
            >
              <div
                className={`p-2 rounded-xl flex-shrink-0 shadow-sm ${style.iconWrap}`}
              >
                <IconComponent size={18} />
              </div>

              <div className="flex-1 min-w-0">
                <h4 className={`text-sm font-bold leading-tight ${style.titleColor}`}>
                  {toast.title}
                </h4>
                <p className={`text-xs mt-1 leading-relaxed ${style.textColor}`}>
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="p-1 rounded-lg hover:bg-black/5 text-gray-500 hover:text-gray-800 transition cursor-pointer flex-shrink-0"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
