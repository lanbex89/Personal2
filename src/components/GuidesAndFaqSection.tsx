import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Download, Smartphone } from 'lucide-react';
import { formatNumberFa, isSafeUrl } from '../lib/pricing.ts';
import type { FaqItem, GuideItem } from '../types.ts';

interface GuidesAndFaqSectionProps {
  guides: GuideItem[];
  faqs: FaqItem[];
  guidesTitle: string;
  guidesSubtitle: string;
  faqTitle: string;
  faqSubtitle: string;
}

const MOBILE_IMAGE = '/src/assets/images/lanbex_mobile_shield_1798727652597.jpg';

export function GuidesAndFaqSection({
  guides,
  faqs,
  guidesTitle,
  guidesSubtitle,
  faqTitle,
  faqSubtitle,
}: GuidesAndFaqSectionProps) {
  const [activeGuideId, setActiveGuideId] = useState<string>(guides[0]?.id || '');
  const [openFaqId, setOpenFaqId] = useState<string>(faqs[0]?.id || '');
  const [imgError, setImgError] = useState(false);

  const selectedGuide = guides.find((g) => g.id === activeGuideId) || guides[0];

  return (
    <>
      {/* Setup Guides */}
      <section
        id="guides"
        className="scroll-mt-24 border-t border-zinc-200/80 bg-white py-20 transition-colors duration-300 lg:py-24 dark:border-zinc-800/80 dark:bg-[#0D0D12]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                {guidesTitle || 'آموزش اتصال روی تمام دستگاه‌ها'}
              </h2>
              {guidesSubtitle && (
                <p className="mt-2.5 text-sm leading-7 text-zinc-600 dark:text-zinc-400">
                  {guidesSubtitle}
                </p>
              )}
            </motion.div>
            {guides.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-100 p-1 dark:border dark:border-zinc-800 dark:bg-zinc-900"
                role="tablist"
              >
                {guides.map((guide) => {
                  const active = selectedGuide?.id === guide.id;
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveGuideId(guide.id)}
                      className={`relative shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'text-zinc-950 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="guide-platform-tab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-red-600"
                        />
                      )}
                      <span className="relative z-10">{guide.platform.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedGuide && (
            <div className="mt-10 grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-[#F8F8FA] p-7 lg:col-span-7 dark:border-zinc-800 dark:bg-[#13131A]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedGuide.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
                      <div>
                        <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                          {selectedGuide.platform}
                        </h3>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          نرم‌افزار پیشنهادی: {selectedGuide.appName}
                        </p>
                      </div>
                      {selectedGuide.appUrl && isSafeUrl(selectedGuide.appUrl) && (
                        <motion.a
                          href={selectedGuide.appUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-red-600 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-red-500 dark:hover:text-red-400"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>دریافت برنامه</span>
                        </motion.a>
                      )}
                    </div>

                    <ol className="mt-6 space-y-4">
                      {selectedGuide.steps.map((step, i) => (
                        <motion.li
                          key={`${selectedGuide.id}-${i}`}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.28,
                            delay: 0.05 + i * 0.06,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="flex items-start gap-3.5"
                        >
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-red-600/10 text-xs font-bold tabular-nums text-red-700 dark:bg-red-500/20 dark:text-red-300">
                            {formatNumberFa(i + 1)}
                          </span>
                          <span className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                            {step}
                          </span>
                        </motion.li>
                      ))}
                    </ol>
                  </motion.div>
                </AnimatePresence>
              </div>

              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="image-glint group overflow-hidden rounded-2xl border border-zinc-200/80 bg-[#0A0A0D] shadow-xl shadow-zinc-950/15 lg:col-span-5 dark:border-zinc-800 dark:shadow-red-950/25"
              >
                {!imgError ? (
                  <img
                    src={MOBILE_IMAGE}
                    alt="استفاده امن در موبایل و لپ‌تاپ"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full min-h-[260px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] items-center justify-center text-zinc-400">
                    <Smartphone className="h-10 w-10" />
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section
        id="faq"
        className="scroll-mt-24 border-t border-zinc-200/80 bg-[#F8F8FA] py-20 transition-colors duration-300 lg:py-24 dark:border-zinc-800/80 dark:bg-[#070709]"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
              {faqTitle || 'سوالات متداول'}
            </h2>
            {faqSubtitle && (
              <p className="mt-2.5 text-sm text-zinc-600 dark:text-zinc-400">{faqSubtitle}</p>
            )}
          </motion.div>

          <div className="mt-10 divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#111116]">
            {faqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="px-6 py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-right text-sm font-semibold text-zinc-950 transition-colors hover:text-red-600 sm:text-[0.95rem] dark:text-zinc-100 dark:hover:text-red-400"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-250 dark:text-zinc-400 ${
                        isOpen ? 'rotate-180 text-red-600 dark:text-red-400' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-sm leading-7 text-zinc-600 dark:text-zinc-300">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
