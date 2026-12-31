import { useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import type { SiteSettings } from '../types.ts';

interface NavbarProps {
  settings: SiteSettings;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSecurityModal: () => void;
  onScrollToPlans: () => void;
}

export function Navbar({
  settings,
  isDark,
  onToggleTheme,
  onOpenSecurityModal,
  onScrollToPlans,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const navItems = [
    { href: '#plans', label: 'تعرفه‌ها' },
    { href: '#servers', label: 'سرورها' },
    { href: '#guides', label: 'آموزش اتصال' },
    { href: '#track', label: 'پیگیری سفارش' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#F8FAFC]/88 backdrop-blur-md transition-colors duration-300 dark:border-slate-800/80 dark:bg-[#060A14]/88">
      {/* Slim optional announcement strip managed from panel */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="w-full overflow-hidden bg-[#0F172A] text-slate-100 dark:bg-gradient-to-l dark:from-[#0B1120] dark:via-[#111E38] dark:to-[#0B1120]">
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
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1 (Right in RTL): single-line brand wordmark */}
        <a
          href="#top"
          className="shrink-0 whitespace-nowrap text-xl font-extrabold tracking-tight text-slate-900 transition-colors hover:text-[#1D4ED8] dark:text-white dark:hover:text-sky-400"
        >
          <bdi>{settings.brandName}</bdi>
        </a>

        {/* Zone 2 (Center): clean text navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="منوی اصلی">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative shrink-0 whitespace-nowrap py-1 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              {item.label}
              <span className="absolute right-0 bottom-0 left-0 h-0.5 origin-right scale-x-0 rounded-full bg-[#1D4ED8] transition-transform duration-200 group-hover:scale-x-100 dark:bg-sky-400" />
            </a>
          ))}
        </nav>

        {/* Zone 3 (Physical top-left corner in RTL): primary CTA + theme toggle + quiet ShieldCheck */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onScrollToPlans}
            className="btn-sheen hidden shrink-0 whitespace-nowrap rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:inline-flex dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {settings.navCtaText || 'خرید اشتراک'}
          </button>

          {/* Animated Dark/Light Mode toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            data-testid="theme-toggle"
            aria-label={isDark ? 'تغییر به حالت روز' : 'تغییر به حالت شب'}
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white/80 text-slate-600 transition-colors duration-200 hover:border-slate-300 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/70 focus-visible:ring-offset-1 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-amber-300 dark:hover:border-slate-600 dark:hover:text-amber-200 dark:focus-visible:ring-sky-400/60 dark:focus-visible:ring-offset-[#060A14]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={{ rotate: -70, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 70, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex"
                >
                  <Sun className="h-[17px] w-[17px]" strokeWidth={2} />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ rotate: 70, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: -70, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex"
                >
                  <Moon className="h-[17px] w-[17px]" strokeWidth={2} />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] md:hidden dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Subtle security shield icon in the extreme top-left corner */}
          <button
            type="button"
            onClick={onOpenSecurityModal}
            aria-label="گواهی امنیت اتصال"
            data-testid="corner-security-shield"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-all duration-200 hover:bg-slate-200/60 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-sky-300"
          >
            <ShieldCheck className="h-[19px] w-[19px]" strokeWidth={1.85} />
          </button>
        </div>
      </div>

      {/* Slim animated scroll progress bar */}
      <motion.div
        style={{ scaleX: progressScaleX, transformOrigin: 'right center' }}
        className="pointer-events-none h-[2px] w-full bg-gradient-to-l from-[#1D4ED8] via-sky-500 to-cyan-400"
      />

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-[#0B1120]"
            aria-label="منوی موبایل"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white"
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
                className="mt-2 w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] dark:bg-blue-600 dark:hover:bg-blue-500"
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
