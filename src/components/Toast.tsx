import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  variant?: 'success' | 'error';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-36 right-4 z-50 flex flex-col gap-2 sm:bottom-6 sm:right-6">
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ring-1 transition-all ${
              isError
                ? 'bg-red-50 text-red-900 ring-red-200 dark:bg-red-950/90 dark:text-red-100 dark:ring-red-900'
                : 'bg-zinc-900 text-zinc-50 ring-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:ring-zinc-200'
            }`}
          >
            {isError ? (
              <AlertCircle size={16} className="shrink-0 text-red-600 dark:text-red-400" />
            ) : (
              <CheckCircle2 size={16} className="shrink-0 text-emerald-400 dark:text-emerald-600" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
