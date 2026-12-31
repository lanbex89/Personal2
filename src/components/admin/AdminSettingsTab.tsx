import { useEffect, useState } from 'react';
import { RotateCcw, Save, Shield } from 'lucide-react';
import type { AdminLoginLog, SiteSettings } from '../../types.ts';

interface AdminSettingsTabProps {
  settings: SiteSettings;
  adminUsername: string;
  loginLogs: AdminLoginLog[];
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminSettingsTab({
  settings,
  adminUsername,
  loginLogs,
  token,
  onRefresh,
  onToast,
}: AdminSettingsTabProps) {
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(settings.maintenanceMessage);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(adminUsername);
  const [newPassword, setNewPassword] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setMaintenanceMode(settings.maintenanceMode);
    setMaintenanceMessage(settings.maintenanceMessage);
  }, [settings.maintenanceMode, settings.maintenanceMessage]);

  useEffect(() => {
    setNewUsername(adminUsername);
  }, [adminUsername]);

  async function saveMaintenance() {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...settings,
        maintenanceMode,
        maintenanceMessage,
      }),
    });
    if (res.ok) {
      await onRefresh();
      onToast('وضعیت فروشگاه ذخیره شد.');
    } else {
      onToast('ذخیره وضعیت ناموفق بود.', 'err');
    }
  }

  async function saveCredentials() {
    if (!currentPassword) {
      onToast('برای تغییر اطلاعات ورود، رمز فعلی را وارد کنید.', 'err');
      return;
    }
    const res = await fetch('/api/admin/credentials', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newUsername, newPassword }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onToast(data.error || 'تغییر اطلاعات ورود انجام نشد.', 'err');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    await onRefresh();
    onToast('اطلاعات ورود با موفقیت به‌روزرسانی شد.');
  }

  async function handleResetDemo() {
    const res = await fetch('/api/admin/reset-demo', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmReset(false);
      await onRefresh();
      onToast('داده‌های پیش‌فرض فروشگاه بازیابی شد.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Maintenance mode */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">حالت به‌روزرسانی فروشگاه</h3>
        <p className="mt-1 text-xs text-slate-500">
          در این حالت نمایش تعرفه‌ها فعال می‌ماند اما ثبت سفارش جدید موقتاً متوقف می‌شود.
        </p>
        <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="h-4 w-4 accent-[#1D4ED8]"
          />
          <span>فعال‌سازی حالت توقف موقت سفارش‌گیری</span>
        </label>
        <textarea
          rows={2}
          value={maintenanceMessage}
          onChange={(e) => setMaintenanceMessage(e.target.value)}
          className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
        />
        <button
          type="button"
          onClick={saveMaintenance}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>ذخیره وضعیت</span>
        </button>
      </div>

      {/* Credentials update */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#1D4ED8]" />
          <h3 className="text-base font-bold text-slate-900">تغییر نام کاربری و رمز عبور</h3>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">نام کاربری جدید</label>
            <input
              type="text"
              dir="ltr"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">رمز عبور فعلی *</label>
            <input
              type="password"
              dir="ltr"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">رمز عبور جدید (اختیاری)</label>
            <input
              type="password"
              dir="ltr"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="حداقل ۶ کاراکتر"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={saveCredentials}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>ذخیره اطلاعات امنیتی</span>
        </button>
      </div>

      {/* Login activity */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">گزارش ورودهای اخیر</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 font-medium">زمان</th>
                <th className="py-2 font-medium">نتیجه</th>
                <th className="py-2 font-medium">توضیح</th>
                <th className="py-2 font-medium text-left">آی‌پی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loginLogs.slice(0, 10).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 tabular-nums text-slate-600">
                    {new Date(log.timestamp).toLocaleString('fa-IR')}
                  </td>
                  <td className="py-2.5">
                    <span className={log.success ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                      {log.success ? 'موفق' : 'ناموفق'}
                    </span>
                  </td>
                  <td className="py-2.5 text-slate-700">{log.reason}</td>
                  <td dir="ltr" className="py-2.5 text-left font-mono text-slate-500">
                    {log.ip}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset demo */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">بازنشانی محتوای پیش‌فرض</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            تمام تعرفه‌ها، سرورها، کدهای تخفیف و سفارش‌های نمونه را به حالت اولیه برمی‌گرداند.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>بازنشانی</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemo}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              تایید بازنشانی
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700"
            >
              انصراف
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
