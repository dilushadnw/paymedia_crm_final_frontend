import React, { useEffect } from "react";

interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type = "info", onClose }) => {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  const classes = type === "success"
    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
    : type === "error"
      ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
      : "border-white/10 bg-[#1a1d27] text-gray-300";

  return (
    <div className={`fixed right-4 top-4 z-50 max-w-md rounded-xl border px-4 py-3 text-sm shadow-lg ${classes}`}>
      {message}
    </div>
  );
};

export default Toast;
