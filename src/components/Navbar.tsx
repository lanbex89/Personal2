import { useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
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
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#F8F8FA]/88 backdrop-blur-md transition-colors duration-300 dark:border-zinc-800/80 dark:bg-[#070709]/88">
      {/* Slim optional announcement strip managed from panel */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="w-full overflow-hidden bg-[#0D0D12] text-zinc-100 dark:bg-gradient-to-l dark:from-[#120709] dark:via-[#26090E] dark:to-[#120709]">
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-1.5 text-xs">
            <span className="min-w-0 truncate">{settings.announcementText}</span>
            {settings.announcementLinkText && (
              <a
                href="#plans"
                className="shrink-0 whitespace-nowrap font-medium text-red-400 underline decoration-red-400/45 underline-offset-4 transition-colors hover:text-white"
              >
                {settings.announcementLinkText}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Strict 3-zone bar; in RTL the last element sits at the physical top-left corner */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1 (Right in RTL): Official logo + single-line brand wordmark */}
        <a
          href="#top"
          className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-zinc-900 transition-colors hover:text-red-600 dark:text-white dark:hover:text-red-400"
        >
          <span className="relative flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105">
            <BrandLogo className="h-9 w-9" alt={`لوگوی ${settings.brandName}`} />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-0.5 rounded-[24%] bg-red-500/0 blur-sm transition-colors duration-300 group-hover:bg-red-500/30"
            />
          </span>
          <bdi>{settings.brandName}</bdi>
        </a>

        {/* Zone 2 (Center): clean text navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="منوی اصلی">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative shrink-0 whitespace-nowrap py-1 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              {item.label}
              <span className="absolute right-0 bottom-0 left-0 h-0.5 origin-right scale-x-0 rounded-full bg-red-600 transition-transform duration-200 group-hover:scale-x-100 dark:bg-red-500" />
            </a>
          ))}
        </nav>

        {/* Zone 3 (Physical top-left corner in RTL): primary CTA + theme toggle + quiet ShieldCheck */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onScrollToPlans}
            className="btn-sheen hidden shrink-0 whitespace-nowrap rounded-lg bg-[#0F0F14] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 sm:inline-flex dark:bg-red-600 dark:hover:bg-red-500"
          >
            {settings.navCtaText || 'خرید اشتراک'}
          </button>

          {/* Animated Dark/Light Mode toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            data-testid="theme-toggle"
            aria-label={isDark ? 'تغییر به حالت روز' : 'تغییر به حالت شب'}
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200/80 bg-white/80 text-zinc-600 transition-colors duration-200 hover:border-zinc-300 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/70 focus-visible:ring-offset-1 dark:border-zinc-700/80 dark:bg-zinc-900/80 dark:text-amber-300 dark:hover:border-zinc-600 dark:hover:text-amber-200 dark:focus-visible:ring-red-500/60 dark:focus-visible:ring-offset-[#070709]"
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-zinc-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 md:hidden dark:text-zinc-200 dark:hover:bg-zinc-800"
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
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-all duration-200 hover:bg-zinc-200/60 hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-red-400"
          >
            <ShieldCheck className="h-[19px] w-[19px]" strokeWidth={1.85} />
          </button>
        </div>
      </div>

      {/* Slim animated crimson-silver scroll progress bar */}
      <motion.div
        style={{ scaleX: progressScaleX, transformOrigin: 'right center' }}
        className="pointer-events-none h-[2px] w-full bg-gradient-to-l from-red-600 via-red-400 to-zinc-300"
      />

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-zinc-200 bg-white px-4 py-4 md:hidden dark:border-zinc-800 dark:bg-[#0D0D12]"
            aria-label="منوی موبایل"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800/80 dark:hover:text-white"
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
                className="mt-2 w-full rounded-lg bg-[#0F0F14] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500"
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
