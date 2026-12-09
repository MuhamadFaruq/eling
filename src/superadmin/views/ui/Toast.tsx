import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, CircleCheck, Info, X } from 'lucide-react';
import { cn } from '../../../lib/cn';

type ToastTone = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

const ToastContext = createContext<((message: string, tone?: ToastTone) => void) | null>(null);

/**
 * Lightweight feedback for actions that would hit the backend (create, export, reset…).
 * Keeps buttons honest in this front-end-only template instead of silently doing nothing.
 */
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 3500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 right-4 z-[95] flex flex-col gap-2 w-[min(340px,calc(100vw-2rem))]">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              'flex items-start gap-2.5 bg-white border rounded-xl shadow-lg px-3.5 py-3',
              t.tone === 'error' ? 'border-rose-200 bg-rose-50/95' : 'border-slate-200'
            )}
          >
            {t.tone === 'success' ? (
              <CircleCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-px" aria-hidden />
            ) : t.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-px" aria-hidden />
            ) : (
              <Info className="w-4 h-4 text-blue-500 shrink-0 mt-px" aria-hidden />
            )}
            <p
              className={cn(
                'flex-1 text-xs leading-snug',
                t.tone === 'error' ? 'text-rose-800 font-semibold' : 'text-slate-700'
              )}
            >
              {t.message}
            </p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast must be used inside <ToastProvider>');
  return notify;
}
