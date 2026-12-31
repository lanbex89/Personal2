import { useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import { formatNumberFa, formatToman } from '../../lib/pricing.ts';
import type { Coupon } from '../../types.ts';

interface AdminCouponsTabProps {
  coupons: Coupon[];
  currencyLabel: string;
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

function emptyCoupon(): Coupon {
  return {
    id: '',
    code: '',
    type: 'percent',
    value: 15,
    maxUses: 100,
    usedCount: 0,
    minOrderAmount: 0,
    active: true,
    expiresAt: '',
    description: '',
  };
}

export function AdminCouponsTab({
  coupons,
  currencyLabel,
  token,
  onRefresh,
  onToast,
}: AdminCouponsTabProps) {
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!editing || !editing.code.trim()) {
      onToast('کد تخفیف را وارد کنید.', 'err');
      return;
    }
    setSaving(true);
    try {
      const isNew = !editing.id;
      const res = await fetch(isNew ? '/api/admin/coupons' : `/api/admin/coupons/${editing.id}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editing),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onToast(data.error || 'خطا در ذخیره کد تخفیف', 'err');
        return;
      }
      await onRefresh();
      setEditing(null);
      onToast(isNew ? 'کد تخفیف ایجاد شد.' : 'کد تخفیف ویرایش شد.');
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: Coupon) {
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...c, active: !c.active }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(`کد ${c.code} ${!c.active ? 'فعال' : 'غیرفعال'} شد.`);
      }
    } catch {
      onToast('خطا در تغییر وضعیت.', 'err');
    }
  }

  async function handleDelete(c: Coupon) {
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefresh();
        onToast(`کد ${c.code} حذف شد.`);
      }
    } catch {
      onToast('خطا در حذف کد تخفیف.', 'err');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">کدهای تخفیف</h2>
          <p className="text-xs text-slate-500">
            ساخت تخفیف درصدی یا مبلغ ثابت با سقف استفاده و تاریخ انقضا.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyCoupon())}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          <Plus className="h-4 w-4" />
          <span>ساخت کد تخفیف</span>
        </button>
      </div>

      {editing && (
        <div className="rounded-xl border border-[#1D4ED8]/30 bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editing.id ? `ویرایش ${editing.code}` : 'کد تخفیف جدید'}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">کد (لاتین)</label>
              <input
                type="text"
                dir="ltr"
                value={editing.code}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                placeholder="SPRING20"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm uppercase focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">نوع تخفیف</label>
              <select
                value={editing.type}
                onChange={(e) => setEditing({ ...editing, type: e.target.value as 'percent' | 'fixed' })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="percent">درصدی (٪)</option>
                <option value="fixed">مبلغ ثابت ({currencyLabel})</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                مقدار {editing.type === 'percent' ? '(درصد)' : `(${currencyLabel})`}
              </label>
              <input
                type="number"
                min={1}
                value={editing.value}
                onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">سقف استفاده (۰ = نامحدود)</label>
              <input
                type="number"
                min={0}
                value={editing.maxUses}
                onChange={(e) => setEditing({ ...editing, maxUses: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">حداقل مبلغ خرید</label>
              <input
                type="number"
                min={0}
                value={editing.minOrderAmount}
                onChange={(e) => setEditing({ ...editing, minOrderAmount: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">تاریخ انقضا (اختیاری)</label>
              <input
                type="date"
                value={editing.expiresAt}
                onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح داخلی</label>
              <input
                type="text"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>ذخیره</span>
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-4 py-3 font-medium">کد تخفیف</th>
                <th className="px-4 py-3 font-medium">مقدار</th>
                <th className="px-4 py-3 font-medium">استفاده</th>
                <th className="px-4 py-3 font-medium">انقضا</th>
                <th className="px-4 py-3 font-medium">وضعیت</th>
                <th className="px-4 py-3 font-medium text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-slate-900">{c.code}</div>
                    {c.description && <div className="text-[11px] text-slate-500">{c.description}</div>}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-semibold text-slate-800">
                    {c.type === 'percent'
                      ? `${formatNumberFa(c.value)}٪`
                      : formatToman(c.value, currencyLabel)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">
                    {formatNumberFa(c.usedCount)} / {c.maxUses === 0 ? 'نامحدود' : formatNumberFa(c.maxUses)}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{c.expiresAt || 'بدون انقضا'}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className={`rounded px-2 py-1 font-semibold ${
                        c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {c.active ? 'فعال' : 'غیرفعال'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-left">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(c)}
                        className="rounded border border-slate-200 px-2.5 py-1 text-slate-700 hover:border-[#1D4ED8]"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        aria-label={`حذف ${c.code}`}
                        className="rounded border border-slate-200 p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    کد تخفیفی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
