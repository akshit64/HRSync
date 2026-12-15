import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useHR } from '../context/HRContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useHR();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto z-50 flex flex-col gap-2 md:w-96 pointer-events-none">
      {toasts.map((toast) => {
        const styles =
          toast.tone === 'warning'
            ? 'bg-amber-950 text-amber-50 border-amber-700'
            : toast.tone === 'error'
            ? 'bg-rose-950 text-rose-50 border-rose-700'
            : toast.tone === 'info'
            ? 'bg-slate-900 text-slate-50 border-slate-700'
            : 'bg-emerald-950 text-emerald-50 border-emerald-700';

        const Icon =
          toast.tone === 'warning'
            ? AlertTriangle
            : toast.tone === 'info'
            ? Info
            : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium transition-all ${styles}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100 p-0.5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
