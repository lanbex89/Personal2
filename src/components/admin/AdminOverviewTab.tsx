import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Clock, Package, Tag } from 'lucide-react';
import { BILLING_CYCLE_LABELS, computeDashboardStats, formatNumberFa, formatToman } from '../../lib/pricing.ts';
import type { AdminDashboardData } from '../../types.ts';

interface AdminOverviewTabProps {
  data: AdminDashboardData;
  onNavigateTab: (tab: string) => void;
}

export function AdminOverviewTab({ data, onNavigateTab }: AdminOverviewTabProps) {
  const stats = useMemo(() => computeDashboardStats(data.orders), [data.orders]);
  const currency = data.settings.currencyLabel;

  const revenueByPlan = useMemo(() => {
    const map = new Map<string, number>();
    data.orders
      .filter((o) => o.status === 'approved')
      .forEach((o) => {
        map.set(o.planName, (map.get(o.planName) || 0) + o.totalAmount);
      });
    const rows = Array.from(map.entries()).map(([name, revenue]) => ({ name, revenue }));
    const maxRev = Math.max(1, ...rows.map((r) => r.revenue));
    return rows.map((r) => ({ ...r, ratio: r.revenue / maxRev }));
  }, [data.orders]);

  const activeCoupons = data.coupons.filter((c) => c.active).length;
  const activeServers = data.servers.filter((s) => s.active).length;
  const recentOrders = data.orders.slice(0, 5);

  const kpis = [
    {
      label: 'درآمد تایید شده',
      value: formatToman(stats.totalRevenue, currency),
      sub: `${formatNumberFa(stats.approvedCount)} سفارش موفق`,
      icon: CheckCircle2,
    },
    {
      label: 'در انتظار تایید',
      value: formatNumberFa(stats.pendingCount),
      sub: formatToman(stats.pendingValue, currency),
      icon: Clock,
    },
    {
      label: 'تعرفه‌های فعال',
      value: formatNumberFa(data.plans.filter((p) => p.active).length),
      sub: `از مجموع ${formatNumberFa(data.plans.length)} پلن`,
      icon: Package,
    },
    {
      label: 'تخفیف‌ها و سرورها',
      value: `${formatNumberFa(activeCoupons)} کد · ${formatNumberFa(activeServers)} سرور`,
      sub: 'فعال در فروشگاه',
      icon: Tag,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">{kpi.label}</span>
                <Icon className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3 tabular-nums text-xl font-bold text-slate-900">{kpi.value}</div>
              <div className="mt-1 tabular-nums text-xs text-slate-500">{kpi.sub}</div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Revenue by plan chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">درآمد به تفکیک تعرفه</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('plans')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              <span>ویرایش قیمت‌ها</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
          {revenueByPlan.length === 0 ? (
            <p className="mt-8 text-center text-xs text-slate-500">هنوز فروش تاییدشده‌ای ثبت نشده است.</p>
          ) : (
            <div className="mt-6 space-y-5">
              {revenueByPlan.map((row) => (
                <div key={row.name}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{row.name}</span>
                    <span className="tabular-nums text-slate-600">{formatToman(row.revenue, currency)}</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: Math.max(0.06, row.ratio) }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'right center' }}
                      className="h-full w-full rounded-full bg-[#1D4ED8]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent orders */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">آخرین سفارش‌ها</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              <span>مدیریت همه</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p className="mt-8 text-center text-xs text-slate-500">سفارشی ثبت نشده است.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 font-medium">کد</th>
                    <th className="py-2.5 font-medium">مشتری</th>
                    <th className="py-2.5 font-medium">پلن</th>
                    <th className="py-2.5 font-medium text-left">مبلغ</th>
                    <th className="py-2.5 font-medium text-left">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="py-3 font-mono font-semibold text-slate-900">{o.code}</td>
                      <td className="py-3 text-slate-700">{o.customerName}</td>
                      <td className="py-3 text-slate-600">
                        {o.planName} · {BILLING_CYCLE_LABELS[o.billingCycle]}
                      </td>
                      <td className="py-3 text-left tabular-nums font-medium text-slate-900">
                        {formatToman(o.totalAmount, currency)}
                      </td>
                      <td className="py-3 text-left">
                        <span
                          className={`font-semibold ${
                            o.status === 'approved'
                              ? 'text-emerald-700'
                              : o.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {o.status === 'approved'
                            ? 'تایید شده'
                            : o.status === 'rejected'
                              ? 'رد شده'
                              : 'در انتظار'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
