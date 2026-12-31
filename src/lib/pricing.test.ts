import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTelegramOrderMessage,
  buildTelegramUrl,
  calculateOrderQuote,
  computeDashboardStats,
  computeSavingsPercent,
  extractTelegramHandle,
  isSafeUrl,
  normalizeCouponCode,
} from './pricing.ts';
import type { Coupon, VpnPlan } from '../types.ts';

const samplePlan: VpnPlan = {
  id: 'pro',
  name: 'پرو',
  tagline: 'مناسب استفاده روزمره و استریم',
  trafficGb: 120,
  maxDevices: 3,
  protocols: ['VLESS Reality', 'WireGuard'],
  features: ['سرعت نامحدود'],
  pricing: {
    monthly: 180000,
    quarterly: 486000,
    semiannual: 918000,
    annual: 1620000,
  },
  featured: true,
  highlightLabel: 'پرفروش‌ترین',
  active: true,
  sortOrder: 1,
};

const sampleCoupons: Coupon[] = [
  {
    id: 'c1',
    code: 'WELCOME15',
    type: 'percent',
    value: 15,
    maxUses: 100,
    usedCount: 5,
    minOrderAmount: 100000,
    active: true,
    expiresAt: '2027-12-31',
    description: 'تخفیف خوشامدگویی',
  },
  {
    id: 'c2',
    code: 'FLAT50',
    type: 'fixed',
    value: 50000,
    maxUses: 5,
    usedCount: 5,
    minOrderAmount: 0,
    active: true,
    expiresAt: '',
    description: 'تکمیل ظرفیت',
  },
  {
    id: 'c3',
    code: 'OLD20',
    type: 'percent',
    value: 20,
    maxUses: 0,
    usedCount: 0,
    minOrderAmount: 0,
    active: true,
    expiresAt: '2025-01-01',
    description: 'منقضی شده',
  },
];

test('computes savings percentage for multi-month billing cycles', () => {
  assert.equal(computeSavingsPercent(samplePlan, 'monthly'), 0);
  assert.equal(computeSavingsPercent(samplePlan, 'quarterly'), 10);
  assert.equal(computeSavingsPercent(samplePlan, 'semiannual'), 15);
  assert.equal(computeSavingsPercent(samplePlan, 'annual'), 25);
});

test('calculates quote with extra devices and percentage coupon', () => {
  const quote = calculateOrderQuote({
    plan: samplePlan,
    cycle: 'quarterly',
    extraDevices: 2,
    extraDevicePriceMonthly: 35000,
    couponCode: ' welcome15 ',
    coupons: sampleCoupons,
    nowDateIso: '2026-12-30',
  });
  // extra = 2 * 35000 * 3 = 210000; subtotal = 486000 + 210000 = 696000
  // discount 15% = 104400; total = 591600
  assert.equal(quote.extraDeviceCost, 210000);
  assert.equal(quote.subtotal, 696000);
  assert.equal(quote.discountAmount, 104400);
  assert.equal(quote.totalAmount, 591600);
  assert.equal(quote.couponApplied, 'WELCOME15');
  assert.equal(quote.couponError, null);
});

test('rejects exhausted and expired coupons cleanly', () => {
  const exhausted = calculateOrderQuote({
    plan: samplePlan,
    cycle: 'monthly',
    extraDevices: 0,
    extraDevicePriceMonthly: 35000,
    couponCode: 'FLAT50',
    coupons: sampleCoupons,
    nowDateIso: '2026-12-30',
  });
  assert.equal(exhausted.discountAmount, 0);
  assert.equal(exhausted.couponApplied, null);
  assert.ok(exhausted.couponError?.includes('ظرفیت'));

  const expired = calculateOrderQuote({
    plan: samplePlan,
    cycle: 'monthly',
    extraDevices: 0,
    extraDevicePriceMonthly: 35000,
    couponCode: 'OLD20',
    coupons: sampleCoupons,
    nowDateIso: '2026-12-30',
  });
  assert.equal(expired.discountAmount, 0);
  assert.ok(expired.couponError?.includes('مهلت'));
});

test('clamps extra devices between 0 and 10 and normalizes coupon code', () => {
  const quote = calculateOrderQuote({
    plan: samplePlan,
    cycle: 'monthly',
    extraDevices: 99,
    extraDevicePriceMonthly: 35000,
    coupons: sampleCoupons,
  });
  assert.equal(quote.extraDeviceCost, 350000);
  assert.equal(normalizeCouponCode('  vip-2026! '), 'VIP-2026');
});

test('validates URL safety against javascript and data schemes', () => {
  assert.equal(isSafeUrl('https://t.me/novanet_support'), true);
  assert.equal(isSafeUrl('http://example.com'), true);
  assert.equal(isSafeUrl('#plans'), true);
  assert.equal(isSafeUrl('mailto:info@novanet.ir'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('aggregates dashboard stats accurately by order status', () => {
  const stats = computeDashboardStats([
    { status: 'approved', totalAmount: 200000, createdAt: '2026-12-20T10:00:00Z' },
    { status: 'approved', totalAmount: 500000, createdAt: '2026-12-25T10:00:00Z' },
    { status: 'pending', totalAmount: 180000, createdAt: '2026-12-29T10:00:00Z' },
    { status: 'rejected', totalAmount: 150000, createdAt: '2026-12-18T10:00:00Z' },
  ]);
  assert.equal(stats.totalRevenue, 700000);
  assert.equal(stats.pendingValue, 180000);
  assert.equal(stats.approvedCount, 2);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.rejectedCount, 1);
  assert.equal(stats.totalOrders, 4);
});

test('normalizes Telegram handles and builds safe deep links', () => {
  assert.equal(extractTelegramHandle('@lanbex_support'), 'lanbex_support');
  assert.equal(extractTelegramHandle('https://t.me/lanbex_vpn?start=1'), 'lanbex_vpn');
  assert.equal(extractTelegramHandle('t.me/LanbexAdmin'), 'LanbexAdmin');
  assert.equal(extractTelegramHandle('javascript:alert(1)'), '');

  const link = buildTelegramUrl('@lanbex_support', 'سلام سفارش جدید');
  assert.ok(link.startsWith('https://t.me/lanbex_support?text='));
  assert.equal(buildTelegramUrl('javascript:alert(1)'), '');

  const msg = buildTelegramOrderMessage({
    brandName: 'Lanbex VPN',
    planName: 'حرفه‌ای',
    cycle: 'quarterly',
    trafficGb: 120,
    baseDevices: 3,
    extraDevices: 1,
    couponCode: 'WELCOME15',
    totalAmount: 500000,
    currencyLabel: 'تومان',
    customerName: 'علی',
  });
  assert.ok(msg.includes('Lanbex VPN'));
  assert.ok(msg.includes('حرفه‌ای'));
  assert.ok(msg.includes('سه‌ماهه'));
  assert.ok(msg.includes('WELCOME15'));
  assert.ok(msg.includes('علی'));
});
