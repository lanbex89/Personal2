import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Clock, Copy, Search, XCircle } from 'lucide-react';
import { formatNumberFa, formatToman } from '../lib/pricing.ts';

interface TrackedOrder {
  code: string;
  planName: string;
  billingCycleLabel: string;
  extraDevices: number;
  totalAmount: number;
  discountAmount: number;
  status: 'pending' | 'approved' | 'rejected';
  subscriptionLink: string;
  adminNote: string;
  createdAt: string;
}

interface OrderTrackingSectionProps {
  currencyLabel: string;
  sectionTitle: string;
  sectionSubtitle: string;
  initialCode?: string;
}

const NODE_SCULPTURE = '/src/assets/images/lanbex_orbital_nodes_1798727652441.jpg';

export function OrderTrackingSection({
  currencyLabel,
  sectionTitle,
  sectionSubtitle,
  initialCode = '',
}: OrderTrackingSectionProps) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  async function handleTrack(e: FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError('لطفاً کد پیگیری سفارش را وارد کنید.');
      setResult(null);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/orders/track?code=${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as { order?: TrackedOrder; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'سفارشی با این کد یافت نشد.');
        setResult(null);
      } else {
        setResult(data.order);
      }
    } catch {
      setError('خطا در برقراری ارتباط با سرور. دوباره تلاش کنید.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyLink(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="track"
      className="scroll-mt-24 border-t border-zinc-200/80 bg-white py-20 transition-colors duration-300 lg:py-24 dark:border-zinc-800/80 dark:bg-[#0D0D12]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex min-w-0 flex-col justify-center lg:col-span-7"
          >
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
              {sectionTitle || 'پیگیری سفارش و دریافت لینک اشتراک'}
            </h2>
            {sectionSubtitle && (
              <p className="mt-2.5 max-w-xl text-sm leading-7 text-zinc-600 dark:text-zinc-400">
                {sectionSubtitle}
              </p>
            )}

            <form onSubmit={handleTrack} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor="track-code-input" className="sr-only">
                  کد پیگیری سفارش
                </label>
                <input
                  id="track-code-input"
                  type="text"
                  dir="ltr"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="NV-1042"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-left font-mono text-sm uppercase tracking-wider text-zinc-950 transition-colors placeholder:text-zinc-400 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-red-500"
                />
              </div>
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="btn-sheen inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0F0F14] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-60 dark:bg-red-600 dark:hover:bg-red-500"
              >
                <Search className="h-4 w-4" />
                <span>{loading ? 'در حال جستجو...' : 'بررسی وضعیت'}</span>
              </motion.button>
            </form>

            <AnimatePresence mode="wait">
              {error && (
                <motion.p
                  key="track-error"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 text-sm font-medium text-rose-600 dark:text-rose-400"
                >
                  {error}
                </motion.p>
              )}

              {result && (
                <motion.div
                  key={result.code}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-6 rounded-2xl border border-zinc-200 bg-[#F8F8FA] p-6 dark:border-zinc-800 dark:bg-[#13131A]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
                    <div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">کد سفارش</span>
                      <div className="font-mono text-base font-semibold tabular-nums text-zinc-950 dark:text-white">
                        {result.code}
                      </div>
                    </div>
                    <div
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                        result.status === 'approved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : result.status === 'rejected'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {result.status === 'approved' && <CheckCircle2 className="h-4 w-4" />}
                      {result.status === 'pending' && <Clock className="h-4 w-4" />}
                      {result.status === 'rejected' && <XCircle className="h-4 w-4" />}
                      <span>
                        {result.status === 'approved'
                          ? 'تایید شده و فعال'
                          : result.status === 'rejected'
                            ? 'تایید نشده'
                            : 'در انتظار تایید پرداخت'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">پلن انتخابی</span>
                      <div className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-100">
                        {result.planName} · {result.billingCycleLabel}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">کاربر اضافی</span>
                      <div className="mt-0.5 tabular-nums font-semibold text-zinc-950 dark:text-zinc-100">
                        {result.extraDevices > 0 ? `${formatNumberFa(result.extraDevices)} دستگاه` : 'ندارد'}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">مبلغ فاکتور</span>
                      <div className="mt-0.5 tabular-nums font-semibold text-zinc-950 dark:text-zinc-100">
                        {formatToman(result.totalAmount, currencyLabel)}
                      </div>
                    </div>
                  </div>

                  {result.adminNote && (
                    <p className="mt-4 border-t border-zinc-200 pt-3 text-xs leading-6 text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
                      یادداشت پشتیبانی: {result.adminNote}
                    </p>
                  )}

                  {result.status === 'approved' && result.subscriptionLink && (
                    <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                      <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        لینک اشتراک هوشمند شما
                      </label>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          dir="ltr"
                          readOnly
                          value={result.subscriptionLink}
                          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyLink(result.subscriptionLink)}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 dark:hover:bg-red-500"
                        >
                          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Floating levitation orbital globe visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="image-glint animate-float-slow group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-[#0A0A0D] shadow-xl shadow-red-950/15 lg:col-span-5 dark:border-zinc-800 dark:shadow-red-950/35"
          >
            {!imgError ? (
              <img
                src={NODE_SCULPTURE}
                alt="ساختار حلقه‌های مداری رمزنگاری‌شده Lanbex VPN"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full min-h-[260px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              />
            ) : (
              <div className="flex h-full min-h-[260px] items-center justify-center text-zinc-400">
                <CheckCircle2 className="h-10 w-10" />
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
