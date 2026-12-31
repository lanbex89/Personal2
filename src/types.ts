export type BillingCycle = 'monthly' | 'quarterly' | 'semiannual' | 'annual';

export type OrderStatus = 'pending' | 'approved' | 'rejected';

export type DiscountType = 'percent' | 'fixed';

export type PurchaseMode = 'telegram' | 'both' | 'form';

export interface PlanPricing {
  monthly: number;
  quarterly: number;
  semiannual: number;
  annual: number;
}

export interface VpnPlan {
  id: string;
  name: string;
  tagline: string;
  trafficGb: number; // 0 means unlimited
  maxDevices: number;
  protocols: string[];
  features: string[];
  pricing: PlanPricing;
  featured: boolean;
  highlightLabel: string;
  active: boolean;
  sortOrder: number;
}

export interface ServerLocation {
  id: string;
  country: string;
  city: string;
  code: string;
  flag: string;
  protocols: string[];
  pingMs: number;
  loadPercent: number;
  active: boolean;
  note: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  maxUses: number; // 0 = unlimited
  usedCount: number;
  minOrderAmount: number;
  active: boolean;
  expiresAt: string; // ISO date YYYY-MM-DD or empty
  description: string;
}

export interface PaymentMethod {
  id: string;
  type: 'card' | 'crypto' | 'custom';
  title: string;
  accountValue: string;
  holderName: string;
  bankOrNetwork: string;
  instructions: string;
  active: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  active: boolean;
  sortOrder: number;
}

export interface GuideItem {
  id: string;
  platform: string;
  appName: string;
  appUrl: string;
  steps: string[];
  active: boolean;
}

export interface OrderRecord {
  id: string;
  code: string;
  planId: string;
  planName: string;
  billingCycle: BillingCycle;
  extraDevices: number;
  customerName: string;
  customerContact: string;
  paymentMethodId: string;
  paymentMethodTitle: string;
  receiptRef: string;
  couponCode: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  status: OrderStatus;
  subscriptionLink: string;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  brandName: string;
  navCtaText: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroSecondaryCta: string;
  heroBadgeText: string;
  heroImageUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLinkText: string;
  plansSectionTitle: string;
  plansSectionSubtitle: string;
  serversSectionTitle: string;
  serversSectionSubtitle: string;
  guidesSectionTitle: string;
  guidesSectionSubtitle: string;
  faqSectionTitle: string;
  faqSectionSubtitle: string;
  trackSectionTitle: string;
  trackSectionSubtitle: string;
  extraDevicePriceMonthly: number;
  currencyLabel: string;
  purchaseMode: PurchaseMode;
  purchaseTelegramId: string;
  supportTelegramId: string;
  supportTelegram: string;
  telegramOrderPrefix: string;
  telegramButtonText: string;
  supportEmail: string;
  supportPhone: string;
  workingHours: string;
  footerSummary: string;
  footerCopyright: string;
  footerTagline: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  statUptime: string;
  statActiveUsers: string;
  statAvgDelivery: string;
  statServerCount: string;
}

export interface AdminLoginLog {
  id: string;
  timestamp: string;
  ip: string;
  success: boolean;
  reason: string;
}

export interface PublicStorefrontData {
  settings: SiteSettings;
  plans: VpnPlan[];
  servers: ServerLocation[];
  paymentMethods: PaymentMethod[];
  faqs: FaqItem[];
  guides: GuideItem[];
}

export interface AdminDashboardData extends PublicStorefrontData {
  coupons: Coupon[];
  orders: OrderRecord[];
  loginLogs: AdminLoginLog[];
  adminUsername: string;
}

export interface QuoteResult {
  subtotal: number;
  extraDeviceCost: number;
  discountAmount: number;
  totalAmount: number;
  couponApplied: string | null;
  couponError: string | null;
  monthlyEquivalent: number;
  savingsPercent: number;
}
