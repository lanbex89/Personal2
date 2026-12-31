import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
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
    <section id="top" className="relative overflow-hidden bg-[#F8FAFC] pt-10 pb-16 lg:pt-14 lg:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex min-w-0 flex-col justify-center lg:col-span-6"
          >
            {settings.heroEyebrow && (
              <p className="mb-3 text-xs font-medium leading-6 tracking-wide text-slate-500">
                {settings.heroEyebrow}
              </p>
            )}
            <h1
              className="text-[1.75rem] font-extrabold leading-[1.32] tracking-tight text-slate-900 sm:text-4xl lg:text-[2.85rem]"
              style={{ textWrap: 'balance' }}
            >
              {settings.heroTitle}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-600 sm:text-[1.06rem]">
              {settings.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onScrollToPlans}
                className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <span>{settings.heroCtaText}</span>
                <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-1" />
              </button>

              {useTelegramSecondary ? (
                <a
                  href={supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                >
                  <Send className="h-4 w-4" />
                  <span>{settings.heroSecondaryCta || 'پشتیبانی در تلگرام'}</span>
                </a>
              ) : (
                <a
                  href="#track"
                  className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900"
                >
                  {settings.heroSecondaryCta}
                </a>
              )}
            </div>
          </motion.div>

          {/* Editorial Artwork Column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative h-full min-h-[290px] overflow-hidden rounded-2xl bg-[#0B1220] lg:min-h-[390px]">
              {!imgError ? (
                <img
                  src={heroSrc}
                  alt={`معماری مسیر رمزنگاری‌شده ${settings.brandName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1220] p-8 text-slate-300">
                  <Globe2 className="h-12 w-12 text-sky-400/80" />
                  <span className="text-sm font-medium">مسیر رمزنگاری‌شده بین‌المللی</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220]/75 via-[#0B1220]/10 to-transparent" />
              {settings.heroBadgeText && (
                <div className="absolute right-5 bottom-5 left-5 flex items-center justify-between gap-4 text-white">
                  <div className="flex items-center gap-2.5 text-xs text-slate-200">
                    <Lock className="h-4 w-4 shrink-0 text-sky-300" />
                    <span>{settings.heroBadgeText}</span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Full-width 4-column metric strip directly below split hero */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 grid grid-cols-2 divide-x divide-x-reverse divide-slate-200 border-y border-slate-200 bg-white/70 sm:grid-cols-4"
        >
          {metrics.map((m) => (
            <div key={m.label} className="px-5 py-6 text-center sm:px-6 sm:text-right">
              <div className="tabular-nums text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.65rem]">
                {m.value}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-500">{m.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
