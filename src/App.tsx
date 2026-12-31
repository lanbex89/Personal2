import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { Footer } from './components/Footer.tsx';
import { GuidesAndFaqSection } from './components/GuidesAndFaqSection.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OrderTrackingSection } from './components/OrderTrackingSection.tsx';
import { PlansSection } from './components/PlansSection.tsx';
import { SecurityAccessModal } from './components/SecurityAccessModal.tsx';
import { ScrollToTopButton } from './components/ScrollToTopButton.tsx';
import { ServersSection } from './components/ServersSection.tsx';
import { AdminPanel } from './components/admin/AdminPanel.tsx';
import type { BillingCycle, PublicStorefrontData, VpnPlan } from './types.ts';

export default function App() {
  const [storefront, setStorefront] = useState<PublicStorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Theme state initialized synchronously from html class set in index.html
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('lanbex-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  // Checkout state
  const [checkoutPlan, setCheckoutPlan] = useState<VpnPlan | null>(null);
  const [checkoutCycle, setCheckoutCycle] = useState<BillingCycle>('quarterly');
  const [lastOrderCode, setLastOrderCode] = useState('');

  // Hidden panel auth state held strictly in React memory (never persisted in localStorage)
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState('');
  const [showAdminView, setShowAdminView] = useState(false);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) {
        setError('دریافت اطلاعات فروشگاه انجام نشد.');
        return;
      }
      const data = (await res.json()) as PublicStorefrontData;
      setStorefront(data);
      setError('');
      if (data.settings?.brandName) {
        document.title = `${data.settings.brandName} — اتصال امن، پایدار و پرسرعت`;
      }
    } catch {
      setError('خطا در برقراری ارتباط با سرور.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStorefront();
  }, [loadStorefront]);

  const handleOpenSecurityModal = useCallback(() => {
    // If already authenticated in current memory session, reopen panel directly
    if (adminToken) {
      setShowAdminView(true);
      return;
    }
    setSecurityModalOpen(true);
  }, [adminToken]);

  const handleAuthenticated = useCallback((token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
    setSecurityModalOpen(false);
    setShowAdminView(true);
  }, []);

  const handleLogout = useCallback(async () => {
    const tok = adminToken;
    setAdminToken(null);
    setAdminUsername('');
    setShowAdminView(false);
    if (tok) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tok}` },
        });
      } catch {
        // ignore logout network errors
      }
    }
  }, [adminToken]);

  const handleScrollToPlans = useCallback(() => {
    document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleExitToStorefront = useCallback(() => {
    setShowAdminView(false);
    void loadStorefront();
  }, [loadStorefront]);

  const handleLogoutClick = useCallback(() => {
    void handleLogout();
  }, [handleLogout]);

  const handleStorefrontUpdated = useCallback(() => {
    void loadStorefront();
  }, [loadStorefront]);

  if (showAdminView && adminToken) {
    return (
      <MotionConfig reducedMotion="user">
        <AdminPanel
          token={adminToken}
          username={adminUsername}
          onExitToStorefront={handleExitToStorefront}
          onLogout={handleLogoutClick}
          onStorefrontUpdated={handleStorefrontUpdated}
        />
      </MotionConfig>
    );
  }

  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#F8FAFC] dark:bg-[#060A14]">
        <div className="h-16 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]" />
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-12 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-12 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-20 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-80 animate-pulse rounded-2xl bg-slate-200 lg:col-span-6 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !storefront) {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-center dark:bg-[#060A14]">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-[#0E1525]">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">مشکل در بارگذاری</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {error || 'اطلاعات فروشگاه در دسترس نیست.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadStorefront();
            }}
            className="mt-5 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900 transition-colors duration-300 dark:bg-[#060A14] dark:text-slate-100">
        <Navbar
          settings={storefront.settings}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onOpenSecurityModal={handleOpenSecurityModal}
          onScrollToPlans={handleScrollToPlans}
        />

        <main>
          <HeroSection
            settings={storefront.settings}
            onScrollToPlans={handleScrollToPlans}
          />

          <PlansSection
            plans={storefront.plans}
            currencyLabel={storefront.settings.currencyLabel}
            maintenanceMode={storefront.settings.maintenanceMode}
            maintenanceMessage={storefront.settings.maintenanceMessage}
            sectionTitle={storefront.settings.plansSectionTitle}
            sectionSubtitle={storefront.settings.plansSectionSubtitle}
            onSelectPlan={(plan, cycle) => {
              setCheckoutPlan(plan);
              setCheckoutCycle(cycle);
            }}
          />

          <ServersSection
            servers={storefront.servers}
            sectionTitle={storefront.settings.serversSectionTitle}
            sectionSubtitle={storefront.settings.serversSectionSubtitle}
          />

          <GuidesAndFaqSection
            guides={storefront.guides}
            faqs={storefront.faqs}
            guidesTitle={storefront.settings.guidesSectionTitle}
            guidesSubtitle={storefront.settings.guidesSectionSubtitle}
            faqTitle={storefront.settings.faqSectionTitle}
            faqSubtitle={storefront.settings.faqSectionSubtitle}
          />

          <OrderTrackingSection
            key={lastOrderCode || 'track-default'}
            currencyLabel={storefront.settings.currencyLabel}
            sectionTitle={storefront.settings.trackSectionTitle}
            sectionSubtitle={storefront.settings.trackSectionSubtitle}
            initialCode={lastOrderCode}
          />
        </main>

        <Footer settings={storefront.settings} />

        <ScrollToTopButton />

        <CheckoutModal
          open={Boolean(checkoutPlan)}
          plan={checkoutPlan}
          initialCycle={checkoutCycle}
          paymentMethods={storefront.paymentMethods}
          settings={storefront.settings}
          onClose={() => setCheckoutPlan(null)}
          onOrderCreated={(code) => setLastOrderCode(code)}
        />

        <SecurityAccessModal
          open={securityModalOpen}
          onClose={() => setSecurityModalOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
      </div>
    </MotionConfig>
  );
}
