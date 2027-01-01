import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';

interface SecurityAccessModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, username: string) => void;
}

export function SecurityAccessModal({
  open,
  onClose,
  onAuthenticated,
}: SecurityAccessModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setUsername('');
      setPassword('');
      setShowPassword(false);
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('نام کاربری و رمز عبور را وارد کنید.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      const data = (await res.json()) as { token?: string; username?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'اطلاعات وارد شده نادرست است.');
        return;
      }
      onAuthenticated(data.token, data.username || username.trim());
    } catch {
      setError('خطا در بررسی اطلاعات. لطفاً دوباره تلاش کنید.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="احراز هویت امنیتی"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#111116]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="absolute top-4 left-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-6 flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F0F14] text-white dark:bg-red-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-bold text-zinc-950 dark:text-white">تایید دسترسی</h3>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                برای ادامه، نام کاربری و رمز عبور خود را وارد نمایید
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
              <div>
                <label htmlFor="sec-username" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  نام کاربری
                </label>
                <input
                  id="sec-username"
                  type="text"
                  dir="ltr"
                  autoComplete="off"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-left text-sm text-zinc-950 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor="sec-password" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  رمز عبور
                </label>
                <div className="relative">
                  <input
                    id="sec-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pr-3.5 pl-10 text-left text-sm text-zinc-950 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:focus:border-red-500"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F0F14] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-60 dark:bg-red-600 dark:hover:bg-red-500"
              >
                <Lock className="h-4 w-4" />
                <span>{loading ? 'در حال بررسی...' : 'ورود'}</span>
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
