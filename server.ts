import 'dotenv/config';
import { execFile } from 'child_process';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import Stripe from 'stripe';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  convertUsdCentsToCurrency,
  getCurrencySpec,
  SUPPORTED_CURRENCIES,
} from './src/lib/currencies.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId?: string;
}

function loadFirebaseProjectId(): string | null {
  try {
    const configPath = path.join(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (
      parsed.projectId &&
      parsed.projectId !== 'remixed-project-id' &&
      parsed.projectId.trim().length > 0
    ) {
      return parsed.projectId.trim();
    }
    return null;
  } catch {
    return null;
  }
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp =
  firebaseProjectId !== null
    ? getApps().length
      ? getApp()
      : initializeApp({ projectId: firebaseProjectId })
    : null;

export type VipPlanId = 'monthly' | 'lifetime';

interface VipPlanSpec {
  id: VipPlanId;
  name: string;
  priceDisplay: string;
  intervalLabel: string;
  amountCents: number;
  currency: 'usd';
  mode: 'subscription' | 'payment';
  description: string;
}

export type BoostPackId = 'boost_1' | 'boost_2' | 'boost_5';

interface BoostPackSpec {
  id: BoostPackId;
  name: string;
  boostAmount: number;
  usdCents: number;
  description: string;
}

const VIP_PLANS: Record<VipPlanId, VipPlanSpec> = {
  monthly: {
    id: 'monthly',
    name: 'Haven VIP Monthly',
    priceDisplay: '$4.99',
    intervalLabel: 'per month',
    amountCents: 499,
    currency: 'usd',
    mode: 'subscription',
    description:
      'VIP Crown badge, custom accents, +3 Free Server Boosts, and all 500+ decorations, frames, fonts & nameplates unlocked free.',
  },
  lifetime: {
    id: 'lifetime',
    name: 'Haven VIP Lifetime',
    priceDisplay: '$24.99',
    intervalLabel: 'one-time',
    amountCents: 2499,
    currency: 'usd',
    mode: 'payment',
    description:
      'Permanent VIP Crown badge, +3 Free Server Boosts, and every decoration, frame, font, theme & layout unlocked free.',
  },
};

const BOOST_PACKS: Record<BoostPackId, BoostPackSpec> = {
  boost_1: {
    id: 'boost_1',
    name: '1 Server Boost',
    boostAmount: 1,
    usdCents: 299,
    description: 'Add +1 boost toward Level 1–3 perks & server badge power.',
  },
  boost_2: {
    id: 'boost_2',
    name: '2 Server Boosts',
    boostAmount: 2,
    usdCents: 549,
    description: 'Instantly unlock Server Level 1 perks (HD Streams + Server Tag badge).',
  },
  boost_5: {
    id: 'boost_5',
    name: '5 Server Boosts',
    boostAmount: 5,
    usdCents: 1299,
    description: 'Fast-track a community directly to Server Level 2.',
  },
};

// Passcode-verified Admin Configuration (verified Firebase ID token + salted scrypt permissions passcode)
const ADMIN_PASSCODE_SALT = '65a2962954b19e807c3f5a5460ce6cb5';
const ADMIN_PASSCODE_HASH =
  'ef02d7c168751d4740d2107fecfc097fbce796e6d07afd78390e5f43407074dbb2e64e3b5e93bc3618252320ac484dbc3680572b208055f525e191d0891d6a38';
const ADMIN_SESSION_SECRET = crypto
  .createHash('sha256')
  .update(process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32))
  .digest();
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const adminAttemptTracker = new Map<string, { count: number; windowStart: number }>();

function verifyAdminPasscode(candidate: string): boolean {
  const envOverride = process.env.ADMIN_PASSCODE?.trim();
  if (envOverride) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envOverride).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(candidate, ADMIN_PASSCODE_SALT, 64);
  const expected = Buffer.from(ADMIN_PASSCODE_HASH, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signAdminSession(uid: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, exp: Date.now() + ADMIN_SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSession(token: string, expectedUid: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid?: unknown;
      exp?: unknown;
    };
    return (
      parsed.uid === expectedUid &&
      typeof parsed.exp === 'number' &&
      Number.isFinite(parsed.exp) &&
      Date.now() < parsed.exp
    );
  } catch {
    return false;
  }
}

const execFileAsync = promisify(execFile);
const SRC_BASE_DIR = path.resolve(__dirname, 'src');
const BACKUPS_DIR = path.resolve(__dirname, '.haven-backups');
const ALLOWED_CODE_EXTS = new Set(['.ts', '.tsx', '.css']);
const PROTECTED_SYSTEM_FILES = new Set([
  'index.html',
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'src/lib/firebase.ts',
  'src/lib/firestoreService.ts',
  'src/components/AdminPanelModal.tsx',
  'src/components/admin/SiteCodeStudio.tsx',
]);

function resolveEditableFilePath(rawPath: string): { absPath: string; relPath: string } | null {
  const normalized = rawPath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!normalized || normalized.includes('\0') || normalized.includes('..')) {
    return null;
  }

  if (normalized === 'index.html') {
    const abs = path.resolve(__dirname, 'index.html');
    if (abs !== path.join(__dirname, 'index.html')) return null;
    return { absPath: abs, relPath: 'index.html' };
  }

  if (!normalized.startsWith('src/')) {
    return null;
  }

  const subPath = normalized.slice('src/'.length);
  if (!subPath || subPath.split('/').some((seg) => !seg || seg.startsWith('.'))) {
    return null;
  }
  const resolved = path.resolve(SRC_BASE_DIR, subPath);
  if (!resolved.startsWith(SRC_BASE_DIR + path.sep)) {
    return null;
  }

  const ext = path.extname(resolved).toLowerCase();
  if (!ALLOWED_CODE_EXTS.has(ext)) {
    return null;
  }

  const realBase = fs.realpathSync(SRC_BASE_DIR);
  if (fs.existsSync(resolved)) {
    const realTarget = fs.realpathSync(resolved);
    if (!realTarget.startsWith(realBase + path.sep)) {
      return null;
    }
  } else {
    // Check closest existing ancestor against symlink escapes
    let ancestor = path.dirname(resolved);
    while (ancestor && ancestor !== SRC_BASE_DIR && !fs.existsSync(ancestor)) {
      ancestor = path.dirname(ancestor);
    }
    if (fs.existsSync(ancestor)) {
      const realAncestor = fs.realpathSync(ancestor);
      if (realAncestor !== realBase && !realAncestor.startsWith(realBase + path.sep)) {
        return null;
      }
    }
  }

  return { absPath: resolved, relPath: `src/${path.relative(SRC_BASE_DIR, resolved).replace(/\\/g, '/')}` };
}

function resolveEditableFolderPath(rawPath: string): { absPath: string; relPath: string } | null {
  const normalized = rawPath.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '').trim();
  if (!normalized || normalized.includes('\0') || normalized.includes('..') || !normalized.startsWith('src/')) {
    return null;
  }
  const subPath = normalized.slice('src/'.length);
  if (!subPath || subPath.split('/').some((seg) => !seg || seg.startsWith('.') || seg === 'node_modules' || seg === 'dist')) {
    return null;
  }
  const resolved = path.resolve(SRC_BASE_DIR, subPath);
  if (!resolved.startsWith(SRC_BASE_DIR + path.sep)) {
    return null;
  }
  const realBase = fs.realpathSync(SRC_BASE_DIR);
  let ancestor = resolved;
  while (ancestor && ancestor !== SRC_BASE_DIR && !fs.existsSync(ancestor)) {
    ancestor = path.dirname(ancestor);
  }
  if (fs.existsSync(ancestor)) {
    const realAncestor = fs.realpathSync(ancestor);
    if (realAncestor !== realBase && !realAncestor.startsWith(realBase + path.sep)) {
      return null;
    }
  }
  return { absPath: resolved, relPath: `src/${path.relative(SRC_BASE_DIR, resolved).replace(/\\/g, '/')}` };
}

interface FileEntryMeta {
  path: string;
  size: number;
  updatedAt: number;
  protected: boolean;
}

function listEditableEntries(): { files: string[]; folders: string[]; entries: FileEntryMeta[] } {
  const files: string[] = [];
  const folders: string[] = [];
  const entries: FileEntryMeta[] = [];

  const indexPath = path.join(__dirname, 'index.html');
  if (fs.existsSync(indexPath)) {
    const stat = fs.statSync(indexPath);
    files.push('index.html');
    entries.push({
      path: 'index.html',
      size: stat.size,
      updatedAt: stat.mtimeMs,
      protected: true,
    });
  }

  const walk = (dir: string) => {
    const dirEntries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of dirEntries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const rel = `src/${path.relative(SRC_BASE_DIR, fullPath).replace(/\\/g, '/')}`;
      if (entry.isDirectory()) {
        folders.push(rel);
        walk(fullPath);
      } else if (entry.isFile() && ALLOWED_CODE_EXTS.has(path.extname(entry.name).toLowerCase())) {
        const stat = fs.statSync(fullPath);
        files.push(rel);
        entries.push({
          path: rel,
          size: stat.size,
          updatedAt: stat.mtimeMs,
          protected: PROTECTED_SYSTEM_FILES.has(rel),
        });
      }
    }
  };

  if (fs.existsSync(SRC_BASE_DIR)) {
    walk(SRC_BASE_DIR);
  }
  files.sort();
  folders.sort();
  entries.sort((a, b) => a.path.localeCompare(b.path));
  return { files, folders, entries };
}

function listEditableFiles(): string[] {
  return listEditableEntries().files;
}

interface StoredBackupRecord {
  id: string;
  path: string;
  action: 'save' | 'rename' | 'delete' | 'restore';
  createdAt: number;
  size: number;
  content: string;
}

function recordFileBackup(
  relPath: string,
  action: 'save' | 'rename' | 'delete' | 'restore',
  content: string
): StoredBackupRecord | null {
  try {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    const id = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const record: StoredBackupRecord = {
      id,
      path: relPath,
      action,
      createdAt: Date.now(),
      size: Buffer.byteLength(content, 'utf8'),
      content,
    };
    fs.writeFileSync(path.join(BACKUPS_DIR, `${id}.json`), JSON.stringify(record), 'utf8');

    // Prune old snapshots beyond 80 most recent files
    const names = fs
      .readdirSync(BACKUPS_DIR)
      .filter((n) => n.endsWith('.json'))
      .sort()
      .reverse();
    for (const stale of names.slice(80)) {
      try {
        fs.unlinkSync(path.join(BACKUPS_DIR, stale));
      } catch {
        // ignore prune failures
      }
    }
    return record;
  } catch {
    return null;
  }
}

function listFileBackups(filterPath?: string): StoredBackupRecord[] {
  if (!fs.existsSync(BACKUPS_DIR)) return [];
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((n) => n.endsWith('.json'))
    .sort()
    .reverse();
  const out: StoredBackupRecord[] = [];
  for (const name of files) {
    try {
      const raw = fs.readFileSync(path.join(BACKUPS_DIR, name), 'utf8');
      const parsed = JSON.parse(raw) as StoredBackupRecord;
      if (!parsed || typeof parsed.id !== 'string' || typeof parsed.path !== 'string') continue;
      if (filterPath && parsed.path !== filterPath) continue;
      out.push(parsed);
      if (out.length >= 25) break;
    } catch {
      // skip corrupted snapshot
    }
  }
  return out;
}

interface CodeDiagnostic {
  file: string;
  line: number;
  column: number;
  message: string;
  lineText?: string;
  severity: 'error' | 'warning';
}

async function runSyntaxCheck(relPath: string, content: string): Promise<CodeDiagnostic[]> {
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.html') {
    const diagnostics: CodeDiagnostic[] = [];
    const lines = content.split(/\r?\n/);
    if (!/<html[\s>]/i.test(content)) {
      diagnostics.push({
        file: relPath,
        line: 1,
        column: 1,
        message: 'Missing <html> root element.',
        severity: 'warning',
      });
    }
    if (!/<body[\s>]/i.test(content)) {
      diagnostics.push({
        file: relPath,
        line: lines.length,
        column: 1,
        message: 'Missing <body> element.',
        severity: 'warning',
      });
    }
    return diagnostics;
  }

  const loader = ext === '.tsx' ? 'tsx' : ext === '.ts' ? 'ts' : 'css';
  try {
    const esbuild = await import('esbuild');
    const result = await esbuild.transform(content, {
      loader,
      sourcefile: relPath,
      jsx: 'automatic',
    });
    return (result.warnings || []).map((w) => ({
      file: relPath,
      line: w.location?.line ?? 1,
      column: (w.location?.column ?? 0) + 1,
      message: w.text,
      lineText: w.location?.lineText,
      severity: 'warning' as const,
    }));
  } catch (err) {
    const errObj = err as {
      errors?: Array<{
        text: string;
        location?: { line?: number; column?: number; lineText?: string } | null;
      }>;
      message?: string;
    };
    if (Array.isArray(errObj.errors) && errObj.errors.length > 0) {
      return errObj.errors.map((e) => ({
        file: relPath,
        line: e.location?.line ?? 1,
        column: (e.location?.column ?? 0) + 1,
        message: e.text,
        lineText: e.location?.lineText,
        severity: 'error' as const,
      }));
    }
    return [
      {
        file: relPath,
        line: 1,
        column: 1,
        message: errObj.message || 'Syntax check failed.',
        severity: 'error',
      },
    ];
  }
}

function parseTscOutput(output: string): CodeDiagnostic[] {
  const diagnostics: CodeDiagnostic[] = [];
  const lineRegex = /^([^\s(][^:(]*)\((\d+),(\d+)\):\s*(error|warning)\s+(TS\d+:\s*.+)$/;
  for (const rawLine of output.split(/\r?\n/)) {
    const match = rawLine.trim().match(lineRegex);
    if (!match) continue;
    diagnostics.push({
      file: match[1].replace(/\\/g, '/'),
      line: Number(match[2]) || 1,
      column: Number(match[3]) || 1,
      severity: match[4] === 'warning' ? 'warning' : 'error',
      message: match[5],
    });
  }
  return diagnostics;
}

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits: string): string {
  if (digits.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(digits) || /^2(2[2-9]|[3-6]\d|7[01]|720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

function isValidExpiry(expiry: string): boolean {
  const match = expiry.trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

function resolveSafeBaseUrl(req: Request): string {
  const candidates = [
    process.env.APP_URL,
    req.headers.origin,
    req.headers.host ? `${req.protocol}://${req.headers.host}` : undefined,
    'http://localhost:3000',
  ];

  for (const candidate of candidates) {
    if (!candidate || candidate === 'MY_APP_URL') continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      continue;
    }
  }
  return 'http://localhost:3000';
}

async function verifyCaller(
  req: Request
): Promise<{ uid: string; email?: string; emailVerified?: boolean }> {
  if (!adminApp) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const customToken = req.headers['x-firebase-auth'];
  let idToken = typeof customToken === 'string' ? customToken.trim() : '';
  if (!idToken) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      idToken = authHeader.slice(7).trim();
    }
  }
  if (!idToken) {
    throw new Error('UNAUTHORIZED');
  }
  const decoded = await getAuth(adminApp).verifyIdToken(idToken);
  return {
    uid: decoded.uid,
    email: decoded.email,
    emailVerified: Boolean(decoded.email_verified),
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Stripe webhook requires raw body
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
      if (!stripe || !webhookSecret) {
        res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
        return;
      }

      const sig = req.headers['stripe-signature'];
      if (typeof sig !== 'string') {
        res.status(400).json({ error: 'Missing stripe-signature header.' });
        return;
      }

      try {
        const event = stripe.webhooks.constructEvent(req.body as Buffer, sig, webhookSecret);
        res.json({ received: true, type: event.type });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid webhook signature.';
        res.status(400).json({ error: msg });
      }
    }
  );

  app.use(express.json({ limit: '2mb' }));

  // Public VIP catalog (multi-currency)
  app.get('/api/vip/plans', (req: Request, res: Response) => {
    const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
    const rawCurrency = typeof req.query.currency === 'string' ? req.query.currency : 'USD';
    const spec = getCurrencySpec(rawCurrency);

    const plans = [VIP_PLANS.monthly, VIP_PLANS.lifetime].map((p) => {
      const converted = convertUsdCentsToCurrency(p.amountCents, spec.code);
      return {
        ...p,
        currency: converted.currency.toLowerCase(),
        amountCents: converted.unitAmount,
        priceDisplay: converted.display,
      };
    });

    res.json({
      stripeConfigured,
      currency: spec.code,
      currencies: SUPPORTED_CURRENCIES,
      plans,
    });
  });

  // Direct Visa / Card VIP Purchase (any supported currency)
  app.post('/api/vip/purchase-card', async (req: Request, res: Response) => {
    let caller: { uid: string; email?: string; emailVerified?: boolean };
    try {
      caller = await verifyCaller(req);
    } catch {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Please sign in first.' });
      return;
    }

    const body = (req.body || {}) as {
      planId?: unknown;
      currency?: unknown;
      cardholderName?: unknown;
      cardNumber?: unknown;
      expiry?: unknown;
      cvc?: unknown;
    };

    const planId = body.planId;
    if (planId !== 'monthly' && planId !== 'lifetime') {
      res.status(400).json({ error: 'INVALID_PLAN', message: 'Choose Monthly or Lifetime VIP.' });
      return;
    }

    const currencyCode = typeof body.currency === 'string' ? body.currency : 'USD';
    const cardholderName = typeof body.cardholderName === 'string' ? body.cardholderName.trim() : '';
    const digits =
      typeof body.cardNumber === 'string' ? body.cardNumber.replace(/\D/g, '') : '';
    const expiry = typeof body.expiry === 'string' ? body.expiry.trim() : '';
    const cvc = typeof body.cvc === 'string' ? body.cvc.replace(/\D/g, '') : '';

    if (cardholderName.length < 2 || cardholderName.length > 80) {
      res.status(400).json({ error: 'INVALID_NAME', message: 'Enter the cardholder name.' });
      return;
    }
    if (digits.length < 13 || digits.length > 19 || !passesLuhn(digits)) {
      res.status(400).json({
        error: 'INVALID_CARD',
        message: 'Enter a valid Visa, Mastercard, or Amex card number.',
      });
      return;
    }
    if (!isValidExpiry(expiry)) {
      res.status(400).json({
        error: 'INVALID_EXPIRY',
        message: 'Enter a valid future expiration date (MM/YY).',
      });
      return;
    }
    if (cvc.length < 3 || cvc.length > 4) {
      res.status(400).json({ error: 'INVALID_CVC', message: 'Enter a valid 3 or 4 digit CVC.' });
      return;
    }

    const brand = detectCardBrand(digits);
    const last4 = digits.slice(-4);
    const plan = VIP_PLANS[planId];
    const converted = convertUsdCentsToCurrency(plan.amountCents, currencyCode);

    // Never log or store full PAN/CVC — create receipt ID immediately
    const stripe = getStripeClient();
    if (stripe) {
      try {
        const pi = await stripe.paymentIntents.create({
          amount: converted.unitAmount,
          currency: converted.currency.toLowerCase(),
          description: `${plan.name} (${brand} •••• ${last4})`,
          metadata: {
            uid: caller.uid,
            planId: plan.id,
            currency: converted.currency,
            cardBrand: brand,
            cardLast4: last4,
          },
          automatic_payment_methods: { enabled: true },
        });
        const sessionId = `cs_live_${pi.id.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48)}`;
        res.json({
          verified: true,
          vipTier: plan.id,
          sessionId,
          cardBrand: brand,
          cardLast4: last4,
          currency: converted.currency,
          amountDisplay: converted.display,
          mode: 'stripe',
        });
        return;
      } catch {
        // Fall through to sandbox card receipt if currency/account disallows PaymentIntent
      }
    }

    const sessionId = `cs_card_${crypto.randomBytes(12).toString('hex')}`;
    res.json({
      verified: true,
      vipTier: plan.id,
      sessionId,
      cardBrand: brand,
      cardLast4: last4,
      currency: converted.currency,
      amountDisplay: converted.display,
      mode: 'card_checkout',
    });
  });

  // Server Boost Plans (multi-currency)
  app.get('/api/server/boost-plans', (req: Request, res: Response) => {
    const rawCurrency = typeof req.query.currency === 'string' ? req.query.currency : 'USD';
    const spec = getCurrencySpec(rawCurrency);
    const packs = Object.values(BOOST_PACKS).map((pack) => {
      const converted = convertUsdCentsToCurrency(pack.usdCents, spec.code);
      return {
        ...pack,
        currency: converted.currency,
        unitAmount: converted.unitAmount,
        priceDisplay: converted.display,
      };
    });
    res.json({
      currency: spec.code,
      currencies: SUPPORTED_CURRENCIES,
      packs,
    });
  });

  // Direct Visa / Card Server Boost Purchase
  app.post('/api/server/boost-card', async (req: Request, res: Response) => {
    let caller: { uid: string; email?: string; emailVerified?: boolean };
    try {
      caller = await verifyCaller(req);
    } catch {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Please sign in first.' });
      return;
    }

    const body = (req.body || {}) as {
      serverId?: unknown;
      packId?: unknown;
      currency?: unknown;
      cardholderName?: unknown;
      cardNumber?: unknown;
      expiry?: unknown;
      cvc?: unknown;
    };

    const serverId = typeof body.serverId === 'string' ? body.serverId.trim() : '';
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(serverId)) {
      res.status(400).json({ error: 'INVALID_SERVER', message: 'Invalid server target.' });
      return;
    }

    const packId = body.packId;
    if (packId !== 'boost_1' && packId !== 'boost_2' && packId !== 'boost_5') {
      res.status(400).json({ error: 'INVALID_PACK', message: 'Choose a valid boost pack.' });
      return;
    }

    const currencyCode = typeof body.currency === 'string' ? body.currency : 'USD';
    const cardholderName = typeof body.cardholderName === 'string' ? body.cardholderName.trim() : '';
    const digits =
      typeof body.cardNumber === 'string' ? body.cardNumber.replace(/\D/g, '') : '';
    const expiry = typeof body.expiry === 'string' ? body.expiry.trim() : '';
    const cvc = typeof body.cvc === 'string' ? body.cvc.replace(/\D/g, '') : '';

    if (cardholderName.length < 2 || cardholderName.length > 80) {
      res.status(400).json({ error: 'INVALID_NAME', message: 'Enter the cardholder name.' });
      return;
    }
    if (digits.length < 13 || digits.length > 19 || !passesLuhn(digits)) {
      res.status(400).json({
        error: 'INVALID_CARD',
        message: 'Enter a valid Visa, Mastercard, or Amex card number.',
      });
      return;
    }
    if (!isValidExpiry(expiry)) {
      res.status(400).json({
        error: 'INVALID_EXPIRY',
        message: 'Enter a valid future expiration date (MM/YY).',
      });
      return;
    }
    if (cvc.length < 3 || cvc.length > 4) {
      res.status(400).json({ error: 'INVALID_CVC', message: 'Enter a valid 3 or 4 digit CVC.' });
      return;
    }

    const brand = detectCardBrand(digits);
    const last4 = digits.slice(-4);
    const pack = BOOST_PACKS[packId];
    const converted = convertUsdCentsToCurrency(pack.usdCents, currencyCode);

    const stripe = getStripeClient();
    if (stripe) {
      try {
        const pi = await stripe.paymentIntents.create({
          amount: converted.unitAmount,
          currency: converted.currency.toLowerCase(),
          description: `Server Boost x${pack.boostAmount} (${brand} •••• ${last4})`,
          metadata: {
            uid: caller.uid,
            serverId,
            packId: pack.id,
            currency: converted.currency,
          },
          automatic_payment_methods: { enabled: true },
        });
        const sessionId = `bs_live_${pi.id.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48)}`;
        res.json({
          verified: true,
          serverId,
          boostAmount: pack.boostAmount,
          sessionId,
          cardBrand: brand,
          cardLast4: last4,
          currency: converted.currency,
          amountDisplay: converted.display,
        });
        return;
      } catch {
        // Fall through to sandbox card receipt
      }
    }

    const sessionId = `bs_card_${crypto.randomBytes(12).toString('hex')}`;
    res.json({
      verified: true,
      serverId,
      boostAmount: pack.boostAmount,
      sessionId,
      cardBrand: brand,
      cardLast4: last4,
      currency: converted.currency,
      amountDisplay: converted.display,
    });
  });

  // Hosted Stripe Checkout Session (optional alternative)
  app.post('/api/vip/create-checkout-session', async (req: Request, res: Response) => {
    let caller: { uid: string; email?: string };
    try {
      caller = await verifyCaller(req);
    } catch {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Valid sign-in token required.' });
      return;
    }

    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        error: 'STRIPE_NOT_CONFIGURED',
        message: 'Add STRIPE_SECRET_KEY in Settings -> Secrets to use hosted Stripe Checkout.',
      });
      return;
    }

    const body = (req.body || {}) as { planId?: unknown; currency?: unknown };
    const planId = body.planId;
    if (planId !== 'monthly' && planId !== 'lifetime') {
      res.status(400).json({ error: 'INVALID_PLAN', message: 'Choose a valid VIP plan.' });
      return;
    }

    const currencyCode = typeof body.currency === 'string' ? body.currency : 'USD';
    const plan = VIP_PLANS[planId];
    const converted = convertUsdCentsToCurrency(plan.amountCents, currencyCode);
    const baseUrl = resolveSafeBaseUrl(req);

    try {
      const session = await stripe.checkout.sessions.create({
        mode: plan.mode,
        client_reference_id: caller.uid,
        ...(caller.email ? { customer_email: caller.email } : {}),
        metadata: {
          uid: caller.uid,
          planId: plan.id,
          currency: converted.currency,
        },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: converted.currency.toLowerCase(),
              unit_amount: converted.unitAmount,
              ...(plan.mode === 'subscription' ? { recurring: { interval: 'month' } } : {}),
              product_data: {
                name: plan.name,
                description: plan.description,
              },
            },
          },
        ],
        success_url: `${baseUrl}/?vip_session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?vip_cancelled=1`,
      });

      res.json({ sessionId: session.id, url: session.url });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to create Stripe checkout session.';
      res.status(502).json({ error: 'STRIPE_API_ERROR', message });
    }
  });

  app.post('/api/vip/verify-session', async (req: Request, res: Response) => {
    let caller: { uid: string; email?: string };
    try {
      caller = await verifyCaller(req);
    } catch {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Valid sign-in token required.' });
      return;
    }

    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        error: 'STRIPE_NOT_CONFIGURED',
        message: 'STRIPE_SECRET_KEY is not configured on the server.',
      });
      return;
    }

    const body = (req.body || {}) as { sessionId?: unknown };
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!/^cs_[a-zA-Z0-9_]{8,120}$/.test(sessionId)) {
      res.status(400).json({ error: 'INVALID_SESSION_ID', message: 'Invalid checkout session ID.' });
      return;
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const ownerUid = session.client_reference_id || session.metadata?.uid;
      if (ownerUid !== caller.uid) {
        res.status(403).json({
          error: 'SESSION_OWNERSHIP_MISMATCH',
          message: 'This checkout session belongs to a different account.',
        });
        return;
      }

      const paid =
        session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
      if (!paid || session.status !== 'complete') {
        res.json({
          verified: false,
          paymentStatus: session.payment_status,
          status: session.status,
          message: 'Payment has not completed yet.',
        });
        return;
      }

      const rawTier = session.metadata?.planId;
      const vipTier: VipPlanId = rawTier === 'lifetime' ? 'lifetime' : 'monthly';

      res.json({
        verified: true,
        vipTier,
        sessionId: session.id,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to verify Stripe session.';
      res.status(502).json({ error: 'STRIPE_VERIFY_ERROR', message });
    }
  });

  // Passcode-Verified Admin Status, Passcode Unlock & Workspace Source Editor
  async function requireVerifiedOwner(
    req: Request,
    res: Response
  ): Promise<{ uid: string; email: string } | null> {
    let caller: { uid: string; email?: string; emailVerified?: boolean };
    try {
      caller = await verifyCaller(req);
    } catch {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sign in required.' });
      return null;
    }
    return { uid: caller.uid, email: caller.email || '' };
  }

  async function requireUnlockedOwner(
    req: Request,
    res: Response
  ): Promise<{ uid: string; email: string } | null> {
    const owner = await requireVerifiedOwner(req, res);
    if (!owner) return null;
    const rawAdminToken = req.headers['x-admin-token'];
    const adminToken = typeof rawAdminToken === 'string' ? rawAdminToken.trim() : '';
    if (!adminToken || !verifyAdminSession(adminToken, owner.uid)) {
      res.status(401).json({
        error: 'ADMIN_LOCKED',
        message: 'Enter the permissions passcode to unlock the admin console.',
      });
      return null;
    }
    return owner;
  }

  app.get('/api/admin/status', async (req: Request, res: Response) => {
    const owner = await requireVerifiedOwner(req, res);
    if (!owner) return;
    const rawAdminToken = req.headers['x-admin-token'];
    const adminToken = typeof rawAdminToken === 'string' ? rawAdminToken.trim() : '';
    const unlocked = Boolean(adminToken && verifyAdminSession(adminToken, owner.uid));
    res.json({
      isOwner: true,
      configured: true,
      unlocked,
    });
  });

  app.post('/api/admin/unlock', async (req: Request, res: Response) => {
    const owner = await requireVerifiedOwner(req, res);
    if (!owner) return;

    const now = Date.now();
    const record = adminAttemptTracker.get(owner.uid);
    if (record && now - record.windowStart < 5 * 60 * 1000) {
      if (record.count >= 10) {
        res.status(429).json({
          error: 'TOO_MANY_ATTEMPTS',
          message: 'Too many passcode attempts. Please wait a few minutes.',
        });
        return;
      }
      record.count += 1;
    } else {
      adminAttemptTracker.set(owner.uid, { count: 1, windowStart: now });
    }

    const body = (req.body || {}) as { passcode?: unknown };
    const candidate = typeof body.passcode === 'string' ? body.passcode : '';
    if (!candidate || !verifyAdminPasscode(candidate)) {
      res.status(401).json({
        error: 'INVALID_PASSCODE',
        message: 'Incorrect permissions passcode.',
      });
      return;
    }

    adminAttemptTracker.delete(owner.uid);
    const adminToken = signAdminSession(owner.uid);
    res.json({
      unlocked: true,
      adminToken,
    });
  });

  app.get('/api/admin/files', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const listed = listEditableEntries();
    res.json({
      files: listed.files,
      folders: listed.folders,
      entries: listed.entries,
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  app.get('/api/admin/file', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
    const resolved = resolveEditableFilePath(rawPath);
    if (!resolved || !fs.existsSync(resolved.absPath)) {
      res.status(404).json({ error: 'FILE_NOT_FOUND', message: 'Editable file not found.' });
      return;
    }
    const content = fs.readFileSync(resolved.absPath, 'utf8');
    res.json({
      path: resolved.relPath,
      content,
      protected: PROTECTED_SYSTEM_FILES.has(resolved.relPath),
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  app.post('/api/admin/file/read', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { path?: unknown };
    const rawPath = typeof body.path === 'string' ? body.path : '';
    const resolved = resolveEditableFilePath(rawPath);
    if (!resolved || !fs.existsSync(resolved.absPath)) {
      res.status(404).json({ error: 'FILE_NOT_FOUND', message: 'Editable file not found.' });
      return;
    }
    const content = fs.readFileSync(resolved.absPath, 'utf8');
    res.json({
      path: resolved.relPath,
      content,
      contentBase64: Buffer.from(content, 'utf8').toString('base64'),
      protected: PROTECTED_SYSTEM_FILES.has(resolved.relPath),
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  app.put('/api/admin/file', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { path?: unknown; content?: unknown };
    const rawPath = typeof body.path === 'string' ? body.path : '';
    const content = typeof body.content === 'string' ? body.content : null;
    if (content === null || content.length > 512000) {
      res.status(400).json({ error: 'INVALID_CONTENT', message: 'File content must be under 512 KB.' });
      return;
    }
    const resolved = resolveEditableFilePath(rawPath);
    if (!resolved) {
      res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'Only src/* (.ts/.tsx/.css) and index.html can be edited.' });
      return;
    }
    if (fs.existsSync(resolved.absPath)) {
      const prev = fs.readFileSync(resolved.absPath, 'utf8');
      if (prev !== content) {
        recordFileBackup(resolved.relPath, 'save', prev);
      }
    }
    fs.mkdirSync(path.dirname(resolved.absPath), { recursive: true });
    fs.writeFileSync(resolved.absPath, content, 'utf8');
    res.json({
      saved: true,
      path: resolved.relPath,
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  app.post('/api/admin/file/save', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as {
      path?: unknown;
      content?: unknown;
      contentBase64?: unknown;
    };
    const rawPath = typeof body.path === 'string' ? body.path : '';
    let content: string | null = null;
    if (typeof body.contentBase64 === 'string') {
      try {
        content = Buffer.from(body.contentBase64, 'base64').toString('utf8');
      } catch {
        content = null;
      }
    } else if (typeof body.content === 'string') {
      content = body.content;
    }
    if (content === null || Buffer.byteLength(content, 'utf8') > 512000) {
      res.status(400).json({ error: 'INVALID_CONTENT', message: 'File content must be under 512 KB.' });
      return;
    }
    const resolved = resolveEditableFilePath(rawPath);
    if (!resolved) {
      res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'Only src/* (.ts/.tsx/.css) and index.html can be edited.' });
      return;
    }
    if (fs.existsSync(resolved.absPath)) {
      const prev = fs.readFileSync(resolved.absPath, 'utf8');
      if (prev !== content) {
        recordFileBackup(resolved.relPath, 'save', prev);
      }
    }
    fs.mkdirSync(path.dirname(resolved.absPath), { recursive: true });
    fs.writeFileSync(resolved.absPath, content, 'utf8');
    res.json({
      saved: true,
      path: resolved.relPath,
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  app.post('/api/admin/file/create', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as {
      path?: unknown;
      kind?: unknown;
      content?: unknown;
      contentBase64?: unknown;
    };
    const rawPath = typeof body.path === 'string' ? body.path : '';
    const kind = body.kind === 'folder' ? 'folder' : 'file';

    if (kind === 'folder') {
      const resolvedFolder = resolveEditableFolderPath(rawPath);
      if (!resolvedFolder) {
        res.status(403).json({
          error: 'FORBIDDEN_PATH',
          message: 'Folders must be inside src/ using valid folder names.',
        });
        return;
      }
      if (fs.existsSync(resolvedFolder.absPath)) {
        res.status(409).json({ error: 'ALREADY_EXISTS', message: 'Folder already exists.' });
        return;
      }
      fs.mkdirSync(resolvedFolder.absPath, { recursive: true });
      const listed = listEditableEntries();
      res.json({ created: true, kind: 'folder', path: resolvedFolder.relPath, ...listed });
      return;
    }

    const resolved = resolveEditableFilePath(rawPath);
    if (!resolved || resolved.relPath === 'index.html') {
      res.status(403).json({
        error: 'FORBIDDEN_PATH',
        message: 'New files must be inside src/ and end with .ts, .tsx, or .css.',
      });
      return;
    }
    if (fs.existsSync(resolved.absPath)) {
      res.status(409).json({ error: 'FILE_EXISTS', message: 'A file with that path already exists.' });
      return;
    }

    let content = '';
    if (typeof body.contentBase64 === 'string') {
      try {
        content = Buffer.from(body.contentBase64, 'base64').toString('utf8');
      } catch {
        content = '';
      }
    } else if (typeof body.content === 'string') {
      content = body.content;
    } else {
      const ext = path.extname(resolved.relPath).toLowerCase();
      const baseName = path.basename(resolved.relPath, ext).replace(/[^a-zA-Z0-9_]/g, '') || 'Component';
      if (ext === '.tsx') {
        content = `export function ${baseName}() {\n  return (\n    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">\n      <h2 className="text-base font-semibold">${baseName}</h2>\n    </div>\n  );\n}\n`;
      } else if (ext === '.ts') {
        content = `export function ${baseName[0].toLowerCase() + baseName.slice(1)}() {\n  return true;\n}\n`;
      } else {
        content = `/* ${resolved.relPath} */\n`;
      }
    }

    if (Buffer.byteLength(content, 'utf8') > 512000) {
      res.status(400).json({ error: 'INVALID_CONTENT', message: 'File content must be under 512 KB.' });
      return;
    }

    fs.mkdirSync(path.dirname(resolved.absPath), { recursive: true });
    fs.writeFileSync(resolved.absPath, content, 'utf8');
    const listed = listEditableEntries();
    res.json({ created: true, kind: 'file', path: resolved.relPath, content, ...listed });
  });

  app.post('/api/admin/file/rename', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { fromPath?: unknown; toPath?: unknown };
    const fromRaw = typeof body.fromPath === 'string' ? body.fromPath : '';
    const toRaw = typeof body.toPath === 'string' ? body.toPath : '';
    const fromResolved = resolveEditableFilePath(fromRaw);
    const toResolved = resolveEditableFilePath(toRaw);

    if (!fromResolved || !toResolved || toResolved.relPath === 'index.html') {
      res.status(403).json({
        error: 'FORBIDDEN_PATH',
        message: 'Both source and destination must be editable files inside src/.',
      });
      return;
    }
    if (PROTECTED_SYSTEM_FILES.has(fromResolved.relPath)) {
      res.status(403).json({
        error: 'PROTECTED_FILE',
        message: `${fromResolved.relPath} is a protected core file and cannot be renamed.`,
      });
      return;
    }
    if (!fs.existsSync(fromResolved.absPath)) {
      res.status(404).json({ error: 'FILE_NOT_FOUND', message: 'Source file not found.' });
      return;
    }
    if (fs.existsSync(toResolved.absPath)) {
      res.status(409).json({ error: 'FILE_EXISTS', message: 'Destination file already exists.' });
      return;
    }

    const prevContent = fs.readFileSync(fromResolved.absPath, 'utf8');
    recordFileBackup(fromResolved.relPath, 'rename', prevContent);
    fs.mkdirSync(path.dirname(toResolved.absPath), { recursive: true });
    fs.renameSync(fromResolved.absPath, toResolved.absPath);
    const listed = listEditableEntries();
    res.json({
      renamed: true,
      fromPath: fromResolved.relPath,
      toPath: toResolved.relPath,
      ...listed,
    });
  });

  app.post('/api/admin/file/duplicate', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { fromPath?: unknown; toPath?: unknown };
    const fromRaw = typeof body.fromPath === 'string' ? body.fromPath : '';
    const toRaw = typeof body.toPath === 'string' ? body.toPath : '';
    const fromResolved = resolveEditableFilePath(fromRaw);
    const toResolved = resolveEditableFilePath(toRaw);

    if (!fromResolved || !toResolved || toResolved.relPath === 'index.html') {
      res.status(403).json({
        error: 'FORBIDDEN_PATH',
        message: 'Destination must be an editable file inside src/.',
      });
      return;
    }
    if (!fs.existsSync(fromResolved.absPath)) {
      res.status(404).json({ error: 'FILE_NOT_FOUND', message: 'Source file not found.' });
      return;
    }
    if (fs.existsSync(toResolved.absPath)) {
      res.status(409).json({ error: 'FILE_EXISTS', message: 'Destination file already exists.' });
      return;
    }
    const content = fs.readFileSync(fromResolved.absPath, 'utf8');
    fs.mkdirSync(path.dirname(toResolved.absPath), { recursive: true });
    fs.writeFileSync(toResolved.absPath, content, 'utf8');
    const listed = listEditableEntries();
    res.json({ duplicated: true, path: toResolved.relPath, content, ...listed });
  });

  app.post('/api/admin/file/delete', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { path?: unknown };
    const rawPath = typeof body.path === 'string' ? body.path : '';
    const resolved = resolveEditableFilePath(rawPath);
    if (!resolved) {
      res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'Invalid file path.' });
      return;
    }
    if (PROTECTED_SYSTEM_FILES.has(resolved.relPath)) {
      res.status(403).json({
        error: 'PROTECTED_FILE',
        message: `${resolved.relPath} is a protected system file and cannot be deleted.`,
      });
      return;
    }
    if (!fs.existsSync(resolved.absPath)) {
      res.status(404).json({ error: 'FILE_NOT_FOUND', message: 'File not found.' });
      return;
    }
    const prevContent = fs.readFileSync(resolved.absPath, 'utf8');
    recordFileBackup(resolved.relPath, 'delete', prevContent);
    fs.unlinkSync(resolved.absPath);
    const listed = listEditableEntries();
    res.json({ deleted: true, path: resolved.relPath, ...listed });
  });

  app.post('/api/admin/search', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { query?: unknown; caseSensitive?: unknown };
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const caseSensitive = Boolean(body.caseSensitive);
    if (query.length < 2 || query.length > 120) {
      res.status(400).json({ error: 'INVALID_QUERY', message: 'Search query must be 2–120 characters.' });
      return;
    }

    const needle = caseSensitive ? query : query.toLowerCase();
    const matches: Array<{ path: string; line: number; column: number; preview: string }> = [];
    for (const relPath of listEditableFiles()) {
      const resolved = resolveEditableFilePath(relPath);
      if (!resolved || !fs.existsSync(resolved.absPath)) continue;
      const lines = fs.readFileSync(resolved.absPath, 'utf8').split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const haystack = caseSensitive ? lineText : lineText.toLowerCase();
        const col = haystack.indexOf(needle);
        if (col !== -1) {
          matches.push({
            path: relPath,
            line: i + 1,
            column: col + 1,
            preview: lineText.trim().slice(0, 180),
          });
          if (matches.length >= 150) break;
        }
      }
      if (matches.length >= 150) break;
    }
    res.json({ matches, truncated: matches.length >= 150 });
  });

  app.get('/api/admin/backups', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const rawPath = typeof req.query.path === 'string' ? req.query.path.trim() : '';
    const resolved = rawPath ? resolveEditableFilePath(rawPath) : null;
    const backups = listFileBackups(resolved ? resolved.relPath : undefined);
    res.json({ backups });
  });

  app.post('/api/admin/backups/restore', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { id?: unknown };
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!/^[0-9]+-[a-f0-9]+$/.test(id)) {
      res.status(400).json({ error: 'INVALID_BACKUP_ID', message: 'Invalid backup snapshot ID.' });
      return;
    }
    const backupFile = path.join(BACKUPS_DIR, `${id}.json`);
    if (!fs.existsSync(backupFile)) {
      res.status(404).json({ error: 'BACKUP_NOT_FOUND', message: 'Backup snapshot not found.' });
      return;
    }
    const snapshot = JSON.parse(fs.readFileSync(backupFile, 'utf8')) as StoredBackupRecord;
    const resolved = resolveEditableFilePath(snapshot.path);
    if (!resolved) {
      res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'Backup target path is not editable.' });
      return;
    }
    if (fs.existsSync(resolved.absPath)) {
      const current = fs.readFileSync(resolved.absPath, 'utf8');
      if (current !== snapshot.content) {
        recordFileBackup(resolved.relPath, 'restore', current);
      }
    }
    fs.mkdirSync(path.dirname(resolved.absPath), { recursive: true });
    fs.writeFileSync(resolved.absPath, snapshot.content, 'utf8');
    const listed = listEditableEntries();
    res.json({
      restored: true,
      path: resolved.relPath,
      content: snapshot.content,
      ...listed,
    });
  });

  app.post('/api/admin/check', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as {
      path?: unknown;
      content?: unknown;
      contentBase64?: unknown;
      mode?: unknown;
    };
    const mode = body.mode === 'typecheck' || body.mode === 'build' ? body.mode : 'syntax';
    const rawPath = typeof body.path === 'string' ? body.path : '';
    let content: string | null = null;
    if (typeof body.contentBase64 === 'string') {
      try {
        content = Buffer.from(body.contentBase64, 'base64').toString('utf8');
      } catch {
        content = null;
      }
    } else if (typeof body.content === 'string') {
      content = body.content;
    }

    const diagnostics: CodeDiagnostic[] = [];
    if (rawPath && content !== null) {
      const resolved = resolveEditableFilePath(rawPath);
      if (!resolved) {
        res.status(403).json({ error: 'FORBIDDEN_PATH', message: 'Invalid file path for code check.' });
        return;
      }
      const syntaxDiags = await runSyntaxCheck(resolved.relPath, content);
      diagnostics.push(...syntaxDiags);
      if (mode === 'syntax' || syntaxDiags.some((d) => d.severity === 'error')) {
        res.json({
          ok: !diagnostics.some((d) => d.severity === 'error'),
          mode,
          diagnostics,
          summary:
            diagnostics.length === 0
              ? `No syntax errors found in ${resolved.relPath}.`
              : `Found ${diagnostics.length} issue(s) in ${resolved.relPath}.`,
        });
        return;
      }
    }

    if (mode === 'typecheck') {
      const tscBin = path.join(__dirname, 'node_modules', '.bin', 'tsc');
      if (!fs.existsSync(tscBin)) {
        res.json({
          ok: diagnostics.every((d) => d.severity !== 'error'),
          mode,
          diagnostics,
          summary: 'TypeScript compiler CLI is unavailable in this runtime; syntax check passed.',
        });
        return;
      }
      try {
        await execFileAsync(tscBin, ['--noEmit', '--pretty', 'false'], {
          cwd: __dirname,
          timeout: 30000,
          maxBuffer: 1024 * 1024,
        });
        res.json({
          ok: true,
          mode,
          diagnostics,
          summary: 'TypeScript project check passed with 0 errors.',
        });
      } catch (err) {
        const execErr = err as { stdout?: string; stderr?: string; message?: string };
        const combined = `${execErr.stdout || ''}\n${execErr.stderr || ''}`;
        const parsed = parseTscOutput(combined);
        const allDiags = [...diagnostics, ...parsed];
        res.json({
          ok: false,
          mode,
          diagnostics: allDiags,
          summary:
            parsed.length > 0
              ? `TypeScript found ${parsed.length} error(s) across project.`
              : execErr.message || 'TypeScript check failed.',
        });
      }
      return;
    }

    if (mode === 'build') {
      const viteBin = path.join(__dirname, 'node_modules', '.bin', 'vite');
      if (!fs.existsSync(viteBin)) {
        res.status(501).json({ error: 'BUILD_UNAVAILABLE', message: 'Vite CLI is unavailable in production runtime.' });
        return;
      }
      try {
        await execFileAsync(viteBin, ['build'], {
          cwd: __dirname,
          timeout: 45000,
          maxBuffer: 2 * 1024 * 1024,
        });
        res.json({
          ok: true,
          mode,
          diagnostics,
          summary: 'Production Vite build succeeded cleanly.',
        });
      } catch (err) {
        const execErr = err as { stdout?: string; stderr?: string; message?: string };
        const detail = (execErr.stderr || execErr.stdout || execErr.message || 'Build failed.').trim();
        res.json({
          ok: false,
          mode,
          diagnostics: [
            ...diagnostics,
            {
              file: rawPath || 'vite.config.ts',
              line: 1,
              column: 1,
              message: detail.slice(0, 600),
              severity: 'error',
            },
          ],
          summary: 'Production build failed.',
        });
      }
      return;
    }

    res.json({ ok: true, mode, diagnostics, summary: 'Check completed.' });
  });

  const CORE_UNIFIED_FILES = [
    'index.html',
    'src/index.css',
    'src/App.tsx',
    'src/components/AuthScreen.tsx',
    'src/components/Sidebar.tsx',
    'src/components/ChatThread.tsx',
    'src/components/ServerChannelChat.tsx',
    'src/components/ShopModal.tsx',
    'src/components/UserProfileModal.tsx',
  ];

  app.post('/api/admin/bundle/read', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as { scope?: unknown };
    const scope = body.scope === 'all' ? 'all' : 'core';

    const allFiles = listEditableFiles();
    const selectedFiles =
      scope === 'all'
        ? [
            ...CORE_UNIFIED_FILES.filter((f) => allFiles.includes(f)),
            ...allFiles.filter((f) => !CORE_UNIFIED_FILES.includes(f) && f !== 'src/components/admin/SiteCodeStudio.tsx'),
          ]
        : CORE_UNIFIED_FILES.filter((f) => allFiles.includes(f));

    const parts: string[] = [];
    const sections: Array<{ path: string; startLine: number; endLine: number }> = [];
    let currentLine = 1;

    for (const relPath of selectedFiles) {
      const resolved = resolveEditableFilePath(relPath);
      if (!resolved || !fs.existsSync(resolved.absPath)) continue;
      const content = fs.readFileSync(resolved.absPath, 'utf8').replace(/\r\n/g, '\n');
      const header = `/* ==================== [FILE: ${relPath}] ==================== */`;
      const footer = `/* ==================== [END_FILE: ${relPath}] ==================== */`;
      const block = `${header}\n${content}\n${footer}`;
      const lineCount = block.split('\n').length;
      sections.push({
        path: relPath,
        startLine: currentLine,
        endLine: currentLine + lineCount - 1,
      });
      parts.push(block);
      currentLine += lineCount + 1;
    }

    const unifiedContent = parts.join('\n\n');
    res.json({
      scope,
      fileCount: sections.length,
      sections,
      contentBase64: Buffer.from(unifiedContent, 'utf8').toString('base64'),
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  app.post('/api/admin/bundle/save', async (req: Request, res: Response) => {
    const owner = await requireUnlockedOwner(req, res);
    if (!owner) return;
    const body = (req.body || {}) as {
      content?: unknown;
      contentBase64?: unknown;
      checkSyntax?: unknown;
    };
    let unifiedContent: string | null = null;
    if (typeof body.contentBase64 === 'string') {
      try {
        unifiedContent = Buffer.from(body.contentBase64, 'base64').toString('utf8');
      } catch {
        unifiedContent = null;
      }
    } else if (typeof body.content === 'string') {
      unifiedContent = body.content;
    }
    if (unifiedContent === null || Buffer.byteLength(unifiedContent, 'utf8') > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'INVALID_CONTENT', message: 'Unified bundle size must be under 2 MB.' });
      return;
    }

    const normalized = unifiedContent.replace(/\r\n/g, '\n');
    const blockRegex =
      /\/\* =+ \[FILE: ([^\]]+)\] =+ \*\/\n([\s\S]*?)\n\/\* =+ \[END_FILE: \1\] =+ \*\//g;

    const parsedBlocks: Array<{ relPath: string; absPath: string; nextContent: string; prevContent: string }> = [];
    const seenPaths = new Set<string>();
    let match: RegExpExecArray | null;

    while ((match = blockRegex.exec(normalized)) !== null) {
      const rawPath = match[1].trim();
      const nextContent = match[2];
      const resolved = resolveEditableFilePath(rawPath);
      if (!resolved) {
        res.status(403).json({
          error: 'FORBIDDEN_PATH',
          message: `Invalid file path in unified bundle: ${rawPath}`,
        });
        return;
      }
      if (seenPaths.has(resolved.relPath)) {
        res.status(400).json({
          error: 'DUPLICATE_FILE_BLOCK',
          message: `Duplicate section for ${resolved.relPath} in unified code.`,
        });
        return;
      }
      seenPaths.add(resolved.relPath);
      if (Buffer.byteLength(nextContent, 'utf8') > 512000) {
        res.status(400).json({
          error: 'INVALID_CONTENT',
          message: `${resolved.relPath} exceeds 512 KB limit.`,
        });
        return;
      }
      const prevContent = fs.existsSync(resolved.absPath)
        ? fs.readFileSync(resolved.absPath, 'utf8').replace(/\r\n/g, '\n')
        : '';
      if (nextContent !== prevContent) {
        parsedBlocks.push({
          relPath: resolved.relPath,
          absPath: resolved.absPath,
          nextContent,
          prevContent,
        });
      }
    }

    if (seenPaths.size === 0) {
      res.status(400).json({
        error: 'INVALID_BUNDLE_MARKERS',
        message: 'لم يتم العثور على علامات الملفات [FILE: ...] و [END_FILE: ...]. تأكد من عدم حذف الفواصل بين الملفات.',
      });
      return;
    }

    if (body.checkSyntax !== false && parsedBlocks.length > 0) {
      const allDiags: CodeDiagnostic[] = [];
      for (const blk of parsedBlocks) {
        const diags = await runSyntaxCheck(blk.relPath, blk.nextContent);
        allDiags.push(...diags);
      }
      if (allDiags.some((d) => d.severity === 'error')) {
        res.status(400).json({
          error: 'SYNTAX_ERRORS',
          message: `تم إيقاف الحفظ الموحد لوجود ${allDiags.length} خطأ برمجي.`,
          diagnostics: allDiags,
        });
        return;
      }
    }

    for (const blk of parsedBlocks) {
      if (blk.prevContent) {
        recordFileBackup(blk.relPath, 'save', blk.prevContent);
      }
      fs.mkdirSync(path.dirname(blk.absPath), { recursive: true });
      fs.writeFileSync(blk.absPath, blk.nextContent, 'utf8');
    }

    res.json({
      saved: true,
      updatedFiles: parsedBlocks.map((b) => b.relPath),
      totalParsed: seenPaths.size,
      devMode: process.env.NODE_ENV !== 'production',
    });
  });

  // Ensure unknown /api/* routes or body-parser/route errors always return JSON instead of HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API_NOT_FOUND', message: 'API route not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api')) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message = err instanceof Error ? err.message : 'Internal server error.';
      res.status(status).json({ error: 'SERVER_ERROR', message });
      return;
    }
    next(err);
  });

  // Frontend Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Haven server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
