import type { BillingCycle, Coupon, QuoteResult, VpnPlan } from '../types.ts';

export const BILLING_CYCLE_MONTHS: Record<BillingCycle, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'ماهانه',
  quarterly: 'سه‌ماهه',
  semiannual: 'شش‌ماهه',
  annual: 'سالانه',
};

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

export function formatToman(amount: number, currency = 'تومان'): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `${new Intl.NumberFormat('fa-IR').format(safe)} ${currency}`;
}

export function formatNumberFa(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('fa-IR').format(safe);
}

export function computeSavingsPercent(plan: VpnPlan, cycle: BillingCycle): number {
  const months = BILLING_CYCLE_MONTHS[cycle];
  if (months <= 1 || plan.pricing.monthly <= 0) return 0;
  const fullPrice = plan.pricing.monthly * months;
  const cyclePrice = plan.pricing[cycle];
  if (cyclePrice >= fullPrice) return 0;
  return Math.round(((fullPrice - cyclePrice) / fullPrice) * 100);
}

export function validateCouponForSubtotal(
  coupon: Coupon | undefined,
  subtotal: number,
  nowDateIso: string,
): { valid: boolean; discount: number; error: string | null } {
  if (!coupon) {
    return { valid: false, discount: 0, error: 'کد تخفیف وارد شده معتبر نیست.' };
  }
  if (!coupon.active) {
    return { valid: false, discount: 0, error: 'این کد تخفیف غیرفعال شده است.' };
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, discount: 0, error: 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.' };
  }
  if (coupon.expiresAt && coupon.expiresAt < nowDateIso) {
    return { valid: false, discount: 0, error: 'مهلت استفاده از این کد تخفیف به پایان رسیده است.' };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      error: `حداقل مبلغ سفارش برای این کد ${formatToman(coupon.minOrderAmount)} است.`,
    };
  }

  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((subtotal * Math.min(100, Math.max(0, coupon.value))) / 100)
      : Math.max(0, Math.round(coupon.value));

  return {
    valid: true,
    discount: Math.min(subtotal, rawDiscount),
    error: null,
  };
}

export function calculateOrderQuote(params: {
  plan: VpnPlan;
  cycle: BillingCycle;
  extraDevices: number;
  extraDevicePriceMonthly: number;
  couponCode?: string;
  coupons: Coupon[];
  nowDateIso?: string;
}): QuoteResult {
  const { plan, cycle, extraDevicePriceMonthly, coupons } = params;
  const safeExtraDevices = Math.min(10, Math.max(0, Math.floor(params.extraDevices || 0)));
  const months = BILLING_CYCLE_MONTHS[cycle];
  const basePrice = Math.max(0, Math.round(plan.pricing[cycle]));
  const extraDeviceCost = safeExtraDevices * Math.max(0, Math.round(extraDevicePriceMonthly)) * months;
  const subtotal = basePrice + extraDeviceCost;

  const cleanCode = normalizeCouponCode(params.couponCode || '');
  let discountAmount = 0;
  let couponApplied: string | null = null;
  let couponError: string | null = null;

  if (cleanCode.length > 0) {
    const matched = coupons.find((c) => normalizeCouponCode(c.code) === cleanCode);
    const today = params.nowDateIso || new Date().toISOString().slice(0, 10);
    const result = validateCouponForSubtotal(matched, subtotal, today);
    if (result.valid && matched) {
      discountAmount = result.discount;
      couponApplied = normalizeCouponCode(matched.code);
    } else {
      couponError = result.error;
    }
  }

  const totalAmount = Math.max(0, subtotal - discountAmount);
  const monthlyEquivalent = Math.round(basePrice / months);
  const savingsPercent = computeSavingsPercent(plan, cycle);

  return {
    subtotal,
    extraDeviceCost,
    discountAmount,
    totalAmount,
    couponApplied,
    couponError,
    monthlyEquivalent,
    savingsPercent,
  };
}

export function isSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

export function extractTelegramHandle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withoutProtocol = trimmed
    .replace(/^https?:\/\/(www\.)?(t\.me|telegram\.me)\//i, '')
    .replace(/^(t\.me|telegram\.me)\//i, '')
    .replace(/^@+/, '')
    .split(/[/?#]/)[0]
    .trim();
  return /^[a-zA-Z0-9_]{3,64}$/.test(withoutProtocol) ? withoutProtocol : '';
}

export function buildTelegramUrl(idOrUrl: string, message?: string): string {
  const handle = extractTelegramHandle(idOrUrl);
  if (!handle) {
    const trimmed = idOrUrl.trim();
    if (trimmed && isSafeUrl(trimmed) && /^https?:\/\/(www\.)?(t\.me|telegram\.me)\//i.test(trimmed)) {
      if (!message) return trimmed;
      const sep = trimmed.includes('?') ? '&' : '?';
      return `${trimmed}${sep}text=${encodeURIComponent(message)}`;
    }
    return '';
  }
  const base = `https://t.me/${handle}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function buildTelegramOrderMessage(params: {
  brandName: string;
  prefix?: string;
  planName: string;
  cycle: BillingCycle;
  trafficGb: number;
  baseDevices: number;
  extraDevices: number;
  couponCode?: string | null;
  totalAmount: number;
  currencyLabel: string;
  customerName?: string;
}): string {
  const header = params.prefix?.trim() || `سلام، قصد خرید اشتراک از ${params.brandName} را دارم:`;
  const lines = [
    header,
    `پلن: ${params.planName}`,
    `دوره: ${BILLING_CYCLE_LABELS[params.cycle]}`,
    `حجم: ${params.trafficGb === 0 ? 'نامحدود' : `${formatNumberFa(params.trafficGb)} گیگابایت`}`,
    `تعداد دستگاه: ${formatNumberFa(params.baseDevices + Math.max(0, params.extraDevices))}${
      params.extraDevices > 0 ? ` (${formatNumberFa(params.extraDevices)} کاربر اضافی)` : ''
    }`,
  ];
  if (params.couponCode) {
    lines.push(`کد تخفیف: ${params.couponCode}`);
  }
  lines.push(`مبلغ قابل پرداخت: ${formatToman(params.totalAmount, params.currencyLabel)}`);
  if (params.customerName?.trim()) {
    lines.push(`نام: ${params.customerName.trim()}`);
  }
  return lines.join('\n');
}

export function computeDashboardStats(orders: Array<{ status: string; totalAmount: number; createdAt: string }>) {
  const approved = orders.filter((o) => o.status === 'approved');
  const pending = orders.filter((o) => o.status === 'pending');
  const rejected = orders.filter((o) => o.status === 'rejected');
  const totalRevenue = approved.reduce((sum, o) => sum + Math.max(0, o.totalAmount), 0);
  const pendingValue = pending.reduce((sum, o) => sum + Math.max(0, o.totalAmount), 0);

  return {
    totalRevenue,
    pendingValue,
    approvedCount: approved.length,
    pendingCount: pending.length,
    rejectedCount: rejected.length,
    totalOrders: orders.length,
  };
}
