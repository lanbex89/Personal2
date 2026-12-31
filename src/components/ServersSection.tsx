import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Server } from 'lucide-react';
import { formatNumberFa } from '../lib/pricing.ts';
import type { ServerLocation } from '../types.ts';

interface ServersSectionProps {
  servers: ServerLocation[];
  sectionTitle: string;
  sectionSubtitle: string;
}

const DATACENTER_IMAGE = '/src/assets/images/server_datacenter_1798673047479.jpg';

export function ServersSection({ servers, sectionTitle, sectionSubtitle }: ServersSectionProps) {
  const [selectedProtocol, setSelectedProtocol] = useState<string>('همه');
  const [imgError, setImgError] = useState(false);

  const protocols = useMemo(() => {
    const set = new Set<string>();
    servers.forEach((s) => s.protocols.forEach((p) => set.add(p)));
    return ['همه', ...Array.from(set)];
  }, [servers]);

  const filtered = useMemo(() => {
    if (selectedProtocol === 'همه') return servers;
    return servers.filter((s) => s.protocols.includes(selectedProtocol));
  }, [servers, selectedProtocol]);

  return (
    <section
      id="servers"
      className="scroll-mt-24 border-t border-slate-200/80 bg-[#F8FAFC] py-20 transition-colors duration-300 lg:py-24 dark:border-slate-800/80 dark:bg-[#060A14]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial visual side */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="flex min-w-0 flex-col lg:col-span-5"
          >
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {sectionTitle || 'سرورها و لوکیشن‌های فعال'}
            </h2>
            {sectionSubtitle && (
              <p className="mt-2.5 text-sm leading-7 text-slate-600 dark:text-slate-400">
                {sectionSubtitle}
              </p>
            )}
            <div className="group mt-6 flex-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0F172A] shadow-lg shadow-slate-900/5 dark:border-slate-800 dark:shadow-blue-950/30">
              {!imgError ? (
                <img
                  src={DATACENTER_IMAGE}
                  alt="راهروی سرورهای اختصاصی با استاندارد امنیتی بالا"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full min-h-[260px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div className="flex h-full min-h-[260px] w-full items-center justify-center bg-slate-900 text-slate-400">
                  <Server className="h-10 w-10" />
                </div>
              )}
            </div>
          </motion.div>

          {/* Filterable server table */}
          <div className="flex min-w-0 flex-col lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center gap-1.5" role="group" aria-label="فیلتر پروتکل">
              {protocols.map((proto) => {
                const active = selectedProtocol === proto;
                return (
                  <button
                    key={proto}
                    type="button"
                    onClick={() => setSelectedProtocol(proto)}
                    className={`relative shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="server-protocol-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#0F172A] dark:bg-blue-600"
                      />
                    )}
                    <span className="relative z-10">{proto}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0E1525]">
              {filtered.length === 0 ? (
                <div className="px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                  سروری با این پروتکل یافت نشد.
                </div>
              ) : (
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[540px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                        <th className="px-5 py-3.5">کشور و شهر</th>
                        <th className="px-4 py-3.5">پروتکل‌ها</th>
                        <th className="whitespace-nowrap px-4 py-3.5 text-left">پینگ</th>
                        <th className="whitespace-nowrap px-5 py-3.5 text-left">بار سرور</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {filtered.map((srv, idx) => {
                          const pingDotColor =
                            srv.pingMs < 60
                              ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                              : srv.pingMs < 90
                                ? 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.65)]'
                                : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)]';

                          return (
                            <motion.tr
                              key={srv.id}
                              layout
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{
                                duration: 0.22,
                                delay: idx * 0.03,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/45"
                            >
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <span className="text-xl" aria-hidden="true">
                                    {srv.flag}
                                  </span>
                                  <div>
                                    <div className="whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100">
                                      {srv.country}، {srv.city}
                                    </div>
                                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                      {srv.note || srv.code}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                                {srv.protocols.join(' · ')}
                              </td>
                              <td
                                dir="ltr"
                                className="whitespace-nowrap px-4 py-4 text-left font-mono text-xs font-medium tabular-nums text-slate-800 dark:text-slate-200"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <span className={`h-1.5 w-1.5 rounded-full ${pingDotColor}`} />
                                  <span>{srv.pingMs} ms</span>
                                </span>
                              </td>
                              <td className="px-5 py-4">
                                <div className="flex items-center justify-end gap-2.5">
                                  <span className="tabular-nums text-xs text-slate-600 dark:text-slate-300">
                                    {formatNumberFa(srv.loadPercent)}٪
                                  </span>
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                                    <motion.div
                                      initial={{ scaleX: 0 }}
                                      whileInView={{
                                        scaleX: Math.min(1, Math.max(0.05, srv.loadPercent / 100)),
                                      }}
                                      viewport={{ once: true }}
                                      transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                                      style={{ transformOrigin: 'right center' }}
                                      className={`h-full w-full rounded-full ${
                                        srv.loadPercent >= 75
                                          ? 'bg-amber-500'
                                          : 'bg-[#1D4ED8] dark:bg-sky-400'
                                      }`}
                                    />
                                  </div>
                                </div>
                              </td>
                            </motion.tr>
                          );
                        })}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
