import { useEffect, useState } from 'react';
import { ExternalLink, Pencil, Plus, Save, Send, Trash2, X } from 'lucide-react';
import { buildTelegramUrl, extractTelegramHandle } from '../../lib/pricing.ts';
import type { FaqItem, GuideItem, PurchaseMode, SiteSettings } from '../../types.ts';

interface AdminContentTabProps {
  settings: SiteSettings;
  faqs: FaqItem[];
  guides: GuideItem[];
  token: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

type SubTabKey = 'telegram' | 'hero' | 'sections' | 'faqs' | 'guides';

const SUB_TABS: Array<{ key: SubTabKey; label: string }> = [
  { key: 'telegram', label: 'تلگرام و خرید' },
  { key: 'hero', label: 'برند و هیرو' },
  { key: 'sections', label: 'عناوین و فوتر' },
  { key: 'faqs', label: 'سوالات متداول' },
  { key: 'guides', label: 'آموزش اتصال' },
];

const PURCHASE_MODES: Array<{ value: PurchaseMode; title: string; desc: string }> = [
  {
    value: 'telegram',
    title: 'فقط تلگرام (توصیه‌شده)',
    desc: 'مشتری با پیام آماده فاکتور مستقیم به آیدی تلگرام خرید هدایت می‌شود.',
  },
  {
    value: 'both',
    title: 'تلگرام + فرم سفارش سایت',
    desc: 'هر دو روش خرید از تلگرام و ثبت فرم کارت‌به‌کارت در سایت نمایش داده می‌شود.',
  },
  {
    value: 'form',
    title: 'فقط فرم سفارش سایت',
    desc: 'مشتری سفارش را داخل سایت ثبت کرده و کد پیگیری دریافت می‌کند.',
  },
];

export function AdminContentTab({
  settings,
  faqs,
  guides,
  token,
  onRefresh,
  onToast,
}: AdminContentTabProps) {
  const [subTab, setSubTab] = useState<SubTabKey>('telegram');
  const [form, setForm] = useState<SiteSettings>(settings);
  const [isDirty, setIsDirty] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // FAQ state (add + inline edit)
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQ, setEditFaqQ] = useState('');
  const [editFaqA, setEditFaqA] = useState('');
  const [editFaqActive, setEditFaqActive] = useState(true);

  // Guide state (add + inline edit)
  const [guidePlatform, setGuidePlatform] = useState('');
  const [guideApp, setGuideApp] = useState('');
  const [guideUrl, setGuideUrl] = useState('');
  const [guideSteps, setGuideSteps] = useState('');
  const [editingGuideId, setEditingGuideId] = useState<string | null>(null);
  const [editGuidePlatform, setEditGuidePlatform] = useState('');
  const [editGuideApp, setEditGuideApp] = useState('');
  const [editGuideUrl, setEditGuideUrl] = useState('');
  const [editGuideSteps, setEditGuideSteps] = useState('');
  const [editGuideActive, setEditGuideActive] = useState(true);

  const settingsSignature = JSON.stringify(settings);

  useEffect(() => {
    if (!isDirty) {
      setForm(JSON.parse(settingsSignature) as SiteSettings);
    }
  }, [settingsSignature, isDirty]);

  function updateForm(next: SiteSettings) {
    setIsDirty(true);
    setForm(next);
  }

  const purchasePreviewUrl = buildTelegramUrl(form.purchaseTelegramId);
  const supportPreviewUrl = buildTelegramUrl(form.supportTelegramId);
  const purchaseHandle = extractTelegramHandle(form.purchaseTelegramId);
  const supportHandle = extractTelegramHandle(form.supportTelegramId);

  async function saveSettings() {
    setSavingSettings(true);
    try {
      const payload: SiteSettings = {
        ...form,
        supportTelegram: supportPreviewUrl || form.supportTelegram,
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        onToast(d.error || 'خطا در ذخیره تنظیمات', 'err');
        return;
      }
      setIsDirty(false);
      await onRefresh();
      onToast('تمام تغییرات سایت با موفقیت ذخیره و اعمال شد.');
    } catch {
      onToast('خطا در ارتباط با سرور.', 'err');
    } finally {
      setSavingSettings(false);
    }
  }

  // FAQ actions
  async function addFaq() {
    if (!faqQ.trim() || !faqA.trim()) {
      onToast('سوال و پاسخ را کامل وارد کنید.', 'err');
      return;
    }
    const res = await fetch('/api/admin/faqs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        question: faqQ.trim(),
        answer: faqA.trim(),
        active: true,
        sortOrder: faqs.length + 1,
      }),
    });
    if (res.ok) {
      setFaqQ('');
      setFaqA('');
      await onRefresh();
      onToast('سوال متداول اضافه شد.');
    } else {
      onToast('خطا در افزودن سوال متداول.', 'err');
    }
  }

  function startEditFaq(item: FaqItem) {
    setEditingFaqId(item.id);
    setEditFaqQ(item.question);
    setEditFaqA(item.answer);
    setEditFaqActive(item.active);
  }

  async function saveEditFaq(item: FaqItem) {
    if (!editFaqQ.trim() || !editFaqA.trim()) {
      onToast('متن سوال و پاسخ نمی‌تواند خالی باشد.', 'err');
      return;
    }
    const res = await fetch(`/api/admin/faqs/${item.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        question: editFaqQ.trim(),
        answer: editFaqA.trim(),
        active: editFaqActive,
        sortOrder: item.sortOrder,
      }),
    });
    if (res.ok) {
      setEditingFaqId(null);
      await onRefresh();
      onToast('سوال متداول ویرایش شد.');
    } else {
      onToast('خطا در ویرایش سوال.', 'err');
    }
  }

  async function deleteFaq(id: string) {
    const res = await fetch(`/api/admin/faqs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      onToast('سوال حذف شد.');
    }
  }

  // Guide actions
  async function addGuide() {
    if (!guidePlatform.trim() || !guideSteps.trim()) {
      onToast('نام پلتفرم و مراحل آموزش را وارد کنید.', 'err');
      return;
    }
    const res = await fetch('/api/admin/guides', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        platform: guidePlatform.trim(),
        appName: guideApp.trim(),
        appUrl: guideUrl.trim(),
        steps: guideSteps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        active: true,
      }),
    });
    if (res.ok) {
      setGuidePlatform('');
      setGuideApp('');
      setGuideUrl('');
      setGuideSteps('');
      await onRefresh();
      onToast('آموزش اتصال اضافه شد.');
    } else {
      onToast('خطا در افزودن آموزش.', 'err');
    }
  }

  function startEditGuide(g: GuideItem) {
    setEditingGuideId(g.id);
    setEditGuidePlatform(g.platform);
    setEditGuideApp(g.appName);
    setEditGuideUrl(g.appUrl);
    setEditGuideSteps(g.steps.join('\n'));
    setEditGuideActive(g.active);
  }

  async function saveEditGuide(g: GuideItem) {
    if (!editGuidePlatform.trim() || !editGuideSteps.trim()) {
      onToast('نام پلتفرم و مراحل آموزش الزامی است.', 'err');
      return;
    }
    const res = await fetch(`/api/admin/guides/${g.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        platform: editGuidePlatform.trim(),
        appName: editGuideApp.trim(),
        appUrl: editGuideUrl.trim(),
        steps: editGuideSteps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        active: editGuideActive,
      }),
    });
    if (res.ok) {
      setEditingGuideId(null);
      await onRefresh();
      onToast('آموزش اتصال ویرایش شد.');
    } else {
      onToast('خطا در ویرایش آموزش.', 'err');
    }
  }

  async function deleteGuide(id: string) {
    const res = await fetch(`/api/admin/guides/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      onToast('آموزش حذف شد.');
    }
  }

  const showSaveBar = subTab === 'telegram' || subTab === 'hero' || subTab === 'sections';

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2">
        <div className="flex flex-wrap gap-1.5">
          {SUB_TABS.map((t) => {
            const active = subTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {showSaveBar && (
          <button
            type="button"
            disabled={savingSettings}
            onClick={saveSettings}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingSettings ? 'در حال ذخیره...' : 'ذخیره تمام تغییرات'}</span>
          </button>
        )}
      </div>

      {/* Sub-tab 1: Telegram & Purchase Flow */}
      {subTab === 'telegram' && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">تنظیمات تلگرام برای خرید و پشتیبانی</h2>
            <p className="mt-1 text-xs text-slate-500">
              آیدی تلگرام را با یا بدون @ وارد کنید (مثلاً lanbexvpn_supportbot). لینک مستقیم برای دکمه‌های خرید و پشتیبانی به‌صورت خودکار ساخته می‌شود.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {PURCHASE_MODES.map((m) => {
              const selected = form.purchaseMode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => updateForm({ ...form, purchaseMode: m.value })}
                  className={`rounded-xl border p-4 text-right transition-colors ${
                    selected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{m.title}</div>
                  <p className="mt-1.5 text-[11px] leading-5 text-slate-600">{m.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label htmlFor="purchase-tg-id" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Send className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span>آیدی تلگرام خرید و ثبت سفارش</span>
              </label>
              <input
                id="purchase-tg-id"
                type="text"
                dir="ltr"
                placeholder="@lanbexvpn_supportbot"
                value={form.purchaseTelegramId}
                onChange={(e) => updateForm({ ...form, purchaseTelegramId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
              {purchasePreviewUrl ? (
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-emerald-700">
                  <span className="truncate font-mono" dir="ltr">
                    {purchasePreviewUrl}
                  </span>
                  <a
                    href={purchasePreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-semibold hover:underline"
                  >
                    <span>تست @{purchaseHandle}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-amber-700">
                  در صورت خالی بودن، از آیدی تلگرام پشتیبانی استفاده می‌شود.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label htmlFor="support-tg-id" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Send className="h-3.5 w-3.5 text-slate-600" />
                <span>آیدی تلگرام پشتیبانی</span>
              </label>
              <input
                id="support-tg-id"
                type="text"
                dir="ltr"
                placeholder="@lanbexvpn_supportbot"
                value={form.supportTelegramId}
                onChange={(e) => updateForm({ ...form, supportTelegramId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
              {supportPreviewUrl ? (
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-emerald-700">
                  <span className="truncate font-mono" dir="ltr">
                    {supportPreviewUrl}
                  </span>
                  <a
                    href={supportPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-semibold hover:underline"
                  >
                    <span>تست @{supportHandle}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-rose-600">
                  آیدی یا لینک معتبر تلگرام وارد کنید (حداقل ۳ کاراکتر انگلیسی، عدد یا _).
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">متن دکمه خرید در تلگرام</label>
              <input
                type="text"
                value={form.telegramButtonText}
                onChange={(e) => updateForm({ ...form, telegramButtonText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ساعت پاسخگویی</label>
              <input
                type="text"
                value={form.workingHours}
                onChange={(e) => updateForm({ ...form, workingHours: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                جمله شروع پیام آماده سفارش در تلگرام
              </label>
              <textarea
                rows={2}
                value={form.telegramOrderPrefix}
                onChange={(e) => updateForm({ ...form, telegramOrderPrefix: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ایمیل پشتیبانی</label>
              <input
                type="text"
                dir="ltr"
                value={form.supportEmail}
                onChange={(e) => updateForm({ ...form, supportEmail: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">تلفن پشتیبانی (اختیاری)</label>
              <input
                type="text"
                value={form.supportPhone}
                onChange={(e) => updateForm({ ...form, supportPhone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Brand, Hero, Announcement & Stats */}
      {subTab === 'hero' && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">برند، صفحه نخست (Hero)، تصویر و نوار اعلان</h2>
            <p className="mt-1 text-xs text-slate-500">تمام متن‌ها، دکمه‌ها، تصویر اصلی و آمارهای بالای سایت را تغییر دهید.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">نام برند</label>
              <input
                type="text"
                value={form.brandName}
                onChange={(e) => updateForm({ ...form, brandName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">متن دکمه بالای منو</label>
              <input
                type="text"
                value={form.navCtaText}
                onChange={(e) => updateForm({ ...form, navCtaText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">واحد پول</label>
              <input
                type="text"
                value={form.currencyLabel}
                onChange={(e) => updateForm({ ...form, currencyLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">هزینه ماهانه کاربر اضافی</label>
              <input
                type="number"
                min={0}
                value={form.extraDevicePriceMonthly}
                onChange={(e) =>
                  updateForm({ ...form, extraDevicePriceMonthly: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700">متن کوچک بالای تیتر (Eyebrow)</label>
              <input
                type="text"
                value={form.heroEyebrow}
                onChange={(e) => updateForm({ ...form, heroEyebrow: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700">تیتر اصلی (Hero)</label>
              <input
                type="text"
                value={form.heroTitle}
                onChange={(e) => updateForm({ ...form, heroTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح زیر تیتر</label>
              <textarea
                rows={2}
                value={form.heroSubtitle}
                onChange={(e) => updateForm({ ...form, heroSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">متن دکمه اصلی هیرو</label>
              <input
                type="text"
                value={form.heroCtaText}
                onChange={(e) => updateForm({ ...form, heroCtaText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">متن دکمه دوم هیرو</label>
              <input
                type="text"
                value={form.heroSecondaryCta}
                onChange={(e) => updateForm({ ...form, heroSecondaryCta: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">برچسب روی تصویر هیرو</label>
              <input
                type="text"
                value={form.heroBadgeText}
                onChange={(e) => updateForm({ ...form, heroBadgeText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-700">آدرس تصویر اصلی هیرو (URL)</label>
              <input
                type="text"
                dir="ltr"
                value={form.heroImageUrl}
                onChange={(e) => updateForm({ ...form, heroImageUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-xs"
              />
            </div>

            {/* Announcement strip */}
            <div className="sm:col-span-2 lg:col-span-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={form.announcementEnabled}
                  onChange={(e) => updateForm({ ...form, announcementEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[#1D4ED8]"
                />
                <span>نمایش نوار اعلان بالای سایت</span>
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="متن نوار اعلان..."
                  value={form.announcementText}
                  onChange={(e) => updateForm({ ...form, announcementText: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="متن لینک"
                  value={form.announcementLinkText}
                  onChange={(e) => updateForm({ ...form, announcementLinkText: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* Metrics strip */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">آمار پایداری</label>
              <input
                type="text"
                value={form.statUptime}
                onChange={(e) => updateForm({ ...form, statUptime: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">آمار کاربران فعال</label>
              <input
                type="text"
                value={form.statActiveUsers}
                onChange={(e) => updateForm({ ...form, statActiveUsers: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">زمان تحویل میانگین</label>
              <input
                type="text"
                value={form.statAvgDelivery}
                onChange={(e) => updateForm({ ...form, statAvgDelivery: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">تعداد کشورها / سرورها</label>
              <input
                type="text"
                value={form.statServerCount}
                onChange={(e) => updateForm({ ...form, statServerCount: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Section Titles & Footer */}
      {subTab === 'sections' && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">عناوین بخش‌ها و متن‌های فوتر</h2>
            <p className="mt-1 text-xs text-slate-500">تیتر و زیرتیتر تمام قسمت‌های صفحه اصلی و فوتر قابل ویرایش است.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">عنوان بخش تعرفه‌ها</label>
              <input
                type="text"
                value={form.plansSectionTitle}
                onChange={(e) => updateForm({ ...form, plansSectionTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح بخش تعرفه‌ها</label>
              <input
                type="text"
                value={form.plansSectionSubtitle}
                onChange={(e) => updateForm({ ...form, plansSectionSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">عنوان بخش سرورها</label>
              <input
                type="text"
                value={form.serversSectionTitle}
                onChange={(e) => updateForm({ ...form, serversSectionTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح بخش سرورها</label>
              <input
                type="text"
                value={form.serversSectionSubtitle}
                onChange={(e) => updateForm({ ...form, serversSectionSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">عنوان بخش آموزش‌ها</label>
              <input
                type="text"
                value={form.guidesSectionTitle}
                onChange={(e) => updateForm({ ...form, guidesSectionTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح بخش آموزش‌ها</label>
              <input
                type="text"
                value={form.guidesSectionSubtitle}
                onChange={(e) => updateForm({ ...form, guidesSectionSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">عنوان بخش سوالات متداول</label>
              <input
                type="text"
                value={form.faqSectionTitle}
                onChange={(e) => updateForm({ ...form, faqSectionTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح بخش سوالات متداول</label>
              <input
                type="text"
                value={form.faqSectionSubtitle}
                onChange={(e) => updateForm({ ...form, faqSectionSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">عنوان بخش پیگیری سفارش</label>
              <input
                type="text"
                value={form.trackSectionTitle}
                onChange={(e) => updateForm({ ...form, trackSectionTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح بخش پیگیری سفارش</label>
              <input
                type="text"
                value={form.trackSectionSubtitle}
                onChange={(e) => updateForm({ ...form, trackSectionSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2 border-t border-slate-200 pt-4">
              <label className="mb-1 block text-xs font-medium text-slate-700">توضیح معرفی برند در فوتر</label>
              <textarea
                rows={2}
                value={form.footerSummary}
                onChange={(e) => updateForm({ ...form, footerSummary: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">متن کپی‌رایت فوتر</label>
              <input
                type="text"
                value={form.footerCopyright}
                onChange={(e) => updateForm({ ...form, footerCopyright: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">شعار کوتاه گوشه فوتر</label>
              <input
                type="text"
                value={form.footerTagline}
                onChange={(e) => updateForm({ ...form, footerTagline: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 4: FAQs (Add + Inline Edit + Delete) */}
      {subTab === 'faqs' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">مدیریت سوالات متداول</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="سوال جدید..."
              value={faqQ}
              onChange={(e) => setFaqQ(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="پاسخ..."
              value={faqA}
              onChange={(e) => setFaqA(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={addFaq}
            className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>افزودن سوال</span>
          </button>

          <div className="mt-5 divide-y divide-slate-100">
            {faqs.map((item) => {
              const isEditing = editingFaqId === item.id;
              return (
                <div key={item.id} className="py-3.5">
                  {isEditing ? (
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <input
                        type="text"
                        value={editFaqQ}
                        onChange={(e) => setEditFaqQ(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={editFaqA}
                        onChange={(e) => setEditFaqA(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={editFaqActive}
                            onChange={(e) => setEditFaqActive(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#1D4ED8]"
                          />
                          <span>نمایش در سایت</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingFaqId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>انصراف</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEditFaq(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>ذخیره</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <span>{item.question}</span>
                          {!item.active && (
                            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              مخفی
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs leading-6 text-slate-600">{item.answer}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditFaq(item)}
                          aria-label={`ویرایش سوال ${item.question}`}
                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#1D4ED8]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFaq(item.id)}
                          aria-label={`حذف سوال ${item.question}`}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-tab 5: Guides (Add + Inline Edit + Delete) */}
      {subTab === 'guides' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">مدیریت آموزش‌های اتصال</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="پلتفرم (مثلاً لینوکس)"
              value={guidePlatform}
              onChange={(e) => setGuidePlatform(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="نام اپلیکیشن"
              value={guideApp}
              onChange={(e) => setGuideApp(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              dir="ltr"
              placeholder="https://..."
              value={guideUrl}
              onChange={(e) => setGuideUrl(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-left text-xs"
            />
            <textarea
              rows={2}
              placeholder="مراحل آموزش (هر مرحله در یک خط)"
              value={guideSteps}
              onChange={(e) => setGuideSteps(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-3"
            />
          </div>
          <button
            type="button"
            onClick={addGuide}
            className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>افزودن راهنما</span>
          </button>

          <div className="mt-5 divide-y divide-slate-100">
            {guides.map((g) => {
              const isEditing = editingGuideId === g.id;
              return (
                <div key={g.id} className="py-3.5">
                  {isEditing ? (
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <input
                          type="text"
                          value={editGuidePlatform}
                          onChange={(e) => setEditGuidePlatform(e.target.value)}
                          placeholder="پلتفرم"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={editGuideApp}
                          onChange={(e) => setEditGuideApp(e.target.value)}
                          placeholder="اپلیکیشن"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={editGuideUrl}
                          onChange={(e) => setEditGuideUrl(e.target.value)}
                          placeholder="https://..."
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-xs"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={editGuideSteps}
                        onChange={(e) => setEditGuideSteps(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={editGuideActive}
                            onChange={(e) => setEditGuideActive(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#1D4ED8]"
                          />
                          <span>نمایش در سایت</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingGuideId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>انصراف</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEditGuide(g)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>ذخیره</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <span>
                            {g.platform} · {g.appName}
                          </span>
                          {!g.active && (
                            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              مخفی
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs leading-6 text-slate-500">{g.steps.join(' / ')}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditGuide(g)}
                          aria-label={`ویرایش آموزش ${g.platform}`}
                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#1D4ED8]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteGuide(g.id)}
                          aria-label={`حذف آموزش ${g.platform}`}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
