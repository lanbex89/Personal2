import { Send } from 'lucide-react';
import { buildTelegramUrl, extractTelegramHandle } from '../lib/pricing.ts';
import { BrandLogo } from './BrandLogo.tsx';
import type { SiteSettings } from '../types.ts';

interface FooterProps {
  settings: SiteSettings;
}

export function Footer({ settings }: FooterProps) {
  const supportUrl = buildTelegramUrl(settings.supportTelegramId || settings.supportTelegram);
  const purchaseUrl = buildTelegramUrl(settings.purchaseTelegramId || settings.supportTelegramId);
  const supportHandle = extractTelegramHandle(settings.supportTelegramId || settings.supportTelegram);
  const purchaseHandle = extractTelegramHandle(settings.purchaseTelegramId || '');
  const showSeparatePurchase = Boolean(purchaseUrl && purchaseHandle && purchaseHandle !== supportHandle);

  return (
    <footer className="border-t border-zinc-200 bg-[#0A0A0E] text-zinc-300 transition-colors duration-300 dark:border-zinc-800/80 dark:bg-[#050507]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 text-xl font-extrabold tracking-tight text-white">
              <BrandLogo className="h-10 w-10" alt={`لوگوی ${settings.brandName}`} />
              <bdi>{settings.brandName}</bdi>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-zinc-400">
              {settings.footerSummary}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-white">دسترسی سریع</h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <a href="#plans" className="inline-block transition-all hover:-translate-x-0.5 hover:text-white">
                  تعرفه‌ها
                </a>
              </li>
              <li>
                <a href="#servers" className="inline-block transition-all hover:-translate-x-0.5 hover:text-white">
                  سرورها
                </a>
              </li>
              <li>
                <a href="#guides" className="inline-block transition-all hover:-translate-x-0.5 hover:text-white">
                  آموزش اتصال
                </a>
              </li>
              <li>
                <a href="#track" className="inline-block transition-all hover:-translate-x-0.5 hover:text-white">
                  پیگیری سفارش
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-white">خرید و پشتیبانی</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-zinc-400">
              {settings.workingHours && <li>{settings.workingHours}</li>}
              {settings.supportPhone && (
                <li dir="ltr" className="text-right tabular-nums">
                  {settings.supportPhone}
                </li>
              )}
              {settings.supportEmail && (
                <li dir="ltr" className="text-right">
                  {settings.supportEmail}
                </li>
              )}
              {supportUrl && (
                <li>
                  <a
                    href={supportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-red-400 transition-colors hover:text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      پشتیبانی تلگرام {supportHandle ? <bdi>@{supportHandle}</bdi> : ''}
                    </span>
                  </a>
                </li>
              )}
              {showSeparatePurchase && (
                <li>
                  <a
                    href={purchaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-red-400 transition-colors hover:text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      خرید و سفارش <bdi>@{purchaseHandle}</bdi>
                    </span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:flex-row">
          <span>{settings.footerCopyright || `© ۱۴۰۵ ${settings.brandName}. تمامی حقوق محفوظ است.`}</span>
          <span>{settings.footerTagline || 'ارتباط امن با رمزنگاری استاندارد'}</span>
        </div>
      </div>
    </footer>
  );
}
