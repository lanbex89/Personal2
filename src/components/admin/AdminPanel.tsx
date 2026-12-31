import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Server,
  Settings,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import type { AdminDashboardData } from '../../types.ts';
import { AdminContentTab } from './AdminContentTab.tsx';
import { AdminCouponsTab } from './AdminCouponsTab.tsx';
import { AdminOrdersTab } from './AdminOrdersTab.tsx';
import { AdminOverviewTab } from './AdminOverviewTab.tsx';
import { AdminPaymentsTab } from './AdminPaymentsTab.tsx';
import { AdminPlansTab } from './AdminPlansTab.tsx';
import { AdminServersTab } from './AdminServersTab.tsx';
import { AdminSettingsTab } from './AdminSettingsTab.tsx';

interface AdminPanelProps {
  token: string;
  username: string;
  onExitToStorefront: () => void;
  onLogout: () => void;
  onStorefrontUpdated: () => void;
}

type TabKey =
  | 'overview'
  | 'plans'
  | 'orders'
  | 'coupons'
  | 'servers'
  | 'payments'
  | 'content'
  | 'settings';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'نمای کلی', icon: LayoutDashboard },
  { key: 'plans', label: 'تعرفه‌ها و قیمت‌ها', icon: Package },
  { key: 'orders', label: 'سفارش‌ها و تحویل', icon: ShoppingBag },
  { key: 'coupons', label: 'کدهای تخفیف', icon: Tag },
  { key: 'servers', label: 'سرورها و لوکیشن‌ها', icon: Server },
  { key: 'payments', label: 'روش‌های پرداخت', icon: CreditCard },
  { key: 'content', label: 'محتوا و آموزش‌ها', icon: FileText },
  { key: 'settings', label: 'تنظیمات و امنیت', icon: Settings },
];

export function AdminPanel({
  token,
  username,
  onExitToStorefront,
  onLogout,
  onStorefrontUpdated,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3200);
  }, []);

  const onLogoutRef = useRef(onLogout);
  const onStorefrontUpdatedRef = useRef(onStorefrontUpdated);

  useEffect(() => {
    onLogoutRef.current = onLogout;
    onStorefrontUpdatedRef.current = onStorefrontUpdated;
  }, [onLogout, onStorefrontUpdated]);

  const fetchDashboard = useCallback(async (syncStorefront = false) => {
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogoutRef.current();
        return;
      }
      if (!res.ok) {
        setError('دریافت اطلاعات داشبورد انجام نشد.');
        return;
      }
      const json = (await res.json()) as AdminDashboardData;
      setData(json);
      setError('');
      if (syncStorefront) {
        onStorefrontUpdatedRef.current();
      }
    } catch {
      setError('خطا در اتصال به سرور.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const refreshDashboard = useCallback(async () => {
    await fetchDashboard(true);
  }, [fetchDashboard]);

  useEffect(() => {
    void fetchDashboard(false);
  }, [fetchDashboard]);

  const pendingCount = data?.orders.filter((o) => o.status === 'pending').length || 0;

  return (
    <div dir="rtl" className="min-h-screen bg-[#F1F5F9] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0F172A] text-slate-200 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <span className="text-base font-bold text-white">
            مدیریت <bdi>{data?.settings.brandName || ''}</bdi>
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="بخش‌های پنل">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {item.key === 'orders' && pendingCount > 0 && (
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-slate-950">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-800 p-3">
          <div className="px-3 py-1 text-xs text-slate-400">
            حساب فعال: <span className="font-mono text-slate-200">{data?.adminUsername || username}</span>
          </div>
          <button
            type="button"
            onClick={onExitToStorefront}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            <ExternalLink className="h-4 w-4" />
            <span>مشاهده فروشگاه</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950/50"
          >
            <LogOut className="h-4 w-4" />
            <span>خروج کامل</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu((p) => !p)}
              aria-label="منوی پنل"
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h1 className="text-sm font-bold text-slate-900 sm:text-base">
              {NAV_ITEMS.find((i) => i.key === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExitToStorefront}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>فروشگاه</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-600 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </header>

        {/* Mobile drawer nav */}
        <AnimatePresence>
          {mobileMenu && (
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="border-b border-slate-200 bg-[#0F172A] p-3 lg:hidden"
            >
              <div className="grid grid-cols-2 gap-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.key);
                        setMobileMenu(false);
                      }}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                        active ? 'bg-[#1D4ED8] text-white' : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Toast feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className={`fixed top-20 left-6 z-50 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg ${
                toast.type === 'err' ? 'bg-rose-600 text-white' : 'bg-[#0F172A] text-white'
              }`}
            >
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          ) : error || !data ? (
            <div className="rounded-xl border border-rose-200 bg-white p-6 text-center text-sm text-rose-700">
              {error || 'امکان بارگذاری اطلاعات وجود ندارد.'}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'overview' && (
                  <AdminOverviewTab
                    data={data}
                    onNavigateTab={(tab) => setActiveTab(tab as TabKey)}
                  />
                )}
                {activeTab === 'plans' && (
                  <AdminPlansTab
                    plans={data.plans}
                    currencyLabel={data.settings.currencyLabel}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'orders' && (
                  <AdminOrdersTab
                    orders={data.orders}
                    currencyLabel={data.settings.currencyLabel}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'coupons' && (
                  <AdminCouponsTab
                    coupons={data.coupons}
                    currencyLabel={data.settings.currencyLabel}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'servers' && (
                  <AdminServersTab
                    servers={data.servers}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'payments' && (
                  <AdminPaymentsTab
                    paymentMethods={data.paymentMethods}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'content' && (
                  <AdminContentTab
                    settings={data.settings}
                    faqs={data.faqs}
                    guides={data.guides}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'settings' && (
                  <AdminSettingsTab
                    settings={data.settings}
                    adminUsername={data.adminUsername}
                    loginLogs={data.loginLogs}
                    token={token}
                    onRefresh={refreshDashboard}
                    onToast={showToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>
    </div>
  );
}
