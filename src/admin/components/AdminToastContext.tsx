import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import {
  AdminToastContext,
  type AdminToastItem,
  type AdminToastTone,
} from './useAdminToast';

const TONE_STYLES: Record<
  AdminToastTone,
  { border: string; bar: string; iconColor: string; label: string }
> = {
  success: {
    border: 'border-[#16A34A]/45',
    bar: 'bg-[#16A34A]',
    iconColor: 'text-[#15803D] dark:text-[#4ADE80]',
    label: 'Saved',
  },
  error: {
    border: 'border-error/60',
    bar: 'bg-error',
    iconColor: 'text-error',
    label: 'Error',
  },
  warning: {
    border: 'border-[#D97706]/55',
    bar: 'bg-[#D97706]',
    iconColor: 'text-[#B45309] dark:text-[#FBBF24]',
    label: 'Notice',
  },
  info: {
    border: 'border-gold/50',
    bar: 'bg-[#122A55]',
    iconColor: 'text-gold-ink',
    label: 'Info',
  },
};

function renderToneIcon(tone: AdminToastTone, className: string): React.ReactNode {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'error':
      return <AlertCircle className={className} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={className} aria-hidden="true" />;
    default:
      return <Info className={className} aria-hidden="true" />;
  }
}

/**
 * Persistent floating Admin toast notification stack (bottom-right, always visible while scrolled).
 * Uses distinct semantic accents & ARIA live regions (`role="alert"` for errors, `role="status"` otherwise).
 */
export const AdminToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t !== undefined) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (options: {
      tone?: AdminToastTone;
      title?: string;
      message: string;
      durationMs?: number;
    }) => {
      const tone: AdminToastTone = options.tone ?? 'info';
      const id = `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const item: AdminToastItem = {
        id,
        tone,
        title: options.title,
        message: options.message,
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      const ms = options.durationMs ?? (tone === 'error' || tone === 'warning' ? 6500 : 3800);
      if (ms > 0 && typeof window !== 'undefined') {
        const timerId = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((x) => x.id !== id));
        }, ms);
        timersRef.current.set(id, timerId);
      }
    },
    []
  );

  const success = useCallback(
    (message: string, title?: string) => notify({ tone: 'success', message, title }),
    [notify]
  );
  const error = useCallback(
    (message: string, title?: string) => notify({ tone: 'error', message, title }),
    [notify]
  );
  const warning = useCallback(
    (message: string, title?: string) => notify({ tone: 'warning', message, title }),
    [notify]
  );
  const info = useCallback(
    (message: string, title?: string) => notify({ tone: 'info', message, title }),
    [notify]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  return (
    <AdminToastContext.Provider value={{ notify, success, error, warning, info, dismiss }}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-label="Notifications"
          className="pointer-events-none fixed right-4 bottom-4 z-[130] flex w-[min(390px,calc(100vw-2rem))] flex-col gap-2"
        >
          {toasts.map((t) => {
            const style = TONE_STYLES[t.tone];
            const isAlert = t.tone === 'error' || t.tone === 'warning';
            return (
              <div
                key={t.id}
                role={isAlert ? 'alert' : 'status'}
                aria-live={isAlert ? 'assertive' : 'polite'}
                className={`pointer-events-auto relative flex items-start gap-2.5 overflow-hidden border bg-surface py-3 pr-2.5 pl-4 text-left font-sans shadow-xl ${style.border}`}
              >
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} />
                <span className="mt-0.5 shrink-0">
                  {renderToneIcon(t.tone, `h-4 w-4 ${style.iconColor}`)}
                </span>
                <div className="min-w-0 flex-1">
                  {t.title && (
                    <p className="text-xs font-semibold text-heading">{t.title}</p>
                  )}
                  <p className="text-xs leading-relaxed break-words text-ink">{t.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="inline-grid h-6 w-6 shrink-0 cursor-pointer place-items-center text-ink-3 hover:text-heading"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AdminToastContext.Provider>
  );
};
