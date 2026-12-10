import { X } from "lucide-react";
import { TOAST_CONFIG } from "../lib/toastConfig";

export type ToastType = "success" | "info" | "error" | "warning";

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
}

export const Toast = ({ message, type, onClose }: ToastProps) => {
  const { icon: Icon, bg, iconColor, textColor } = TOAST_CONFIG[type];
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 p-4 rounded-2xl shadow-modal border ${bg} ${textColor}`}
    >
      <Icon size={20} className={iconColor} aria-hidden="true" />
      <p className="text-sm font-medium">{message}</p>
      <button
        onClick={onClose}
        aria-label="Dismiss notification"
        className="min-h-11 min-w-11 -my-2 -mr-2 flex items-center justify-center bg-black/[0.04] active:scale-95 rounded-full ml-auto transition"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
};
