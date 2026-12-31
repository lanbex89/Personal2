import { useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { formatNumberFa } from '../../lib/pricing.ts';
import type { ServerLocation } from '../../types.ts';

interface AdminServersTabProps {
  servers: ServerLocation[];
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

function emptyServer(): ServerLocation {
  return {
    id: '',
    country: '',
    city: '',
    code: '',
    flag: '🇩🇪',
    protocols: ['VLESS Reality'],
    pingMs: 70,
    loadPercent: 30,
    active: true,
    note: '',
  };
}

export function AdminServersTab({ servers, token, onRefresh, onToast }: AdminServersTabProps) {
  const [editing, setEditing] = useState<ServerLocation | null>(null);
  const [protocolsText, setProtocolsText] = useState('');
  const [saving, setSaving] = useState(false);

  function openEdit(s: ServerLocation) {
    setEditing({ ...s });
    setProtocolsText(s.protocols.join('، '));
  }

  function openCreate() {
    const s = emptyServer();
    setEditing(s);
    setProtocolsText(s.protocols.join('، '));
  }

  async function handleSave() {
    if (!editing || !editing.country.trim()) {
      onToast('نام کشور سرور را وارد کنید.', 'err');
      return;
    }
    setSaving(true);
    const payload = {
      ...editing,
      protocols: protocolsText
        .split(/[,،\n]+/)
        .map((p) => p.trim())
        .filter(Boolean),
    };
    try {
      const isNew = !editing.id;
      const res = await fetch(isNew ? '/api/admin/servers' : `/api/admin/servers/${editing.id}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        onToast('ذخیره سرور ناموفق بود.', 'err');
        return;
      }
      await onRefresh();
      setEditing(null);
      onToast(isNew ? 'سرور جدید اضافه شد.' : 'اطلاعات سرور ذخیره شد.');
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(s: ServerLocation) {
    try {
      const res = await fetch(`/api/admin/servers/${s.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefresh();
        onToast(`سرور ${s.country} حذف شد.`);
      }
    } catch {
      onToast('خطا در حذف سرور.', 'err');
    }
  }

  async function toggleActive(s: ServerLocation) {
    try {
      const res = await fetch(`/api/admin/servers/${s.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...s, active: !s.active }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(`سرور ${s.country} ${!s.active ? 'فعال' : 'غیرفعال'} شد.`);
      }
    } catch {
      onToast('خطا در تغییر وضعیت.', 'err');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">سرورها و لوکیشن‌ها</h2>
          <p className="text-xs text-slate-500">کنترل لوکیشن‌های نمایش داده شده، پینگ، بار مصرفی و پروتکل‌ها.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن لوکیشن</span>
        </button>
      </div>

      {editing && (
        <div className="rounded-xl border border-[#1D4ED8]/30 bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editing.id ? `ویرایش ${editing.country}` : 'لوکیشن جدید'}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">کشور</label>
              <input
                type="text"
                value={editing.country}
                onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">شهر</label>
              <input
                type="text"
                value={editing.city}
                onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">کد نود</label>
              <input
                type="text"
                dir="ltr"
                value={editing.code}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                placeholder="DE-FRA-01"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">پرچم (ایموجی)</label>
              <input
                type="text"
                value={editing.flag}
                onChange={(e) => setEditing({ ...editing, flag: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">پینگ (ms)</label>
              <input
                type="number"
                min={1}
                value={editing.pingMs}
                onChange={(e) => setEditing({ ...editing, pingMs: Number(e.target.value) || 50 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">درصد بار سرور (۰ تا ۱۰۰)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={editing.loadPercent}
                onChange={(e) => setEditing({ ...editing, loadPercent: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">پروتکل‌ها (با ویرگول)</label>
              <input
                type="text"
                value={protocolsText}
                onChange={(e) => setProtocolsText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح کوتاه</label>
              <input
                type="text"
                value={editing.note}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {servers.map((s) => (
          <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl" aria-hidden="true">{s.flag}</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {s.country}، {s.city}
                  </h3>
                  <div className="font-mono text-[11px] text-slate-500">{s.code}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleActive(s)}
                className={`rounded px-2 py-1 text-[11px] font-semibold ${
                  s.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {s.active ? 'فعال' : 'غیرفعال'}
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-600">{s.protocols.join(' · ')}</p>
            <div className="mt-2 flex items-center gap-3 text-xs tabular-nums text-slate-500">
              <span>پینگ: {s.pingMs}ms</span>
              <span>·</span>
              <span>بار: {formatNumberFa(s.loadPercent)}٪</span>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => openEdit(s)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>ویرایش</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(s)}
                aria-label={`حذف سرور ${s.country}`}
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
