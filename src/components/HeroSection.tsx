import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, Globe2, Lock, Send } from 'lucide-react';
import { buildTelegramUrl, isSafeUrl } from '../lib/pricing.ts';
import type { SiteSettings } from '../types.ts';

interface HeroSectionProps {
  settings: SiteSettings;
  onScrollToPlans: () => void;
}

const DEFAULT_HERO_IMAGE = '/src/assets/images/hero_vpn_network_1798673047992.jpg';

export function HeroSection({ settings, onScrollToPlans }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const copyParallaxY = useTransform(scrollYProgress, [0, 1], [0, -14]);

  const heroSrc =
    settings.heroImageUrl && isSafeUrl(settings.heroImageUrl)
      ? settings.heroImageUrl
      : DEFAULT_HERO_IMAGE;

  useEffect(() => {
    setImgError(false);
  }, [heroSrc]);

  const supportUrl = buildTelegramUrl(settings.supportTelegramId || settings.supportTelegram);
  const useTelegramSecondary =
    Boolean(supportUrl) && (settings.purchaseMode === 'telegram' || settings.heroSecondaryCta.includes('تلگرام'));

  const metrics = [
    { label: 'پایداری شبکه', value: settings.statUptime },
    { label: 'کاربران فعال', value: settings.statActiveUsers },
    { label: 'میانگین تحویل', value: settings.statAvgDelivery },
    { label: 'لوکیشن‌های فعال', value: settings.statServerCount },
  ];

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative overflow-hidden bg-[#F8FAFC] pt-10 pb-16 transition-colors duration-300 lg:pt-14 lg:pb-24 dark:bg-[#060A14]"
    >
      {/* Subtle architectural dot grid fading radially */}
      <div
        aria-hidden="true"
        className="hero-dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black_25%,transparent_85%)]"
      />

      {/* Ambient drifting aurora glows */}
      <div
        aria-hidden="true"
        className="animate-aurora pointer-events-none absolute -top-28 right-1/4 h-72 w-72 rounded-full bg-blue-500/12 blur-[90px] dark:bg-blue-500/22"
      />
      <div
        aria-hidden="true"
        className="animate-aurora-alt pointer-events-none absolute top-24 left-1/5 h-64 w-64 rounded-full bg-cyan-400/10 blur-[88px] dark:bg-sky-400/18"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <motion.div
            style={{ y: copyParallaxY }}
            className="flex min-w-0 flex-col justify-center lg:col-span-6"
          >
            {settings.heroEyebrow && (
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="mb-3 flex items-center gap-2 text-xs font-medium leading-6 tracking-wide text-slate-500 dark:text-sky-300/80"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span>{settings.heroEyebrow}</span>
              </motion.p>
            )}

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="text-[1.75rem] font-extrabold leading-[1.32] tracking-tight text-slate-900 sm:text-4xl lg:text-[2.85rem] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              {settings.heroTitle}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 max-w-xl text-base leading-8 text-slate-600 sm:text-[1.06rem] dark:text-slate-300"
            >
              {settings.heroSubtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={onScrollToPlans}
                className="btn-sheen group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:bg-blue-600 dark:shadow-blue-900/40 dark:hover:bg-blue-500"
              >
                <span>{settings.heroCtaText}</span>
                <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
              </motion.button>

              {useTelegramSecondary ? (
                <motion.a
                  href={supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300"
                >
                  <Send className="h-4 w-4" />
                  <span>{settings.heroSecondaryCta || 'پشتیبانی در تلگرام'}</span>
                </motion.a>
              ) : (
                <motion.a
                  href="#track"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:text-white"
                >
                  {settings.heroSecondaryCta}
                </motion.a>
              )}
            </motion.div>
          </motion.div>

          {/* Editorial Artwork Column with scroll parallax & subtle floating badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="group relative h-full min-h-[290px] overflow-hidden rounded-2xl border border-slate-200/70 bg-[#0B1220] shadow-xl shadow-slate-900/10 lg:min-h-[395px] dark:border-slate-700/60 dark:shadow-blue-950/35">
              {!imgError ? (
                <motion.img
                  style={{ y: imageParallaxY }}
                  src={heroSrc}
                  alt={`معماری مسیر رمزنگاری‌شده ${settings.brandName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-[112%] -mt-[4%] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1220] p-8 text-slate-300">
                  <Globe2 className="h-12 w-12 text-sky-400/80" />
                  <span className="text-sm font-medium">مسیر رمزنگاری‌شده بین‌المللی</span>
                </div>
              )}

              {/* Subtle sweeping gradient overlay */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060A14]/82 via-[#0B1220]/12 to-transparent" />

              {settings.heroBadgeText && (
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute right-4 bottom-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/65 px-3.5 py-2 text-white shadow-lg shadow-slate-950/40 backdrop-blur-md"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                  <Lock className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  <span className="truncate text-xs font-medium text-slate-100">{settings.heroBadgeText}</span>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Full-width 4-column metric strip directly below split hero */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 grid grid-cols-2 divide-x divide-x-reverse divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm sm:grid-cols-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/55"
        >
          {metrics.map((m, idx) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.28 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="group relative px-5 py-6 text-center transition-colors hover:bg-slate-50/90 sm:px-6 sm:text-right dark:hover:bg-slate-800/45"
            >
              <div className="tabular-nums text-2xl font-bold tracking-tight text-slate-900 transition-colors group-hover:text-[#1D4ED8] sm:text-[1.65rem] dark:text-white dark:group-hover:text-sky-400">
                {m.value}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</div>
              <span className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-right scale-x-0 bg-gradient-to-l from-[#1D4ED8] to-sky-400 transition-transform duration-300 group-hover:scale-x-100" />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
