import { useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { ToastContext } from "../context/ToastContext";

const TOAST_STYLES = {
  success: {
    container: "bg-[#EEF5F0] border-[#BBDAC6] text-[#12372A] shadow-lg",
    iconWrap: "bg-[#12372A] text-[#FAF8F4]",
    titleColor: "text-[#12372A]",
    textColor: "text-[#294D3C]",
    Icon: CheckCircle2,
  },
  error: {
    container: "bg-[#FDF2F0] border-[#EBC6BE] text-[#9E3320] shadow-lg",
    iconWrap: "bg-[#C44536] text-white",
    titleColor: "text-[#7A2315]",
    textColor: "text-[#9E3320]",
    Icon: AlertCircle,
  },
  info: {
    container: "bg-[#FCFBF8] border-[#DDD6C8] text-[#171A18] shadow-lg",
    iconWrap: "bg-[#C46345] text-white",
    titleColor: "text-[#171A18]",
    textColor: "text-[#5A625C]",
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
              className={`pointer-events-auto p-4 rounded-2xl border backdrop-blur-md transition-all duration-300 flex items-start gap-3 animate-fade-up ${style.container}`}
            >
              <div className={`p-2 rounded-xl flex-shrink-0 shadow-xs ${style.iconWrap}`}>
                <IconComponent size={17} />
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
                className="p-1 rounded-lg hover:bg-black/5 text-[#5A625C] hover:text-[#171A18] transition cursor-pointer flex-shrink-0"
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
