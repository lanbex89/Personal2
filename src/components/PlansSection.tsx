import { useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Layers } from 'lucide-react';
import {
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_MONTHS,
  computeSavingsPercent,
  formatNumberFa,
  formatToman,
} from '../lib/pricing.ts';
import type { BillingCycle, VpnPlan } from '../types.ts';

interface PlansSectionProps {
  plans: VpnPlan[];
  sectionTitle: string;
  sectionSubtitle: string;
  currencyLabel: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  onSelectPlan: (plan: VpnPlan, cycle: BillingCycle) => void;
}

const CYCLES: BillingCycle[] = ['monthly', 'quarterly', 'semiannual', 'annual'];

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function PlansSection({
  plans,
  sectionTitle,
  sectionSubtitle,
  currencyLabel,
  maintenanceMode,
  maintenanceMessage,
  onSelectPlan,
}: PlansSectionProps) {
  const [cycle, setCycle] = useState<BillingCycle>('quarterly');

  return (
    <section
      id="plans"
      className="scroll-mt-24 border-t border-slate-200/80 bg-white py-20 transition-colors duration-300 lg:py-24 dark:border-slate-800/80 dark:bg-[#0B1120]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl"
          >
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {sectionTitle || 'تعرفه‌های اشتراک'}
            </h2>
            {sectionSubtitle && (
              <p className="mt-2.5 text-sm leading-7 text-slate-600 sm:text-base dark:text-slate-400">
                {sectionSubtitle}
              </p>
            )}
          </motion.div>

          {/* Interactive segmented billing switcher with sliding highlight */}
          <div
            className="grid w-full grid-cols-4 items-center gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex sm:w-auto dark:border dark:border-slate-800 dark:bg-slate-900"
            role="tablist"
            aria-label="دوره پرداخت"
          >
            {CYCLES.map((item) => {
              const active = cycle === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCycle(item)}
                  className={`relative shrink-0 whitespace-nowrap rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors sm:px-4 ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="billing-cycle-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-blue-600"
                    />
                  )}
                  <span className="relative z-10">{BILLING_CYCLE_LABELS[item]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {maintenanceMode && (
          <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            {maintenanceMessage || 'ثبت سفارش جدید موقتاً متوقف شده است.'}
          </div>
        )}

        {plans.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <Layers className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              در حال حاضر تعرفه فعالی برای نمایش وجود ندارد.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 lg:grid-cols-3 lg:gap-7">
            {plans.map((plan, index) => {
              const months = BILLING_CYCLE_MONTHS[cycle];
              const price = plan.pricing[cycle];
              const monthlyEq = Math.round(price / months);
              const savings = computeSavingsPercent(plan, cycle);

              return (
                <motion.article
                  key={plan.id}
                  onMouseMove={handleSpotlightMove}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{
                    duration: 0.45,
                    delay: index * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -5 }}
                  className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border p-7 transition-shadow duration-300 ${
                    plan.featured
                      ? 'border-[#1D4ED8] bg-[#0F172A] text-white shadow-xl shadow-blue-950/15 hover:shadow-2xl hover:shadow-blue-900/25 dark:border-blue-500/80 dark:bg-gradient-to-b dark:from-[#0F1E3A] dark:to-[#0A1224] dark:shadow-blue-950/50'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-900 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Cursor-tracking spotlight glow */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${
                      plan.featured
                        ? '[background:radial-gradient(280px_circle_at_var(--mx,50%)_var(--my,50%),rgba(56,189,248,0.16),transparent_70%)]'
                        : '[background:radial-gradient(260px_circle_at_var(--mx,50%)_var(--my,50%),rgba(29,78,216,0.08),transparent_70%)] dark:[background:radial-gradient(260px_circle_at_var(--mx,50%)_var(--my,50%),rgba(56,189,248,0.1),transparent_70%)]'
                    }`}
                  />

                  <div className="relative z-10 flex h-full flex-col">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-xl font-bold">{plan.name}</h3>
                      {plan.highlightLabel && (
                        <span
                          className={`shrink-0 text-xs font-semibold ${
                            plan.featured
                              ? 'text-sky-300'
                              : 'text-[#1D4ED8] dark:text-sky-400'
                          }`}
                        >
                          {plan.highlightLabel}
                        </span>
                      )}
                    </div>

                    <p
                      className={`mt-2 min-h-[2.75rem] text-sm leading-6 ${
                        plan.featured ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {plan.tagline}
                    </p>

                    {/* Animated Price block */}
                    <div
                      className={`mt-6 border-y py-5 ${
                        plan.featured
                          ? 'border-slate-700/80'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={`${plan.id}-${cycle}`}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <div className="flex items-baseline gap-2">
                            <span className="tabular-nums text-3xl font-extrabold tracking-tight">
                              {formatNumberFa(price)}
                            </span>
                            <span
                              className={`text-sm font-medium ${
                                plan.featured
                                  ? 'text-slate-300'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {currencyLabel}
                            </span>
                          </div>
                          <div
                            className={`mt-2 flex flex-wrap items-center gap-2 text-xs tabular-nums ${
                              plan.featured
                                ? 'text-slate-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <span>دوره {BILLING_CYCLE_LABELS[cycle]}</span>
                            {months > 1 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>ماهی {formatToman(monthlyEq, currencyLabel)}</span>
                              </>
                            )}
                            {savings > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    plan.featured
                                      ? 'text-emerald-300'
                                      : 'text-emerald-700 dark:text-emerald-400'
                                  }
                                >
                                  {formatNumberFa(savings)}٪ صرفه‌جویی
                                </span>
                              </>
                            )}
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    {/* Unboxed quiet metadata line */}
                    <div
                      className={`mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-6 ${
                        plan.featured ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span>
                        {plan.trafficGb === 0
                          ? 'ترافیک نامحدود'
                          : `${formatNumberFa(plan.trafficGb)} گیگابایت`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatNumberFa(plan.maxDevices)} کاربر همزمان</span>
                    </div>

                    <ul className="mt-5 flex-1 space-y-3">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm leading-6">
                          <Check
                            className={`mt-1 h-4 w-4 shrink-0 ${
                              plan.featured
                                ? 'text-sky-300'
                                : 'text-[#1D4ED8] dark:text-sky-400'
                            }`}
                          />
                          <span
                            className={
                              plan.featured
                                ? 'text-slate-200'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={maintenanceMode}
                      onClick={() => onSelectPlan(plan, cycle)}
                      className={`btn-sheen mt-8 w-full shrink-0 rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                        plan.featured
                          ? 'bg-white text-slate-900 hover:bg-sky-50 focus-visible:outline-white dark:bg-blue-500 dark:text-white dark:hover:bg-blue-400'
                          : 'bg-[#0F172A] text-white hover:bg-[#1D4ED8] focus-visible:outline-[#1D4ED8] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-blue-600'
                      }`}
                    >
                      انتخاب پلن {plan.name}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
