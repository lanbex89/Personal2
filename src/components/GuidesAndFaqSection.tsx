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

const MOBILE_IMAGE = '/src/assets/images/mobile_security_1798673049498.jpg';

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
      <section id="guides" className="scroll-mt-24 border-t border-slate-200/80 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {guidesTitle || 'آموزش اتصال روی تمام دستگاه‌ها'}
              </h2>
              {guidesSubtitle && (
                <p className="mt-2.5 text-sm leading-7 text-slate-600">{guidesSubtitle}</p>
              )}
            </div>
            {guides.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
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
                        active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="guide-platform-tab"
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute inset-0 rounded-lg bg-white shadow-sm"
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
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedGuide.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{selectedGuide.platform}</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          نرم‌افزار پیشنهادی: {selectedGuide.appName}
                        </p>
                      </div>
                      {selectedGuide.appUrl && isSafeUrl(selectedGuide.appUrl) && (
                        <a
                          href={selectedGuide.appUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>دریافت برنامه</span>
                        </a>
                      )}
                    </div>

                    <ol className="mt-6 space-y-4">
                      {selectedGuide.steps.map((step, i) => (
                        <li key={`${selectedGuide.id}-${i}`} className="flex items-start gap-3.5">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-200/80 text-xs font-bold tabular-nums text-slate-800">
                            {formatNumberFa(i + 1)}
                          </span>
                          <span className="text-sm leading-7 text-slate-700">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="overflow-hidden rounded-2xl bg-slate-900 lg:col-span-5">
                {!imgError ? (
                  <img
                    src={MOBILE_IMAGE}
                    alt="استفاده امن در موبایل و لپ‌تاپ"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full min-h-[250px] w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[250px] items-center justify-center text-slate-400">
                    <Smartphone className="h-10 w-10" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="scroll-mt-24 border-t border-slate-200/80 bg-[#F8FAFC] py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {faqTitle || 'سوالات متداول'}
            </h2>
            {faqSubtitle && <p className="mt-2.5 text-sm text-slate-600">{faqSubtitle}</p>}
          </div>

          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {faqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="px-6 py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-right text-sm font-semibold text-slate-900 transition-colors hover:text-[#1D4ED8] sm:text-[0.95rem]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#1D4ED8]' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden pb-5 text-sm leading-7 text-slate-600"
                      >
                        {item.answer}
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
