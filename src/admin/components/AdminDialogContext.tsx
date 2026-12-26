import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

export interface PromptDialogOptions {
  title: string;
  message?: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  allowEmptySubmit?: boolean;
  secondaryActionLabel?: string;
}

export interface AlertDialogOptions {
  title: string;
  message: string;
  buttonLabel?: string;
}

interface AdminDialogContextValue {
  confirm: (options: ConfirmDialogOptions) => Promise<boolean>;
  prompt: (options: PromptDialogOptions) => Promise<string | null>;
  alert: (options: AlertDialogOptions) => Promise<void>;
}

type ActiveDialog =
  | { kind: 'confirm'; options: ConfirmDialogOptions; resolve: (val: boolean) => void }
  | { kind: 'prompt'; options: PromptDialogOptions; resolve: (val: string | null) => void }
  | { kind: 'alert'; options: AlertDialogOptions; resolve: () => void };

const AdminDialogContext = createContext<AdminDialogContextValue | null>(null);

/**
 * Branded, accessible Admin Modal Dialog provider.
 * Replaces all native browser `window.alert`, `window.confirm`, and `window.prompt` popups
 * with sharp-edged Purse TIME Admin modals supporting Esc, Enter, and backdrop dismiss.
 */
export const AdminDialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [active, setActive] = useState<ActiveDialog | null>(null);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  const confirm = useCallback(
    (options: ConfirmDialogOptions) =>
      new Promise<boolean>((resolve) => {
        setActive({ kind: 'confirm', options, resolve });
      }),
    []
  );

  const prompt = useCallback(
    (options: PromptDialogOptions) =>
      new Promise<string | null>((resolve) => {
        setInputValue(options.defaultValue ?? '');
        setActive({ kind: 'prompt', options, resolve });
      }),
    []
  );

  const alert = useCallback(
    (options: AlertDialogOptions) =>
      new Promise<void>((resolve) => {
        setActive({ kind: 'alert', options, resolve });
      }),
    []
  );

  const dismiss = useCallback(() => {
    setActive((prev) => {
      if (!prev) return null;
      if (prev.kind === 'confirm') prev.resolve(false);
      else if (prev.kind === 'prompt') prev.resolve(null);
      else prev.resolve();
      return null;
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = requestAnimationFrame(() => {
      if (active.kind === 'prompt') {
        inputRef.current?.focus();
        inputRef.current?.select();
      } else {
        confirmBtnRef.current?.focus();
      }
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [active, dismiss]);

  const handleConfirm = () => {
    if (!active) return;
    const current = active;
    setActive(null);
    if (current.kind === 'confirm') current.resolve(true);
    else if (current.kind === 'alert') current.resolve();
  };

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || active.kind !== 'prompt') return;
    if (!active.options.allowEmptySubmit && !inputValue.trim()) return;
    const current = active;
    const val = inputValue;
    setActive(null);
    current.resolve(val);
  };

  const handlePromptSecondary = () => {
    if (!active || active.kind !== 'prompt') return;
    const current = active;
    setActive(null);
    current.resolve('');
  };

  return (
    <AdminDialogContext.Provider value={{ confirm, prompt, alert }}>
      {children}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) dismiss();
          }}
        >
          <div className="w-full max-w-md border border-gold/50 bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline bg-[#122A55] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                {active.kind === 'confirm' && active.options.tone === 'danger' && (
                  <AlertTriangle className="h-4 w-4 text-[#F09FB3]" aria-hidden="true" />
                )}
                <h2 id="admin-modal-title" className="font-sans text-sm font-semibold">
                  {active.options.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Close modal"
                className="inline-grid h-7 w-7 cursor-pointer place-items-center text-white/80 hover:bg-rose hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {active.kind === 'prompt' ? (
              <form onSubmit={handlePromptSubmit} className="grid gap-4 p-5">
                {active.options.message && (
                  <p className="font-sans text-xs leading-relaxed text-ink-2">
                    {active.options.message}
                  </p>
                )}
                <div className="grid gap-1.5">
                  <label
                    htmlFor="admin-modal-input"
                    className="font-sans text-xs font-medium text-heading"
                  >
                    {active.options.label}
                  </label>
                  <input
                    ref={inputRef}
                    id="admin-modal-input"
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={active.options.placeholder}
                    className="h-10 w-full border border-control bg-bg px-3 font-sans text-sm text-ink focus:border-rose focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline pt-4">
                  {active.options.secondaryActionLabel && (
                    <button
                      type="button"
                      onClick={handlePromptSecondary}
                      className="mr-auto inline-flex h-9 cursor-pointer items-center border border-error/40 px-3 text-xs font-medium text-error hover:bg-error hover:text-white"
                    >
                      {active.options.secondaryActionLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={dismiss}
                    className="inline-flex h-9 cursor-pointer items-center border border-control bg-surface px-4 text-xs font-medium text-heading hover:border-gold"
                  >
                    {active.options.cancelLabel ?? 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={!active.options.allowEmptySubmit && !inputValue.trim()}
                    className="inline-flex h-9 cursor-pointer items-center bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555] disabled:opacity-45"
                  >
                    {active.options.confirmLabel ?? 'Continue'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid gap-5 p-5">
                <p className="font-sans text-sm leading-relaxed text-ink-2">
                  {active.options.message}
                </p>
                <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
                  {active.kind === 'confirm' && (
                    <button
                      type="button"
                      onClick={dismiss}
                      className="inline-flex h-9 cursor-pointer items-center border border-control bg-surface px-4 text-xs font-medium text-heading hover:border-gold"
                    >
                      {active.options.cancelLabel ?? 'Cancel'}
                    </button>
                  )}
                  <button
                    ref={confirmBtnRef}
                    type="button"
                    onClick={handleConfirm}
                    className={`inline-flex h-9 cursor-pointer items-center px-4 text-xs font-medium text-white ${
                      active.kind === 'confirm' && active.options.tone === 'danger'
                        ? 'bg-error hover:bg-[#8E1B2B]'
                        : 'bg-[#122A55] hover:bg-[#B53555]'
                    }`}
                  >
                    {active.kind === 'confirm'
                      ? (active.options.confirmLabel ?? 'Confirm')
                      : (active.options.buttonLabel ?? 'OK')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminDialogContext.Provider>
  );
};

export function useAdminDialog(): AdminDialogContextValue {
  const ctx = useContext(AdminDialogContext);
  if (!ctx) {
    throw new Error('useAdminDialog must be used inside <AdminDialogProvider>.');
  }
  return ctx;
}
