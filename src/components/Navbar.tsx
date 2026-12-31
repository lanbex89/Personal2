import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, ShieldCheck, X } from 'lucide-react';
import type { SiteSettings } from '../types.ts';

interface NavbarProps {
  settings: SiteSettings;
  onOpenSecurityModal: () => void;
  onScrollToPlans: () => void;
}

export function Navbar({ settings, onOpenSecurityModal, onScrollToPlans }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '#plans', label: 'تعرفه‌ها' },
    { href: '#servers', label: 'سرورها' },
    { href: '#guides', label: 'آموزش اتصال' },
    { href: '#track', label: 'پیگیری سفارش' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#F8FAFC]/90 backdrop-blur-md">
      {/* Slim optional announcement strip managed from panel */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="w-full overflow-hidden bg-[#0F172A] text-slate-100">
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-1.5 text-xs">
            <span className="min-w-0 truncate">{settings.announcementText}</span>
            {settings.announcementLinkText && (
              <a
                href="#plans"
                className="shrink-0 whitespace-nowrap font-medium text-sky-300 underline decoration-sky-300/40 underline-offset-4 transition-colors hover:text-white"
              >
                {settings.announcementLinkText}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Strict 3-zone bar; in RTL the last element sits at the physical top-left corner */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1 (Right in RTL): single-line brand wordmark */}
        <a
          href="#top"
          className="shrink-0 whitespace-nowrap text-xl font-extrabold tracking-tight text-slate-900 transition-colors hover:text-[#1D4ED8]"
        >
          <bdi>{settings.brandName}</bdi>
        </a>

        {/* Zone 2 (Center): clean text navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="منوی اصلی">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 whitespace-nowrap text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3 (Physical top-left corner in RTL): primary CTA + quiet ShieldCheck security emblem */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onScrollToPlans}
            className="hidden shrink-0 whitespace-nowrap rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:inline-flex"
          >
            {settings.navCtaText || 'خرید اشتراک'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] md:hidden"
            aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Subtle security shield icon in the top-left corner */}
          <button
            type="button"
            onClick={onOpenSecurityModal}
            aria-label="گواهی امنیت اتصال"
            data-testid="corner-security-shield"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-all duration-200 hover:bg-slate-200/60 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
          >
            <ShieldCheck className="h-[19px] w-[19px]" strokeWidth={1.85} />
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
            aria-label="منوی موبایل"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onScrollToPlans();
                }}
                className="mt-2 w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                {settings.navCtaText || 'خرید اشتراک'}
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
