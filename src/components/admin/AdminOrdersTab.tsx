import { useMemo, useState } from 'react';
import { Check, Search, Trash2, X } from 'lucide-react';
import { BILLING_CYCLE_LABELS, formatNumberFa, formatToman } from '../../lib/pricing.ts';
import type { OrderRecord, OrderStatus } from '../../types.ts';

interface AdminOrdersTabProps {
  orders: OrderRecord[];
  currencyLabel: string;
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminOrdersTab({
  orders,
  currencyLabel,
  token,
  onRefresh,
  onToast,
}: AdminOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [linkDraft, setLinkDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.code.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerContact.toLowerCase().includes(q) ||
        o.planName.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, query]);

  function openEditor(order: OrderRecord) {
    if (selectedId === order.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(order.id);
    setLinkDraft(order.subscriptionLink);
    setNoteDraft(order.adminNote);
  }

  async function updateOrder(order: OrderRecord, status: OrderStatus) {
    setSavingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          subscriptionLink: selectedId === order.id ? linkDraft : order.subscriptionLink,
          adminNote: selectedId === order.id ? noteDraft : order.adminNote,
        }),
      });
      if (!res.ok) {
        onToast('به‌روزرسانی سفارش انجام نشد.', 'err');
        return;
      }
      await onRefresh();
      onToast(
        status === 'approved'
          ? `سفارش ${order.code} تایید شد.`
          : status === 'rejected'
            ? `سفارش ${order.code} رد شد.`
            : `سفارش ${order.code} ذخیره شد.`,
      );
      if (status !== 'pending') setSelectedId(null);
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(order: OrderRecord) {
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefresh();
        onToast(`سفارش ${order.code} حذف شد.`);
      }
    } catch {
      onToast('خطا در حذف سفارش.', 'err');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">سفارش‌ها و تحویل اشتراک</h2>
          <p className="text-xs text-slate-500">
            پس از بررسی فیش واریزی، لینک اشتراک را ثبت و سفارش را تایید کنید تا در پیگیری سفارش فعال شود.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو با کد، نام یا آیدی..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-xs focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
      </div>

      {/* Segmented status filters */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
        {[
          { key: 'all', label: `همه (${formatNumberFa(orders.length)})` },
          {
            key: 'pending',
            label: `در انتظار (${formatNumberFa(orders.filter((o) => o.status === 'pending').length)})`,
          },
          {
            key: 'approved',
            label: `تایید شده (${formatNumberFa(orders.filter((o) => o.status === 'approved').length)})`,
          },
          {
            key: 'rejected',
            label: `رد شده (${formatNumberFa(orders.filter((o) => o.status === 'rejected').length)})`,
          },
        ].map((item) => {
          const active = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key as 'all' | OrderStatus)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
            سفارشی با این فیلتر پیدا نشد.
          </div>
        ) : (
          filtered.map((order) => {
            const expanded = selectedId === order.id;
            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="grid grid-cols-1 items-center gap-3 px-5 py-4 lg:grid-cols-[90px_1.2fr_1.4fr_130px_110px_auto]">
                  <span className="font-mono text-sm font-bold text-slate-900">{order.code}</span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">{order.customerName}</div>
                    <div dir="ltr" className="truncate text-right text-xs text-slate-500">
                      {order.customerContact}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600">
                    {order.planName} · {BILLING_CYCLE_LABELS[order.billingCycle]}
                    {order.extraDevices > 0 ? ` · +${formatNumberFa(order.extraDevices)} کاربر` : ''}
                  </div>
                  <div className="tabular-nums text-sm font-bold text-slate-900">
                    {formatToman(order.totalAmount, currencyLabel)}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      order.status === 'approved'
                        ? 'text-emerald-700'
                        : order.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {order.status === 'approved'
                      ? 'تایید شده'
                      : order.status === 'rejected'
                        ? 'رد شده'
                        : 'در انتظار تایید'}
                  </span>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(order)}
                      className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      {expanded ? 'بستن' : 'مدیریت'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(order)}
                      aria-label={`حذف سفارش ${order.code}`}
                      className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
                    <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
                      <span>روش پرداخت: {order.paymentMethodTitle}</span>
                      <span>کد پیگیری تراکنش: {order.receiptRef}</span>
                      {order.couponCode && <span>کد تخفیف: {order.couponCode}</span>}
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          لینک اشتراک یا کانفیگ تحویلی
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={linkDraft}
                          onChange={(e) => setLinkDraft(e.target.value)}
                          placeholder="https://sub.novanet.ir/..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          یادداشت برای مشتری (قابل نمایش در پیگیری)
                        </label>
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="مثلاً: اشتراک شما فعال شد."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={savingId === order.id}
                        onClick={() => updateOrder(order, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>رد سفارش</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingId === order.id}
                        onClick={() => updateOrder(order, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>تایید و تحویل لینک</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
