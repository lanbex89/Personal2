import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Copy, MessageCircle, Minus, Plus, Send, X } from 'lucide-react';
import {
  BILLING_CYCLE_LABELS,
  buildTelegramOrderMessage,
  buildTelegramUrl,
  extractTelegramHandle,
  formatNumberFa,
  formatToman,
} from '../lib/pricing.ts';
import type {
  BillingCycle,
  PaymentMethod,
  QuoteResult,
  SiteSettings,
  VpnPlan,
} from '../types.ts';

interface CheckoutModalProps {
  open: boolean;
  plan: VpnPlan | null;
  initialCycle: BillingCycle;
  paymentMethods: PaymentMethod[];
  settings: SiteSettings;
  onClose: () => void;
  onOrderCreated: (code: string) => void;
}

const CYCLES: BillingCycle[] = ['monthly', 'quarterly', 'semiannual', 'annual'];

export function CheckoutModal({
  open,
  plan,
  initialCycle,
  paymentMethods,
  settings,
  onClose,
  onOrderCreated,
}: CheckoutModalProps) {
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [extraDevices, setExtraDevices] = useState(0);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const [activeMode, setActiveMode] = useState<'telegram' | 'form'>(
    settings.purchaseMode === 'form' ? 'form' : 'telegram',
  );
  const [paymentMethodId, setPaymentMethodId] = useState(paymentMethods[0]?.id || '');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [receiptRef, setReceiptRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedOrderCode, setCopiedOrderCode] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    code: string;
    planName: string;
    billingCycleLabel: string;
    totalAmount: number;
  } | null>(null);

  const purchaseTarget = settings.purchaseTelegramId || settings.supportTelegramId || '';
  const purchaseHandle = extractTelegramHandle(purchaseTarget);
  const supportHandle = extractTelegramHandle(
    settings.supportTelegramId || settings.supportTelegram || '',
  );
  const supportUrl = buildTelegramUrl(
    settings.supportTelegramId || settings.supportTelegram || '',
  );
  const hasTelegramPurchase = Boolean(buildTelegramUrl(purchaseTarget));

  const effectiveMode: 'telegram' | 'form' =
    settings.purchaseMode === 'form'
      ? 'form'
      : settings.purchaseMode === 'telegram'
        ? hasTelegramPurchase
          ? 'telegram'
          : 'form'
        : activeMode === 'telegram' && hasTelegramPurchase
          ? 'telegram'
          : 'form';

  useEffect(() => {
    if (open && plan) {
      setCycle(initialCycle);
      setExtraDevices(0);
      setCouponInput('');
      setAppliedCoupon('');
      setPaymentMethodId(paymentMethods[0]?.id || '');
      setSubmitError('');
      setConfirmedOrder(null);
      setReceiptRef('');
      setCopiedMessage(false);
      setActiveMode(settings.purchaseMode === 'form' ? 'form' : 'telegram');
    }
  }, [open, plan, initialCycle, paymentMethods, settings.purchaseMode]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !plan) return;
    let active = true;
    const fetchQuote = async () => {
      setQuoteLoading(true);
      try {
        const res = await fetch('/api/orders/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            planId: plan.id,
            billingCycle: cycle,
            extraDevices,
            couponCode: appliedCoupon,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as QuoteResult;
        if (active) setQuote(data);
      } finally {
        if (active) setQuoteLoading(false);
      }
    };
    void fetchQuote();
    return () => {
      active = false;
    };
  }, [open, plan, cycle, extraDevices, appliedCoupon]);

  const selectedPayment =
    paymentMethods.find((m) => m.id === paymentMethodId) || paymentMethods[0];

  const telegramMessage = plan
    ? buildTelegramOrderMessage({
        brandName: settings.brandName,
        prefix: settings.telegramOrderPrefix,
        planName: plan.name,
        cycle,
        trafficGb: plan.trafficGb,
        baseDevices: plan.maxDevices,
        extraDevices,
        couponCode: quote?.couponApplied || null,
        totalAmount: quote?.totalAmount ?? plan.pricing[cycle],
        currencyLabel: settings.currencyLabel,
        customerName: customerName.trim(),
      })
    : '';

  const telegramOrderUrl = purchaseTarget
    ? buildTelegramUrl(purchaseTarget, telegramMessage)
    : '';

  function handleApplyCoupon() {
    setAppliedCoupon(couponInput.trim().toUpperCase());
  }

  async function handleCopy(text: string, type: 'account' | 'code' | 'message') {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'account') {
        setCopiedAccount(true);
        setTimeout(() => setCopiedAccount(false), 1800);
      } else if (type === 'code') {
        setCopiedOrderCode(true);
        setTimeout(() => setCopiedOrderCode(false), 1800);
      } else {
        setCopiedMessage(true);
        setTimeout(() => setCopiedMessage(false), 1800);
      }
    } catch {
      // ignore clipboard errors silently
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!plan) return;
    setSubmitError('');

    if (customerName.trim().length < 2) {
      setSubmitError('لطفاً نام خود را وارد کنید.');
      return;
    }
    if (customerContact.trim().length < 4) {
      setSubmitError('لطفاً آیدی تلگرام، ایمیل یا شماره تماس خود را وارد کنید.');
      return;
    }
    if (!selectedPayment) {
      setSubmitError('هیچ روش پرداخت فعالی تنظیم نشده است.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          billingCycle: cycle,
          extraDevices,
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          paymentMethodId: selectedPayment.id,
          receiptRef: receiptRef.trim(),
          couponCode: quote?.couponApplied || '',
        }),
      });
      const data = (await res.json()) as {
        order?: {
          code: string;
          planName: string;
          billingCycleLabel: string;
          totalAmount: number;
        };
        error?: string;
      };
      if (!res.ok || !data.order) {
        setSubmitError(data.error || 'ثبت سفارش انجام نشد. لطفاً دوباره تلاش کنید.');
        return;
      }
      setConfirmedOrder(data.order);
      onOrderCreated(data.order.code);
    } catch {
      setSubmitError('خطا در اتصال به سرور. لطفاً دوباره تلاش کنید.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && plan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`خرید اشتراک ${plan.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-transparent bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0E1525]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {confirmedOrder ? 'سفارش شما ثبت شد' : `خرید اشتراک ${plan.name}`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {confirmedOrder
                    ? 'کد پیگیری را برای دریافت لینک اتصال نزد خود نگه دارید'
                    : plan.trafficGb === 0
                      ? `ترافیک نامحدود · ${formatNumberFa(plan.maxDevices)} کاربر پایه`
                      : `${formatNumberFa(plan.trafficGb)} گیگابایت · ${formatNumberFa(plan.maxDevices)} کاربر پایه`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن پنجره خرید"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5">
              {confirmedOrder ? (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h4 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                    ثبت سفارش با موفقیت انجام شد
                  </h4>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-600 dark:text-slate-400">
                    پس از بررسی واریز توسط پشتیبانی، لینک اشتراک شما در بخش پیگیری سفارش فعال خواهد شد.
                  </p>

                  <div className="mx-auto mt-6 max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#111827]">
                    <div className="text-xs text-slate-500 dark:text-slate-400">کد پیگیری سفارش</div>
                    <div className="mt-2 flex items-center justify-center gap-3">
                      <span className="font-mono text-2xl font-bold tracking-wider text-slate-900 dark:text-white">
                        {confirmedOrder.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(confirmedOrder.code, 'code')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
                      >
                        {copiedOrderCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedOrderCode ? 'کپی شد' : 'کپی'}</span>
                      </button>
                    </div>
                    <div className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      {confirmedOrder.planName} · {confirmedOrder.billingCycleLabel} ·{' '}
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatToman(confirmedOrder.totalAmount, settings.currencyLabel)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {supportUrl && (
                      <a
                        href={buildTelegramUrl(
                          supportUrl,
                          `سلام، سفارش من با کد ${confirmedOrder.code} ثبت شد.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        <Send className="h-4 w-4" />
                        <span>ارسال کد در تلگرام</span>
                      </a>
                    )}
                    <a
                      href="#track"
                      onClick={onClose}
                      className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      مشاهده وضعیت سفارش
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Optional mode switcher when admin enables both */}
                  {settings.purchaseMode === 'both' && hasTelegramPurchase && (
                    <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => setActiveMode('telegram')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                          effectiveMode === 'telegram'
                            ? 'bg-white text-[#1D4ED8] shadow-sm dark:bg-blue-600 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>خرید از تلگرام</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveMode('form')}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                          effectiveMode === 'form'
                            ? 'bg-white text-[#1D4ED8] shadow-sm dark:bg-blue-600 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        ثبت سفارش در سایت
                      </button>
                    </div>
                  )}

                  {/* Cycle selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      دوره اشتراک
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {CYCLES.map((item) => {
                        const active = cycle === item;
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setCycle(item)}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#1D4ED8] dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                            }`}
                          >
                            {BILLING_CYCLE_LABELS[item]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Extra devices & promo code row */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">کاربر اضافی</div>
                        <div className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          هر دستگاه ماهی {formatToman(settings.extraDevicePriceMonthly, settings.currencyLabel)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="کاهش کاربر اضافی"
                          onClick={() => setExtraDevices((v) => Math.max(0, v - 1))}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatNumberFa(extraDevices)}
                        </span>
                        <button
                          type="button"
                          aria-label="افزایش کاربر اضافی"
                          onClick={() => setExtraDevices((v) => Math.min(10, v + 1))}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="checkout-coupon" className="sr-only">
                        کد تخفیف
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="checkout-coupon"
                          type="text"
                          dir="ltr"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="کد تخفیف (مثلاً WELCOME15)"
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left font-mono text-xs uppercase text-slate-900 focus:border-[#1D4ED8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          اعمال کد
                        </button>
                      </div>
                      {quote?.couponError && (
                        <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{quote.couponError}</p>
                      )}
                      {quote?.couponApplied && (
                        <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          کد {quote.couponApplied} اعمال شد ({formatToman(quote.discountAmount, settings.currencyLabel)} تخفیف)
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Invoice summary */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-[#111827]">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>مبلغ پایه اشتراک</span>
                      <span className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {formatToman(quote?.subtotal ?? plan.pricing[cycle], settings.currencyLabel)}
                      </span>
                    </div>
                    {(quote?.discountAmount ?? 0) > 0 && (
                      <div className="mt-1.5 flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                        <span>تخفیف</span>
                        <span className="tabular-nums font-medium">
                          − {formatToman(quote?.discountAmount ?? 0, settings.currencyLabel)}
                        </span>
                      </div>
                    )}
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                      <span>مبلغ قابل پرداخت</span>
                      <span className="tabular-nums text-[#1D4ED8] dark:text-sky-400">
                        {quoteLoading
                          ? '...'
                          : formatToman(quote?.totalAmount ?? plan.pricing[cycle], settings.currencyLabel)}
                      </span>
                    </div>
                  </div>

                  {effectiveMode === 'telegram' ? (
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="tg-customer-name" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          نام شما (اختیاری — داخل متن پیام قرار می‌گیرد)
                        </label>
                        <input
                          id="tg-customer-name"
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="مثلاً علی رضایی"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#111827]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            پیش‌نمایش پیام آماده سفارش برای تلگرام
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(telegramMessage, 'message')}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
                          >
                            {copiedMessage ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copiedMessage ? 'کپی شد' : 'کپی متن سفارش'}</span>
                          </button>
                        </div>
                        <pre className="mt-2.5 whitespace-pre-wrap break-words rounded-lg bg-white p-3 font-sans text-xs leading-6 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-950/70 dark:text-slate-300 dark:ring-slate-800">
                          {telegramMessage}
                        </pre>
                        {purchaseHandle && (
                          <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                            گیرنده سفارش:{' '}
                            <bdi dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-sky-300">
                              @{purchaseHandle}
                            </bdi>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        {supportUrl ? (
                          <a
                            href={supportUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#1D4ED8] dark:text-slate-400 dark:hover:text-sky-300"
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span>
                              سوال قبل از خرید؟ پشتیبانی{' '}
                              {supportHandle && <bdi dir="ltr" className="font-mono">@{supportHandle}</bdi>}
                            </span>
                          </a>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            انصراف
                          </button>
                          <a
                            href={telegramOrderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="telegram-purchase-cta"
                            className="btn-sheen inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] dark:bg-blue-600 dark:hover:bg-blue-500"
                          >
                            <Send className="h-4 w-4" />
                            <span>{settings.telegramButtonText || 'ادامه و خرید در تلگرام'}</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                      {/* Payment method */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          روش پرداخت
                        </label>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {paymentMethods.map((method) => {
                            const active = selectedPayment?.id === method.id;
                            return (
                              <button
                                key={method.id}
                                type="button"
                                onClick={() => setPaymentMethodId(method.id)}
                                className={`rounded-xl border px-4 py-3 text-right transition-colors ${
                                  active
                                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 dark:border-sky-400 dark:bg-sky-500/10'
                                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                                }`}
                              >
                                <div className="text-xs font-bold text-slate-900 dark:text-white">{method.title}</div>
                                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{method.bankOrNetwork}</div>
                              </button>
                            );
                          })}
                        </div>

                        {selectedPayment && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#111827]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {selectedPayment.holderName} · {selectedPayment.bankOrNetwork}
                                </div>
                                <div
                                  dir="ltr"
                                  className="mt-1 break-all font-mono text-sm font-semibold text-slate-900 dark:text-white"
                                >
                                  {selectedPayment.accountValue}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(selectedPayment.accountValue, 'account')}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
                              >
                                {copiedAccount ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                <span>{copiedAccount ? 'کپی شد' : 'کپی'}</span>
                              </button>
                            </div>
                            {selectedPayment.instructions && (
                              <p className="mt-2.5 text-xs leading-6 text-slate-600 dark:text-slate-400">
                                {selectedPayment.instructions}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Customer Info */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="customer-name" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            نام و نام خانوادگی *
                          </label>
                          <input
                            id="customer-name"
                            type="text"
                            required
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="مثلاً علی رضایی"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label htmlFor="customer-contact" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            آیدی تلگرام، ایمیل یا موبایل *
                          </label>
                          <input
                            id="customer-contact"
                            type="text"
                            dir="ltr"
                            required
                            value={customerContact}
                            onChange={(e) => setCustomerContact(e.target.value)}
                            placeholder="@username / 0912..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="receipt-ref" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          ۴ رقم آخر کارت یا کد پیگیری تراکنش (اختیاری)
                        </label>
                        <input
                          id="receipt-ref"
                          type="text"
                          dir="ltr"
                          value={receiptRef}
                          onChange={(e) => setReceiptRef(e.target.value)}
                          placeholder="4821 / TxID"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-left font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
                        />
                      </div>

                      {submitError && (
                        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">
                          {submitError}
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={onClose}
                          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          انصراف
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn-sheen rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          {submitting ? 'در حال ثبت سفارش...' : 'ثبت نهایی سفارش'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
