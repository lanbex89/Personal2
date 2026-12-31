import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  BILLING_CYCLE_LABELS,
  buildTelegramUrl,
  calculateOrderQuote,
  extractTelegramHandle,
  isSafeUrl,
  normalizeCouponCode,
} from './src/lib/pricing.ts';
import type {
  BillingCycle,
  Coupon,
  FaqItem,
  GuideItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PublicStorefrontData,
  PurchaseMode,
  ServerLocation,
  VpnPlan,
} from './src/types.ts';
import {
  createDefaultSettings,
  createDefaultStoreContent,
  createInitialStore,
  type StoreSchema,
} from './server/seedData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Session signing secret kept in server memory unless configured via env
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const revokedNonces = new Set<string>();

// Rate limit map for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 12;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function ensureStoreFile(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = createInitialStore();
    saveStore(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    if (!parsed.settings || !Array.isArray(parsed.plans) || !parsed.admin) {
      const seeded = createInitialStore();
      saveStore(seeded);
      return seeded;
    }
    // Merge newly added settings fields cleanly for existing stores
    parsed.settings = {
      ...createDefaultSettings(),
      ...parsed.settings,
    };
    return parsed as StoreSchema;
  } catch {
    const seeded = createInitialStore();
    saveStore(seeded);
    return seeded;
  }
}

function saveStore(data: StoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep) || !STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store write path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: StoreSchema = ensureStoreFile();

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifySecretEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyAdminCredentials(username: string, password: string): boolean {
  const cleanUser = username.trim();
  const envUser = process.env.ADMIN_USERNAME?.trim();
  const envPass = process.env.ADMIN_PASSWORD;

  if (envUser && envPass) {
    const userMatch = verifySecretEqual(cleanUser, envUser);
    const passMatch = verifySecretEqual(password, envPass);
    return userMatch && passMatch;
  }

  const userMatch = verifySecretEqual(cleanUser, store.admin.username);
  const candidateHash = hashPassword(password, store.admin.passwordSalt);
  const hashBufA = Buffer.from(candidateHash, 'hex');
  const hashBufB = Buffer.from(store.admin.passwordHash, 'hex');
  if (hashBufA.length !== hashBufB.length) return false;
  return userMatch && crypto.timingSafeEqual(hashBufA, hashBufB);
}

function issueToken(username: string): string {
  const payload = {
    sub: username,
    nonce: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { sub: string; nonce: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!verifySecretEqual(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      sub?: string;
      nonce?: string;
      exp?: number;
    };
    if (!payload.sub || !payload.nonce || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    if (revokedNonces.has(payload.nonce)) return null;
    return { sub: payload.sub, nonce: payload.nonce };
  } catch {
    return null;
  }
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanNumber(val: unknown, min: number, max: number, fallback = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function cleanStringArray(val: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => cleanText(item, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function validateBillingCycle(val: unknown): BillingCycle {
  if (val === 'monthly' || val === 'quarterly' || val === 'semiannual' || val === 'annual') {
    return val;
  }
  return 'monthly';
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function getPublicStorefront(): PublicStorefrontData {
  return {
    settings: store.settings,
    plans: [...store.plans]
      .filter((p) => p.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    servers: store.servers.filter((s) => s.active),
    paymentMethods: store.paymentMethods.filter((m) => m.active),
    faqs: [...store.faqs]
      .filter((f) => f.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    guides: store.guides.filter((g) => g.active),
  };
}

function generateOrderCode(): string {
  const existing = new Set(store.orders.map((o) => o.code));
  for (let i = 0; i < 20; i++) {
    const code = `NV-${crypto.randomInt(1000, 9999)}`;
    if (!existing.has(code)) return code;
  }
  return `NV-${Date.now().toString().slice(-6)}`;
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'نشست مدیریت معتبر نیست.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'نشست مدیریت منقضی یا نامعتبر است.' });
    return;
  }
  (req as express.Request & { adminSession?: { sub: string; nonce: string } }).adminSession = verified;
  next();
}

function pushLoginLog(ip: string, success: boolean, reason: string): void {
  store.loginLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    ip,
    success,
    reason,
  });
  store.loginLogs = store.loginLogs.slice(0, 30);
  saveStore(store);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for AI Studio iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// ========================
// Public Storefront Routes
// ========================

app.get('/api/storefront', (_req, res) => {
  res.json(getPublicStorefront());
});

app.post('/api/orders/quote', (req, res) => {
  const planId = cleanText(req.body?.planId, 80);
  const cycle = validateBillingCycle(req.body?.billingCycle);
  const extraDevices = cleanNumber(req.body?.extraDevices, 0, 10, 0);
  const couponCode = cleanText(req.body?.couponCode, 40);

  const plan = store.plans.find((p) => p.id === planId && p.active);
  if (!plan) {
    res.status(404).json({ error: 'پلن انتخاب‌شده پیدا نشد.' });
    return;
  }

  const quote = calculateOrderQuote({
    plan,
    cycle,
    extraDevices,
    extraDevicePriceMonthly: store.settings.extraDevicePriceMonthly,
    couponCode,
    coupons: store.coupons,
  });

  res.json(quote);
});

app.post('/api/orders', (req, res) => {
  if (store.settings.maintenanceMode) {
    res.status(503).json({ error: store.settings.maintenanceMessage || 'فروشگاه موقتاً در حال به‌روزرسانی است.' });
    return;
  }

  const planId = cleanText(req.body?.planId, 80);
  const cycle = validateBillingCycle(req.body?.billingCycle);
  const extraDevices = cleanNumber(req.body?.extraDevices, 0, 10, 0);
  const customerName = cleanText(req.body?.customerName, 120);
  const customerContact = cleanText(req.body?.customerContact, 120);
  const paymentMethodId = cleanText(req.body?.paymentMethodId, 80);
  const receiptRef = cleanText(req.body?.receiptRef, 120);
  const couponCode = cleanText(req.body?.couponCode, 40);

  if (!customerName || customerName.length < 2) {
    res.status(400).json({ error: 'لطفاً نام و نام خانوادگی خود را وارد کنید.' });
    return;
  }
  if (!customerContact || customerContact.length < 4) {
    res.status(400).json({ error: 'لطفاً آیدی تلگرام، ایمیل یا شماره تماس معتبر وارد کنید.' });
    return;
  }

  const plan = store.plans.find((p) => p.id === planId && p.active);
  if (!plan) {
    res.status(404).json({ error: 'پلن انتخاب‌شده معتبر نیست.' });
    return;
  }
  const paymentMethod = store.paymentMethods.find((m) => m.id === paymentMethodId && m.active);
  if (!paymentMethod) {
    res.status(400).json({ error: 'روش پرداخت انتخاب‌شده معتبر نیست.' });
    return;
  }

  const quote = calculateOrderQuote({
    plan,
    cycle,
    extraDevices,
    extraDevicePriceMonthly: store.settings.extraDevicePriceMonthly,
    couponCode,
    coupons: store.coupons,
  });

  if (couponCode.trim() && quote.couponError) {
    res.status(400).json({ error: quote.couponError });
    return;
  }

  // Increment coupon usage atomically in memory before saving
  if (quote.couponApplied) {
    const coupon = store.coupons.find(
      (c) => normalizeCouponCode(c.code) === quote.couponApplied,
    );
    if (coupon) {
      coupon.usedCount += 1;
    }
  }

  const now = new Date().toISOString();
  const order: OrderRecord = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    code: generateOrderCode(),
    planId: plan.id,
    planName: plan.name,
    billingCycle: cycle,
    extraDevices,
    customerName,
    customerContact,
    paymentMethodId: paymentMethod.id,
    paymentMethodTitle: paymentMethod.title,
    receiptRef: receiptRef || 'ثبت نشده',
    couponCode: quote.couponApplied || '',
    subtotal: quote.subtotal,
    discountAmount: quote.discountAmount,
    totalAmount: quote.totalAmount,
    status: 'pending',
    subscriptionLink: '',
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  };

  store.orders.unshift(order);
  saveStore(store);

  res.status(201).json({
    order: {
      code: order.code,
      planName: order.planName,
      billingCycleLabel: BILLING_CYCLE_LABELS[order.billingCycle],
      extraDevices: order.extraDevices,
      paymentMethodTitle: order.paymentMethodTitle,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      totalAmount: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt,
    },
  });
});

app.get('/api/orders/track', (req, res) => {
  const code = cleanText(req.query.code, 32).toUpperCase();
  if (!code || !/^NV-\d{4,8}$/.test(code)) {
    res.status(400).json({ error: 'فرمت کد پیگیری صحیح نیست (مثال: NV-1042).' });
    return;
  }
  const order = store.orders.find((o) => o.code.toUpperCase() === code);
  if (!order) {
    res.status(404).json({ error: 'سفارشی با این کد پیگیری یافت نشد.' });
    return;
  }
  res.json({
    order: {
      code: order.code,
      planName: order.planName,
      billingCycle: order.billingCycle,
      billingCycleLabel: BILLING_CYCLE_LABELS[order.billingCycle],
      extraDevices: order.extraDevices,
      totalAmount: order.totalAmount,
      discountAmount: order.discountAmount,
      status: order.status,
      subscriptionLink: order.status === 'approved' ? order.subscriptionLink : '',
      adminNote: order.adminNote,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
  });
});

// ========================
// Hidden Admin Auth Routes
// ========================

app.post('/api/admin/login', (req, res) => {
  const ip = getClientIp(req);
  const now = Date.now();
  const bucket = loginAttempts.get(ip);
  if (bucket && now < bucket.resetAt && bucket.count >= MAX_LOGIN_ATTEMPTS) {
    pushLoginLog(ip, false, 'تلاش بیش از حد مجاز');
    res.status(429).json({ error: 'تعداد تلاش‌های ناموفق زیاد است. لطفاً کمی بعد دوباره امتحان کنید.' });
    return;
  }

  const username = cleanText(req.body?.username, 80);
  const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 128) : '';

  if (!username || !password) {
    res.status(400).json({ error: 'نام کاربری و رمز عبور را وارد کنید.' });
    return;
  }

  const ok = verifyAdminCredentials(username, password);
  if (!ok) {
    const nextBucket =
      bucket && now < bucket.resetAt
        ? { count: bucket.count + 1, resetAt: bucket.resetAt }
        : { count: 1, resetAt: now + LOGIN_WINDOW_MS };
    loginAttempts.set(ip, nextBucket);
    pushLoginLog(ip, false, 'اطلاعات ورود اشتباه');
    res.status(401).json({ error: 'نام کاربری یا رمز عبور نادرست است.' });
    return;
  }

  loginAttempts.delete(ip);
  const token = issueToken(username);
  pushLoginLog(ip, true, 'ورود موفق');
  res.json({ token, username });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  const session = (req as express.Request & { adminSession?: { nonce: string } }).adminSession;
  if (session?.nonce) {
    revokedNonces.add(session.nonce);
  }
  res.json({ ok: true });
});

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  res.json({
    settings: store.settings,
    plans: [...store.plans].sort((a, b) => a.sortOrder - b.sortOrder),
    servers: store.servers,
    coupons: store.coupons,
    paymentMethods: store.paymentMethods,
    faqs: [...store.faqs].sort((a, b) => a.sortOrder - b.sortOrder),
    guides: store.guides,
    orders: store.orders,
    loginLogs: store.loginLogs,
    adminUsername: process.env.ADMIN_USERNAME?.trim() || store.admin.username,
  });
});

// Settings
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const body = req.body || {};
  const heroImageUrlRaw = cleanText(body.heroImageUrl, 400);
  if (heroImageUrlRaw && !isSafeUrl(heroImageUrlRaw)) {
    res.status(400).json({ error: 'آدرس تصویر هیرو معتبر نیست.' });
    return;
  }

  const supportRaw =
    body.supportTelegramId === undefined && body.supportTelegram === undefined
      ? store.settings.supportTelegramId
      : cleanText(body.supportTelegramId ?? body.supportTelegram, 160);
  const purchaseRaw =
    body.purchaseTelegramId === undefined
      ? store.settings.purchaseTelegramId
      : cleanText(body.purchaseTelegramId, 160);
  const supportHandle = extractTelegramHandle(supportRaw);
  const purchaseHandle = extractTelegramHandle(purchaseRaw);
  const supportTelegramUrl =
    buildTelegramUrl(supportRaw) || buildTelegramUrl(store.settings.supportTelegramId);

  const modeRaw = body.purchaseMode;
  const purchaseMode: PurchaseMode =
    modeRaw === 'telegram' || modeRaw === 'both' || modeRaw === 'form'
      ? modeRaw
      : store.settings.purchaseMode;

  const prev = store.settings;
  const pickText = (val: unknown, max: number, fallback: string) =>
    val === undefined ? fallback : cleanText(val, max);

  store.settings = {
    brandName: cleanText(body.brandName, 80) || prev.brandName,
    navCtaText: cleanText(body.navCtaText, 60) || prev.navCtaText,
    heroEyebrow: pickText(body.heroEyebrow, 200, prev.heroEyebrow),
    heroTitle: cleanText(body.heroTitle, 180) || prev.heroTitle,
    heroSubtitle: cleanText(body.heroSubtitle, 360) || prev.heroSubtitle,
    heroCtaText: cleanText(body.heroCtaText, 60) || prev.heroCtaText,
    heroSecondaryCta: cleanText(body.heroSecondaryCta, 60) || prev.heroSecondaryCta,
    heroBadgeText: pickText(body.heroBadgeText, 160, prev.heroBadgeText),
    heroImageUrl: heroImageUrlRaw || prev.heroImageUrl,
    announcementEnabled:
      body.announcementEnabled === undefined
        ? prev.announcementEnabled
        : Boolean(body.announcementEnabled),
    announcementText: pickText(body.announcementText, 240, prev.announcementText),
    announcementLinkText: pickText(body.announcementLinkText, 60, prev.announcementLinkText),
    plansSectionTitle: cleanText(body.plansSectionTitle, 120) || prev.plansSectionTitle,
    plansSectionSubtitle: pickText(body.plansSectionSubtitle, 260, prev.plansSectionSubtitle),
    serversSectionTitle: cleanText(body.serversSectionTitle, 120) || prev.serversSectionTitle,
    serversSectionSubtitle: pickText(body.serversSectionSubtitle, 260, prev.serversSectionSubtitle),
    guidesSectionTitle: cleanText(body.guidesSectionTitle, 120) || prev.guidesSectionTitle,
    guidesSectionSubtitle: pickText(body.guidesSectionSubtitle, 260, prev.guidesSectionSubtitle),
    faqSectionTitle: cleanText(body.faqSectionTitle, 120) || prev.faqSectionTitle,
    faqSectionSubtitle: pickText(body.faqSectionSubtitle, 260, prev.faqSectionSubtitle),
    trackSectionTitle: cleanText(body.trackSectionTitle, 120) || prev.trackSectionTitle,
    trackSectionSubtitle: pickText(body.trackSectionSubtitle, 260, prev.trackSectionSubtitle),
    extraDevicePriceMonthly: cleanNumber(body.extraDevicePriceMonthly, 0, 5000000, prev.extraDevicePriceMonthly),
    currencyLabel: cleanText(body.currencyLabel, 24) || prev.currencyLabel,
    purchaseMode,
    purchaseTelegramId: purchaseHandle || purchaseRaw,
    supportTelegramId: supportHandle || supportRaw,
    supportTelegram: supportTelegramUrl,
    telegramOrderPrefix: pickText(body.telegramOrderPrefix, 240, prev.telegramOrderPrefix),
    telegramButtonText: cleanText(body.telegramButtonText, 80) || prev.telegramButtonText,
    supportEmail: pickText(body.supportEmail, 120, prev.supportEmail),
    supportPhone: pickText(body.supportPhone, 60, prev.supportPhone),
    workingHours: pickText(body.workingHours, 120, prev.workingHours),
    footerSummary: pickText(body.footerSummary, 280, prev.footerSummary),
    footerCopyright: pickText(body.footerCopyright, 160, prev.footerCopyright),
    footerTagline: pickText(body.footerTagline, 120, prev.footerTagline),
    maintenanceMode:
      body.maintenanceMode === undefined ? prev.maintenanceMode : Boolean(body.maintenanceMode),
    maintenanceMessage: pickText(body.maintenanceMessage, 280, prev.maintenanceMessage),
    statUptime: cleanText(body.statUptime, 40) || prev.statUptime,
    statActiveUsers: cleanText(body.statActiveUsers, 40) || prev.statActiveUsers,
    statAvgDelivery: cleanText(body.statAvgDelivery, 40) || prev.statAvgDelivery,
    statServerCount: cleanText(body.statServerCount, 40) || prev.statServerCount,
  };
  saveStore(store);
  res.json({ settings: store.settings });
});

// Plans CRUD
function sanitizePlan(body: Record<string, unknown>, id: string, fallbackSort: number): VpnPlan {
  const pricingObj = (body.pricing || {}) as Record<string, unknown>;
  const monthly = cleanNumber(pricingObj.monthly, 0, 50000000, 100000);
  return {
    id,
    name: cleanText(body.name, 80) || 'پلن جدید',
    tagline: cleanText(body.tagline, 180),
    trafficGb: cleanNumber(body.trafficGb, 0, 10000, 50),
    maxDevices: cleanNumber(body.maxDevices, 1, 50, 2),
    protocols: cleanStringArray(body.protocols, 10, 40),
    features: cleanStringArray(body.features, 20, 140),
    pricing: {
      monthly,
      quarterly: cleanNumber(pricingObj.quarterly, 0, 150000000, monthly * 3),
      semiannual: cleanNumber(pricingObj.semiannual, 0, 300000000, monthly * 6),
      annual: cleanNumber(pricingObj.annual, 0, 600000000, monthly * 12),
    },
    featured: Boolean(body.featured),
    highlightLabel: cleanText(body.highlightLabel, 40),
    active: body.active === undefined ? true : Boolean(body.active),
    sortOrder: cleanNumber(body.sortOrder, 0, 999, fallbackSort),
  };
}

app.post('/api/admin/plans', requireAdmin, (req, res) => {
  const plan = sanitizePlan(req.body || {}, `plan-${crypto.randomUUID().slice(0, 8)}`, store.plans.length + 1);
  store.plans.push(plan);
  saveStore(store);
  res.status(201).json({ plan });
});

app.put('/api/admin/plans/:id', requireAdmin, (req, res) => {
  const idx = store.plans.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'پلن یافت نشد.' });
    return;
  }
  store.plans[idx] = sanitizePlan(req.body || {}, store.plans[idx].id, store.plans[idx].sortOrder);
  saveStore(store);
  res.json({ plan: store.plans[idx] });
});

app.delete('/api/admin/plans/:id', requireAdmin, (req, res) => {
  const prevLen = store.plans.length;
  store.plans = store.plans.filter((p) => p.id !== req.params.id);
  if (store.plans.length === prevLen) {
    res.status(404).json({ error: 'پلن یافت نشد.' });
    return;
  }
  saveStore(store);
  res.json({ ok: true });
});

// Servers CRUD
function sanitizeServer(body: Record<string, unknown>, id: string): ServerLocation {
  return {
    id,
    country: cleanText(body.country, 60) || 'سرور جدید',
    city: cleanText(body.city, 60),
    code: cleanText(body.code, 24).toUpperCase() || 'NODE-01',
    flag: cleanText(body.flag, 12) || '🌐',
    protocols: cleanStringArray(body.protocols, 10, 40),
    pingMs: cleanNumber(body.pingMs, 1, 999, 60),
    loadPercent: cleanNumber(body.loadPercent, 0, 100, 25),
    active: body.active === undefined ? true : Boolean(body.active),
    note: cleanText(body.note, 160),
  };
}

app.post('/api/admin/servers', requireAdmin, (req, res) => {
  const server = sanitizeServer(req.body || {}, `srv-${crypto.randomUUID().slice(0, 8)}`);
  store.servers.push(server);
  saveStore(store);
  res.status(201).json({ server });
});

app.put('/api/admin/servers/:id', requireAdmin, (req, res) => {
  const idx = store.servers.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'سرور یافت نشد.' });
    return;
  }
  store.servers[idx] = sanitizeServer(req.body || {}, store.servers[idx].id);
  saveStore(store);
  res.json({ server: store.servers[idx] });
});

app.delete('/api/admin/servers/:id', requireAdmin, (req, res) => {
  store.servers = store.servers.filter((s) => s.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// Coupons CRUD
function sanitizeCoupon(body: Record<string, unknown>, id: string, usedCount = 0): Coupon {
  const type = body.type === 'fixed' ? 'fixed' : 'percent';
  const rawVal = cleanNumber(body.value, 1, type === 'percent' ? 100 : 50000000, 10);
  const expiresRaw = cleanText(body.expiresAt, 20);
  const expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(expiresRaw) ? expiresRaw : '';
  return {
    id,
    code: normalizeCouponCode(cleanText(body.code, 40)) || `PROMO-${crypto.randomInt(10, 99)}`,
    type,
    value: rawVal,
    maxUses: cleanNumber(body.maxUses, 0, 1000000, 0),
    usedCount,
    minOrderAmount: cleanNumber(body.minOrderAmount, 0, 100000000, 0),
    active: body.active === undefined ? true : Boolean(body.active),
    expiresAt,
    description: cleanText(body.description, 160),
  };
}

app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const coupon = sanitizeCoupon(req.body || {}, `cpn-${crypto.randomUUID().slice(0, 8)}`, 0);
  const duplicate = store.coupons.some((c) => normalizeCouponCode(c.code) === coupon.code);
  if (duplicate) {
    res.status(409).json({ error: 'کد تخفیفی با این نام از قبل وجود دارد.' });
    return;
  }
  store.coupons.unshift(coupon);
  saveStore(store);
  res.status(201).json({ coupon });
});

app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const idx = store.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'کد تخفیف یافت نشد.' });
    return;
  }
  const updated = sanitizeCoupon(req.body || {}, store.coupons[idx].id, store.coupons[idx].usedCount);
  store.coupons[idx] = updated;
  saveStore(store);
  res.json({ coupon: updated });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// Payment Methods CRUD
function sanitizePayment(body: Record<string, unknown>, id: string): PaymentMethod {
  const type = body.type === 'crypto' ? 'crypto' : body.type === 'custom' ? 'custom' : 'card';
  return {
    id,
    type,
    title: cleanText(body.title, 80) || 'روش پرداخت جدید',
    accountValue: cleanText(body.accountValue, 160),
    holderName: cleanText(body.holderName, 100),
    bankOrNetwork: cleanText(body.bankOrNetwork, 80),
    instructions: cleanText(body.instructions, 320),
    active: body.active === undefined ? true : Boolean(body.active),
  };
}

app.post('/api/admin/payments', requireAdmin, (req, res) => {
  const paymentMethod = sanitizePayment(req.body || {}, `pay-${crypto.randomUUID().slice(0, 8)}`);
  store.paymentMethods.push(paymentMethod);
  saveStore(store);
  res.status(201).json({ paymentMethod });
});

app.put('/api/admin/payments/:id', requireAdmin, (req, res) => {
  const idx = store.paymentMethods.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'روش پرداخت یافت نشد.' });
    return;
  }
  store.paymentMethods[idx] = sanitizePayment(req.body || {}, store.paymentMethods[idx].id);
  saveStore(store);
  res.json({ paymentMethod: store.paymentMethods[idx] });
});

app.delete('/api/admin/payments/:id', requireAdmin, (req, res) => {
  store.paymentMethods = store.paymentMethods.filter((m) => m.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// FAQs CRUD
function sanitizeFaq(body: Record<string, unknown>, id: string, fallbackSort: number): FaqItem {
  return {
    id,
    question: cleanText(body.question, 220) || 'سوال جدید',
    answer: cleanText(body.answer, 800),
    active: body.active === undefined ? true : Boolean(body.active),
    sortOrder: cleanNumber(body.sortOrder, 0, 999, fallbackSort),
  };
}

app.post('/api/admin/faqs', requireAdmin, (req, res) => {
  const faq = sanitizeFaq(req.body || {}, `faq-${crypto.randomUUID().slice(0, 8)}`, store.faqs.length + 1);
  store.faqs.push(faq);
  saveStore(store);
  res.status(201).json({ faq });
});

app.put('/api/admin/faqs/:id', requireAdmin, (req, res) => {
  const idx = store.faqs.findIndex((f) => f.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'آیتم یافت نشد.' });
    return;
  }
  store.faqs[idx] = sanitizeFaq(req.body || {}, store.faqs[idx].id, store.faqs[idx].sortOrder);
  saveStore(store);
  res.json({ faq: store.faqs[idx] });
});

app.delete('/api/admin/faqs/:id', requireAdmin, (req, res) => {
  store.faqs = store.faqs.filter((f) => f.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// Guides CRUD
function sanitizeGuide(body: Record<string, unknown>, id: string): GuideItem {
  const appUrl = cleanText(body.appUrl, 240);
  return {
    id,
    platform: cleanText(body.platform, 80) || 'پلتفرم جدید',
    appName: cleanText(body.appName, 80),
    appUrl: appUrl && isSafeUrl(appUrl) ? appUrl : '',
    steps: cleanStringArray(body.steps, 12, 240),
    active: body.active === undefined ? true : Boolean(body.active),
  };
}

app.post('/api/admin/guides', requireAdmin, (req, res) => {
  const guide = sanitizeGuide(req.body || {}, `guide-${crypto.randomUUID().slice(0, 8)}`);
  store.guides.push(guide);
  saveStore(store);
  res.status(201).json({ guide });
});

app.put('/api/admin/guides/:id', requireAdmin, (req, res) => {
  const idx = store.guides.findIndex((g) => g.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'راهنما یافت نشد.' });
    return;
  }
  store.guides[idx] = sanitizeGuide(req.body || {}, store.guides[idx].id);
  saveStore(store);
  res.json({ guide: store.guides[idx] });
});

app.delete('/api/admin/guides/:id', requireAdmin, (req, res) => {
  store.guides = store.guides.filter((g) => g.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// Orders Management
app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const idx = store.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'سفارش یافت نشد.' });
    return;
  }
  const body = req.body || {};
  const statusRaw = body.status;
  const status: OrderStatus =
    statusRaw === 'approved' || statusRaw === 'rejected' || statusRaw === 'pending'
      ? statusRaw
      : store.orders[idx].status;

  store.orders[idx] = {
    ...store.orders[idx],
    status,
    subscriptionLink:
      typeof body.subscriptionLink === 'string'
        ? body.subscriptionLink.trim().slice(0, 800)
        : store.orders[idx].subscriptionLink,
    adminNote:
      typeof body.adminNote === 'string'
        ? body.adminNote.trim().slice(0, 400)
        : store.orders[idx].adminNote,
    updatedAt: new Date().toISOString(),
  };
  saveStore(store);
  res.json({ order: store.orders[idx] });
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  store.orders = store.orders.filter((o) => o.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// Admin credentials update
app.put('/api/admin/credentials', requireAdmin, (req, res) => {
  if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
    res.status(400).json({
      error: 'نام کاربری و رمز عبور از طریق متغیرهای محیطی سرور تنظیم شده‌اند و از اینجا قابل تغییر نیستند.',
    });
    return;
  }

  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newUsername = cleanText(req.body?.newUsername, 60);
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!verifyAdminCredentials(store.admin.username, currentPassword)) {
    res.status(403).json({ error: 'رمز عبور فعلی نادرست است.' });
    return;
  }
  if (!newUsername || newUsername.length < 3) {
    res.status(400).json({ error: 'نام کاربری جدید باید حداقل ۳ کاراکتر باشد.' });
    return;
  }
  if (newPassword && newPassword.length < 6) {
    res.status(400).json({ error: 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.' });
    return;
  }

  const nextSalt = newPassword ? crypto.randomBytes(16).toString('hex') : store.admin.passwordSalt;
  const nextHash = newPassword ? hashPassword(newPassword, nextSalt) : store.admin.passwordHash;

  store.admin = {
    username: newUsername,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
  };
  saveStore(store);
  pushLoginLog(getClientIp(req), true, 'به‌روزرسانی اطلاعات ورود');
  res.json({ ok: true, username: newUsername });
});

app.post('/api/admin/reset-demo', requireAdmin, (_req, res) => {
  const defaults = createDefaultStoreContent();
  store = {
    admin: store.admin,
    ...defaults,
    loginLogs: store.loginLogs,
  };
  saveStore(store);
  res.json({
    ok: true,
    settings: store.settings,
    plans: store.plans,
    servers: store.servers,
    coupons: store.coupons,
    paymentMethods: store.paymentMethods,
    faqs: store.faqs,
    guides: store.guides,
    orders: store.orders,
    loginLogs: store.loginLogs,
    adminUsername: store.admin.username,
  });
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'مسیر درخواست‌شده یافت نشد.' });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
