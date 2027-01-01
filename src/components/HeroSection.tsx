import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowLeft, Globe2, Lock, Send } from 'lucide-react';
import { buildTelegramUrl, isSafeUrl } from '../lib/pricing.ts';
import { BRAND_LOGO_URL } from './BrandLogo.tsx';
import type { SiteSettings } from '../types.ts';

interface HeroSectionProps {
  settings: SiteSettings;
  onScrollToPlans: () => void;
}

const DEFAULT_HERO_IMAGE = '/src/assets/images/lanbex_hero_backdrop_1798727651746.jpg';

export function HeroSection({ settings, onScrollToPlans }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const copyParallaxY = useTransform(scrollYProgress, [0, 1], [0, -14]);

  // Interactive 3D perspective tilt for the official Lanbex VPN emblem stage
  const tiltXRaw = useMotionValue(0);
  const tiltYRaw = useMotionValue(0);
  const tiltX = useSpring(tiltXRaw, { stiffness: 180, damping: 20 });
  const tiltY = useSpring(tiltYRaw, { stiffness: 180, damping: 20 });

  function handleStageMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    tiltXRaw.set(-py * 12);
    tiltYRaw.set(px * 12);
  }

  function handleStageLeave() {
    tiltXRaw.set(0);
    tiltYRaw.set(0);
  }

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
      className="relative overflow-hidden bg-[#F8F8FA] pt-10 pb-16 transition-colors duration-300 lg:pt-14 lg:pb-24 dark:bg-[#070709]"
    >
      {/* Full-bleed atmospheric generated backdrop with scroll parallax */}
      {!imgError && (
        <motion.div
          style={{ y: bgParallaxY }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -top-10 -bottom-10 overflow-hidden"
        >
          <img
            src={heroSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover opacity-[0.12] transition-opacity duration-500 dark:opacity-[0.52]"
          />
          {/* Light mode editorial wash vs dark mode obsidian vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#F8F8FA]/80 via-[#F8F8FA]/72 to-[#F8F8FA] dark:from-[#070709]/65 dark:via-[#070709]/55 dark:to-[#070709]" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#F8F8FA]/92 via-[#F8F8FA]/55 to-transparent dark:from-[#070709]/88 dark:via-[#070709]/45 dark:to-transparent" />
        </motion.div>
      )}

      {/* Subtle architectural dot grid fading radially */}
      <div
        aria-hidden="true"
        className="hero-dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black_25%,transparent_85%)]"
      />

      {/* Ambient drifting crimson & silver aurora glows */}
      <div
        aria-hidden="true"
        className="animate-aurora pointer-events-none absolute -top-28 right-1/4 h-72 w-72 rounded-full bg-red-600/12 blur-[96px] dark:bg-red-600/24"
      />
      <div
        aria-hidden="true"
        className="animate-aurora-alt pointer-events-none absolute top-28 left-1/5 h-64 w-64 rounded-full bg-zinc-400/18 blur-[90px] dark:bg-rose-500/16"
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
                className="mb-3 flex items-center gap-2 text-xs font-medium leading-6 tracking-wide text-zinc-600 dark:text-red-300/90"
              >
                <span className="h-[1.5px] w-6 shrink-0 bg-red-600 dark:bg-red-500" />
                <span>{settings.heroEyebrow}</span>
              </motion.p>
            )}

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="text-[1.75rem] font-extrabold leading-[1.32] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.85rem] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              {settings.heroTitle}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 max-w-xl text-base leading-8 text-zinc-700 sm:text-[1.06rem] dark:text-zinc-300"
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
                className="btn-sheen group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition-colors duration-150 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:bg-red-600 dark:shadow-red-900/40 dark:hover:bg-red-500"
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
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-300 bg-white/90 px-5 py-3 text-sm font-medium text-zinc-800 backdrop-blur-sm transition-colors hover:border-red-600 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900/75 dark:text-zinc-200 dark:hover:border-red-500 dark:hover:text-red-300"
                >
                  <Send className="h-4 w-4" />
                  <span>{settings.heroSecondaryCta || 'پشتیبانی در تلگرام'}</span>
                </motion.a>
              ) : (
                <motion.a
                  href="#track"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-zinc-300 bg-white/90 px-5 py-3 text-sm font-medium text-zinc-800 backdrop-blur-sm transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900/75 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white"
                >
                  {settings.heroSecondaryCta}
                </motion.a>
              )}
            </motion.div>
          </motion.div>

          {/* Interactive 3D-Tilting Orbital Brand Emblem Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div
              onMouseMove={handleStageMove}
              onMouseLeave={handleStageLeave}
              style={{ perspective: 1000 }}
              className="group relative flex h-full min-h-[320px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200/80 bg-[#0A0A0D] shadow-2xl shadow-zinc-950/20 lg:min-h-[410px] dark:border-zinc-800/90 dark:shadow-red-950/35"
            >
              {/* Layered laser prism backdrop inside the showcase frame */}
              {!imgError && (
                <img
                  src={heroSrc}
                  alt={`معماری مسیر رمزنگاری‌شده ${settings.brandName}`}
                  referrerPolicy="no-referrer"
                  className="animate-ken-burns absolute inset-0 h-full w-full object-cover opacity-55"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/92 via-[#070709]/45 to-[#070709]/65" />

              {/* Subtle concentric orbital rings around the official Lanbex VPN logo */}
              <div
                aria-hidden="true"
                className="pointer-events-none relative flex items-center justify-center"
              >
                {/* Outer brushed silver & crimson spinning arc */}
                <div className="animate-orbit-spin absolute h-[290px] w-[290px] rounded-full border border-white/10 sm:h-[320px] sm:w-[320px]">
                  <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-red-500 shadow-[0_0_16px_rgba(239,68,68,0.95)]" />
                  <span className="absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-zinc-200 shadow-[0_0_10px_rgba(244,244,245,0.85)]" />
                </div>

                {/* Inner counter-rotating dashed security ring */}
                <div className="animate-orbit-spin-reverse absolute h-[230px] w-[230px] rounded-full border border-dashed border-red-500/35 sm:h-[258px] sm:w-[258px]" />

                {/* Soft crimson radial halo behind the logo */}
                <div className="absolute h-48 w-48 rounded-full bg-red-600/30 blur-[58px]" />

                {/* Interactive 3D tilting logo card */}
                <motion.div
                  style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' }}
                  className="image-glint relative z-10 h-44 w-44 overflow-hidden rounded-[22%] shadow-[0_24px_60px_-10px_rgba(220,38,38,0.45)] ring-1 ring-white/20 sm:h-52 sm:w-52"
                >
                  {!logoError ? (
                    <img
                      src={BRAND_LOGO_URL}
                      alt={`لوگوی رسمی ${settings.brandName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-950 text-zinc-200">
                      <Globe2 className="h-12 w-12 text-red-500" />
                      <span className="text-sm font-bold">{settings.brandName}</span>
                    </div>
                  )}
                </motion.div>
              </div>

              {/* Compact frosted bottom badge */}
              {settings.heroBadgeText && (
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute right-4 bottom-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-white shadow-lg shadow-black/50 backdrop-blur-md"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0 text-red-400" />
                  <span className="truncate text-xs font-medium text-zinc-100">{settings.heroBadgeText}</span>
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
          className="mt-12 grid grid-cols-2 divide-x divide-x-reverse divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white/85 backdrop-blur-sm sm:grid-cols-4 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/70"
        >
          {metrics.map((m, idx) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.28 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="group relative px-5 py-6 text-center transition-colors hover:bg-zinc-50/90 sm:px-6 sm:text-right dark:hover:bg-zinc-900/60"
            >
              <div className="tabular-nums text-2xl font-bold tracking-tight text-zinc-950 transition-colors group-hover:text-red-600 sm:text-[1.65rem] dark:text-white dark:group-hover:text-red-400">
                {m.value}
              </div>
              <div className="mt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{m.label}</div>
              <span className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-right scale-x-0 bg-gradient-to-l from-red-600 to-zinc-300 transition-transform duration-300 group-hover:scale-x-100" />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
