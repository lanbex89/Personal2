import { useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import type { PaymentMethod } from '../../types.ts';

interface AdminPaymentsTabProps {
  paymentMethods: PaymentMethod[];
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

function emptyPayment(): PaymentMethod {
  return {
    id: '',
    type: 'card',
    title: '',
    accountValue: '',
    holderName: '',
    bankOrNetwork: '',
    instructions: '',
    active: true,
  };
}

export function AdminPaymentsTab({
  paymentMethods,
  token,
  onRefresh,
  onToast,
}: AdminPaymentsTabProps) {
  const [editing, setEditing] = useState<PaymentMethod | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!editing || !editing.title.trim()) {
      onToast('عنوان روش پرداخت را وارد کنید.', 'err');
      return;
    }
    setSaving(true);
    try {
      const isNew = !editing.id;
      const res = await fetch(isNew ? '/api/admin/payments' : `/api/admin/payments/${editing.id}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        onToast('ذخیره روش پرداخت انجام نشد.', 'err');
        return;
      }
      await onRefresh();
      setEditing(null);
      onToast(isNew ? 'روش پرداخت جدید اضافه شد.' : 'روش پرداخت ذخیره شد.');
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(m: PaymentMethod) {
    try {
      const res = await fetch(`/api/admin/payments/${m.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...m, active: !m.active }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(`وضعیت «${m.title}» تغییر کرد.`);
      }
    } catch {
      onToast('خطا در تغییر وضعیت.', 'err');
    }
  }

  async function handleDelete(m: PaymentMethod) {
    try {
      const res = await fetch(`/api/admin/payments/${m.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefresh();
        onToast(`«${m.title}» حذف شد.`);
      }
    } catch {
      onToast('خطا در حذف.', 'err');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">روش‌های پرداخت</h2>
          <p className="text-xs text-slate-500">شماره کارت بانکی، آدرس ولت تتر و راهنمای واریز برای مشتریان.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyPayment())}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن روش پرداخت</span>
        </button>
      </div>

      {editing && (
        <div className="rounded-xl border border-[#1D4ED8]/30 bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editing.id ? `ویرایش ${editing.title}` : 'روش پرداخت جدید'}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">عنوان</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">نوع</label>
              <select
                value={editing.type}
                onChange={(e) =>
                  setEditing({ ...editing, type: e.target.value as 'card' | 'crypto' | 'custom' })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="card">کارت بانکی</option>
                <option value="crypto">ارز دیجیتال</option>
                <option value="custom">سایر</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">نام بانک یا شبکه</label>
              <input
                type="text"
                value={editing.bankOrNetwork}
                onChange={(e) => setEditing({ ...editing, bankOrNetwork: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">نام صاحب حساب</label>
              <input
                type="text"
                value={editing.holderName}
                onChange={(e) => setEditing({ ...editing, holderName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">شماره کارت یا آدرس کیف پول</label>
              <input
                type="text"
                dir="ltr"
                value={editing.accountValue}
                onChange={(e) => setEditing({ ...editing, accountValue: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">راهنمای نمایشی برای خریدار</label>
              <textarea
                rows={2}
                value={editing.instructions}
                onChange={(e) => setEditing({ ...editing, instructions: e.target.value })}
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

      <div className="grid gap-4 md:grid-cols-2">
        {paymentMethods.map((m) => (
          <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                <p className="text-xs text-slate-500">
                  {m.bankOrNetwork} · {m.holderName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleActive(m)}
                className={`rounded px-2 py-1 text-[11px] font-semibold ${
                  m.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {m.active ? 'فعال' : 'غیرفعال'}
              </button>
            </div>
            <div dir="ltr" className="mt-3 break-all rounded-lg bg-slate-50 px-3 py-2 text-left font-mono text-xs text-slate-800">
              {m.accountValue}
            </div>
            <p className="mt-2.5 text-xs leading-6 text-slate-600">{m.instructions}</p>
            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setEditing({ ...m })}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>ویرایش</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(m)}
                aria-label={`حذف ${m.title}`}
                className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
