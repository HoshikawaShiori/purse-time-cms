import { createContext, useContext } from 'react';

export type AdminToastTone = 'success' | 'error' | 'warning' | 'info';

export interface AdminToastItem {
  id: string;
  tone: AdminToastTone;
  title?: string;
  message: string;
}

export interface AdminToastContextValue {
  notify: (options: {
    tone?: AdminToastTone;
    title?: string;
    message: string;
    durationMs?: number;
  }) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
}

export const AdminToastContext = createContext<AdminToastContextValue | null>(null);

export function useAdminToast(): AdminToastContextValue {
  const ctx = useContext(AdminToastContext);
  if (!ctx) {
    throw new Error('useAdminToast must be used inside <AdminToastProvider>.');
  }
  return ctx;
}
