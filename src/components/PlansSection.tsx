import { useState } from 'react';
import { motion } from 'framer-motion';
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
    <section id="plans" className="scroll-mt-24 border-t border-slate-200/80 bg-white py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {sectionTitle || 'تعرفه‌های اشتراک'}
            </h2>
            {sectionSubtitle && (
              <p className="mt-2.5 text-sm leading-7 text-slate-600 sm:text-base">
                {sectionSubtitle}
              </p>
            )}
          </div>

          {/* Interactive segmented billing switcher with sliding highlight */}
          <div
            className="grid w-full grid-cols-4 items-center gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex sm:w-auto"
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
                    active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="billing-cycle-indicator"
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{BILLING_CYCLE_LABELS[item]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {maintenanceMode && (
          <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            {maintenanceMessage || 'ثبت سفارش جدید موقتاً متوقف شده است.'}
          </div>
        )}

        {plans.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-16 text-center">
            <Layers className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-700">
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
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`flex h-full flex-col rounded-2xl border p-7 transition-transform duration-200 hover:-translate-y-0.5 ${
                    plan.featured
                      ? 'border-[#1D4ED8] bg-[#0F172A] text-white'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-900'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    {plan.highlightLabel && (
                      <span
                        className={`shrink-0 text-xs font-medium ${
                          plan.featured ? 'text-sky-300' : 'text-[#1D4ED8]'
                        }`}
                      >
                        {plan.highlightLabel}
                      </span>
                    )}
                  </div>

                  <p
                    className={`mt-2 min-h-[2.75rem] text-sm leading-6 ${
                      plan.featured ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {plan.tagline}
                  </p>

                  {/* Price block with tabular numerals */}
                  <div
                    className={`mt-6 border-y py-5 ${
                      plan.featured ? 'border-slate-700/80' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="tabular-nums text-3xl font-extrabold tracking-tight">
                        {formatNumberFa(price)}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          plan.featured ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {currencyLabel}
                      </span>
                    </div>
                    <div
                      className={`mt-2 flex flex-wrap items-center gap-2 text-xs tabular-nums ${
                        plan.featured ? 'text-slate-400' : 'text-slate-500'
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
                          <span className={plan.featured ? 'text-emerald-300' : 'text-emerald-700'}>
                            {formatNumberFa(savings)}٪ صرفه‌جویی
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Unboxed quiet metadata line */}
                  <div
                    className={`mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-6 ${
                      plan.featured ? 'text-slate-300' : 'text-slate-600'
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
                            plan.featured ? 'text-sky-300' : 'text-[#1D4ED8]'
                          }`}
                        />
                        <span className={plan.featured ? 'text-slate-200' : 'text-slate-700'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={maintenanceMode}
                    onClick={() => onSelectPlan(plan, cycle)}
                    className={`mt-8 w-full shrink-0 rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                      plan.featured
                        ? 'bg-white text-slate-900 hover:bg-sky-50 focus-visible:outline-white'
                        : 'bg-[#0F172A] text-white hover:bg-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
                    }`}
                  >
                    انتخاب پلن {plan.name}
                  </button>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
