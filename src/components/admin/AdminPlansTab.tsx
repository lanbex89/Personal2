import { useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { formatNumberFa, formatToman } from '../../lib/pricing.ts';
import type { VpnPlan } from '../../types.ts';

interface AdminPlansTabProps {
  plans: VpnPlan[];
  currencyLabel: string;
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

function emptyPlan(): VpnPlan {
  return {
    id: '',
    name: '',
    tagline: '',
    trafficGb: 80,
    maxDevices: 2,
    protocols: ['VLESS Reality', 'WireGuard'],
    features: ['سرعت بالا بدون افت', 'پشتیبانی تمام‌وقت'],
    pricing: {
      monthly: 150000,
      quarterly: 405000,
      semiannual: 765000,
      annual: 1350000,
    },
    featured: false,
    highlightLabel: '',
    active: true,
    sortOrder: 10,
  };
}

export function AdminPlansTab({ plans, currencyLabel, token, onRefresh, onToast }: AdminPlansTabProps) {
  const [editing, setEditing] = useState<VpnPlan | null>(null);
  const [protocolsText, setProtocolsText] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [saving, setSaving] = useState(false);

  function startEdit(plan: VpnPlan) {
    setEditing({ ...plan, pricing: { ...plan.pricing } });
    setProtocolsText(plan.protocols.join('، '));
    setFeaturesText(plan.features.join('\n'));
  }

  function startCreate() {
    const p = emptyPlan();
    p.sortOrder = plans.length + 1;
    setEditing(p);
    setProtocolsText(p.protocols.join('، '));
    setFeaturesText(p.features.join('\n'));
  }

  async function handleSave() {
    if (!editing) return;
    if (!editing.name.trim()) {
      onToast('نام پلن را وارد کنید.', 'err');
      return;
    }

    setSaving(true);
    const payload = {
      ...editing,
      protocols: protocolsText
        .split(/[,،\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
      features: featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const isNew = !editing.id;
      const res = await fetch(isNew ? '/api/admin/plans' : `/api/admin/plans/${editing.id}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        onToast(err.error || 'خطا در ذخیره پلن', 'err');
        return;
      }
      await onRefresh();
      setEditing(null);
      onToast(isNew ? 'تعرفه جدید اضافه شد.' : 'تغییرات تعرفه ذخیره شد.');
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(plan: VpnPlan) {
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        onToast('حذف پلن ناموفق بود.', 'err');
        return;
      }
      await onRefresh();
      onToast(`پلن «${plan.name}» حذف شد.`);
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    }
  }

  async function handleToggleActive(plan: VpnPlan) {
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...plan, active: !plan.active }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(`وضعیت پلن «${plan.name}» به‌روزرسانی شد.`);
      }
    } catch {
      onToast('خطا در تغییر وضعیت.', 'err');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">مدیریت تعرفه‌ها و قیمت‌ها</h2>
          <p className="text-xs text-slate-500">
            هر تغییری که ذخیره کنید بلافاصله در فروشگاه عمومی اعمال می‌شود.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن تعرفه جدید</span>
        </button>
      </div>

      {/* Inline Editor Card */}
      {editing && (
        <div className="rounded-xl border border-[#1D4ED8]/30 bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editing.id ? `ویرایش پلن «${editing.name}»` : 'تعرفه جدید'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="بستن فرم"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">نام پلن</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح کوتاه زیر عنوان</label>
              <input
                type="text"
                value={editing.tagline}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                قیمت ماهانه ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                value={editing.pricing.monthly}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, monthly: Number(e.target.value) || 0 },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                قیمت سه‌ماهه ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                value={editing.pricing.quarterly}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, quarterly: Number(e.target.value) || 0 },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                قیمت شش‌ماهه ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                value={editing.pricing.semiannual}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, semiannual: Number(e.target.value) || 0 },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                قیمت سالانه ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                value={editing.pricing.annual}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, annual: Number(e.target.value) || 0 },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                حجم ترافیک (GB - عدد ۰ = نامحدود)
              </label>
              <input
                type="number"
                min={0}
                value={editing.trafficGb}
                onChange={(e) => setEditing({ ...editing, trafficGb: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">تعداد کاربر همزمان</label>
              <input
                type="number"
                min={1}
                value={editing.maxDevices}
                onChange={(e) => setEditing({ ...editing, maxDevices: Number(e.target.value) || 1 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">برچسب کوتاه (مثلاً پیشنهاد ویژه)</label>
              <input
                type="text"
                value={editing.highlightLabel}
                onChange={(e) => setEditing({ ...editing, highlightLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">پروتکل‌ها (با ویرگول جدا کنید)</label>
              <input
                type="text"
                value={protocolsText}
                onChange={(e) => setProtocolsText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ترتیب نمایش</label>
              <input
                type="number"
                min={1}
                value={editing.sortOrder}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) || 1 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                ویژگی‌ها (هر ویژگی در یک خط)
              </label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 sm:col-span-2 lg:col-span-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1D4ED8]"
                />
                <span>نمایش به عنوان پلن برجسته (تیره)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.active}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1D4ED8]"
                />
                <span>فعال در فروشگاه</span>
              </label>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Plans list */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                  {plan.featured && (
                    <span className="text-[11px] font-semibold text-[#1D4ED8]">برجسته</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {plan.trafficGb === 0 ? 'ترافیک نامحدود' : `${formatNumberFa(plan.trafficGb)} گیگابایت`} ·{' '}
                  {formatNumberFa(plan.maxDevices)} کاربر
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleActive(plan)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  plan.active
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {plan.active ? 'فعال' : 'مخفی'}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-y border-slate-100 py-3 text-xs tabular-nums">
              <div>
                <span className="text-slate-500">ماهانه: </span>
                <span className="font-semibold text-slate-900">
                  {formatToman(plan.pricing.monthly, currencyLabel)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">سه‌ماهه: </span>
                <span className="font-semibold text-slate-900">
                  {formatToman(plan.pricing.quarterly, currencyLabel)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">شش‌ماهه: </span>
                <span className="font-semibold text-slate-900">
                  {formatToman(plan.pricing.semiannual, currencyLabel)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">سالانه: </span>
                <span className="font-semibold text-slate-900">
                  {formatToman(plan.pricing.annual, currencyLabel)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => startEdit(plan)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>ویرایش</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(plan)}
                aria-label={`حذف پلن ${plan.name}`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:border-rose-300 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>حذف</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
