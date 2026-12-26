import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAdminAuth } from '../auth/AuthContext';
import { useAdminToast } from './useAdminToast';

export const AdminLoginPage: React.FC = () => {
  const { login } = useAdminAuth();
  const toast = useAdminToast();
  const [email, setEmail] = useState('admin@pursetime.example.com');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Enter your email address and password.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await login(email.trim(), password);
      toast.success('Signed in to Purse TIME Admin.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid email or password.';
      setErrorMsg(msg);
      toast.error(msg, 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] px-4 py-12 font-sans text-[#1A1918] dark:bg-[#1A1918] dark:text-[#F2EDE4]">
      <div className="w-full max-w-md border border-hairline bg-surface shadow-xl">
        <div className="border-b border-hairline bg-[#122A55] px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo/purse-time-logo-white-512.png"
              alt="Purse TIME"
              className="h-10 w-10 object-contain"
            />
            <div>
              <p className="text-base font-semibold tracking-tight">Purse TIME</p>
              <p className="text-xs text-[#DFB572]">Showroom Admin Sign In</p>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 p-6">
          <div className="grid gap-1.5">
            <label htmlFor="admin-login-email" className="text-xs font-medium text-heading">
              Email Address
            </label>
            <input
              id="admin-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@pursetime.example.com"
              className="h-10 w-full border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="admin-login-password" className="text-xs font-medium text-heading">
              Password
            </label>
            <input
              id="admin-login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="border border-error/40 bg-error/10 px-3 py-2 text-xs text-error">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-[#122A55] px-4 text-sm font-medium text-white transition-colors hover:bg-[#B53555] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>

          <p className="border-t border-hairline pt-3 text-[11px] leading-relaxed text-ink-3">
            Authenticated via JWT against your Purse TIME Django API.
          </p>
        </form>
      </div>
    </div>
  );
};
