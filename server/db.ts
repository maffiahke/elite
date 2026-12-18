import { neon } from '@neondatabase/serverless';
import { AdminData, AdminLedgerTxn, AdminUserAccount } from '../src/types/admin';
import { PublicSettings, UserAccount } from '../src/types/market';
import { buildAdminData, normalizeAdminData } from '../src/data/adminSeed';

// All platform state (users, txns, settings, payment creds, M-Pesa STK
// sessions, messages feed, push tokens) lives in Neon Postgres — the only
// store. There is deliberately no file fallback: serverless filesystems are
// read-only/ephemeral, and a silent fallback is what breaks saves in prod.

export type TillType = 'paybill' | 'buygoods';
export type StkStatus = 'pending' | 'completed' | 'failed';

export type StkProvider = 'daraja' | 'stackhero';

export interface MpesaStkSession {
  checkoutRequestId: string;
  merchantRequestId: string;
  phone: string;
  amountKes: number;
  tillType: TillType;
  status: StkStatus;
  /** Which gateway initiated this push — decides how status queries/webhooks are handled. */
  provider?: StkProvider;
  resultCode?: number | string;
  resultDesc?: string;
  mpesaReceiptNumber?: string;
  transactionDate?: string;
  createdAt: number;
  lastQueriedAt: number;
}

type SqlClient = ReturnType<typeof neon>;
let sql: SqlClient | null = null;
let dbOnline = false;
let state: AdminData = buildAdminData();

export function isDbOnline(): boolean {
  return dbOnline;
}

function logPersistError(what: string, err: unknown): void {
  console.error(
    `[db] Neon persist failed (${what}):`,
    err instanceof Error ? err.message : err
  );
}

/** Non-null accessor — initDb() must have succeeded before any persist runs. */
function db(): SqlClient {
  if (!sql) throw new Error('[db] Neon not initialized — initDb() did not complete');
  return sql;
}

// ---- Per-user app state (trades, tickets, copy subscriptions, prefs) ----
// Replaces the old localStorage cache: the server is the only durable store.
export interface UserAppState {
  trades?: unknown[];
  txns?: unknown[];
  tickets?: unknown[];
  joinedTours?: string[];
  copyTraders?: unknown[];
  prefs?: Record<string, unknown>;
  scannerSeen?: Record<string, boolean>;
}

export async function getUserAppState(id: string): Promise<UserAppState | null> {
  const rows = (await db()`SELECT v FROM zfx_appstate WHERE id = ${id}`) as Array<{
    v: UserAppState;
  }>;
  return rows[0]?.v ?? null;
}

export async function saveUserAppState(id: string, state: UserAppState): Promise<void> {
  await db()`
    INSERT INTO zfx_appstate (id, v, updated_at) VALUES (${id}, ${JSON.stringify(state)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(state)}::jsonb, updated_at = now()
  `;
}

export async function deleteUserAppState(id: string): Promise<void> {
  await db()`DELETE FROM zfx_appstate WHERE id = ${id}`;
}

async function persistUser(id: string): Promise<void> {
  const user = state.users.find((u) => u.id === id);
  if (!user) {
    await db()`DELETE FROM zfx_users WHERE id = ${id}`;
  } else {
    await db()`
      INSERT INTO zfx_users (id, v) VALUES (${id}, ${JSON.stringify(user)}::jsonb)
      ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(user)}::jsonb
    `;
  }
}

async function persistTxn(id: string): Promise<void> {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) {
    await db()`DELETE FROM zfx_txns WHERE id = ${id}`;
  } else {
    await db()`
      INSERT INTO zfx_txns (id, v) VALUES (${id}, ${JSON.stringify(txn)}::jsonb)
      ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(txn)}::jsonb
    `;
  }
}

async function persistMeta(key: 'settings' | 'admin'): Promise<void> {
  const value = key === 'settings' ? state.settings : state.admin;
  await db()`
    INSERT INTO zfx_meta (k, v) VALUES (${key}, ${JSON.stringify(value)}::jsonb)
    ON CONFLICT (k) DO UPDATE SET v = ${JSON.stringify(value)}::jsonb
  `;
}

export async function initDb(): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes('YOUR_NEON_CONNECTION_STRING')) {
    throw new Error(
      'DATABASE_URL is required — all platform data is stored in Neon Postgres. '
      + 'Set it in .env (local) or in your Vercel project environment variables.'
    );
  }

  try {
    sql = neon(url);
    await db()`CREATE TABLE IF NOT EXISTS zfx_users (id TEXT PRIMARY KEY, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_txns (id TEXT PRIMARY KEY, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_meta (k TEXT PRIMARY KEY, v JSONB NOT NULL)`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_appstate (id TEXT PRIMARY KEY, v JSONB NOT NULL, updated_at timestamptz DEFAULT now())`;

    const userRows = (await db()`SELECT id, v FROM zfx_users ORDER BY created_at ASC`) as Array<{
      id: string;
      v: AdminUserAccount;
    }>;
    const txnRows = (await db()`SELECT id, v FROM zfx_txns ORDER BY created_at ASC`) as Array<{
      id: string;
      v: AdminLedgerTxn;
    }>;
    const metaRows = (await db()`SELECT k, v FROM zfx_meta`) as Array<{
      k: string;
      v: unknown;
    }>;

    const metaMap = new Map(metaRows.map((r) => [r.k, r.v]));
    if (metaMap.size === 0 && userRows.length === 0) {
      state = buildAdminData();
      await Promise.all([
        persistMeta('settings'),
        persistMeta('admin'),
        ...state.users.map((u) => persistUser(u.id)),
        ...state.txns.map((t) => persistTxn(t.id)),
      ]);
      console.log('[db] Neon connected — seeded fresh platform data');
    } else {
      state = normalizeAdminData({
        users: userRows.map((r) => r.v),
        txns: txnRows.map((r) => r.v).reverse(),
        settings: metaMap.get('settings') as PublicSettings | undefined,
        admin: metaMap.get('admin') as AdminData['admin'] | undefined,
      });
      const creds = metaMap.get('payment_creds') as PaymentCreds | undefined;
      if (creds) (state as AdminData & { paymentCreds?: PaymentCreds }).paymentCreds = creds;
      const emailCfg = metaMap.get('email_config') as EmailConfig | undefined;
      if (emailCfg) (state as AdminData & { emailConfig?: EmailConfig }).emailConfig = emailCfg;
      const fcmCfg = metaMap.get('fcm_config') as FcmConfig | undefined;
      if (fcmCfg) (state as AdminData & { fcmConfig?: FcmConfig }).fcmConfig = fcmCfg;
      console.log(
        `[db] Neon connected — loaded ${state.users.length} users, ${state.txns.length} txns`
      );
    }
    dbOnline = true;
  } catch (err) {
    sql = null;
    dbOnline = false;
    throw err instanceof Error
      ? err
      : new Error('[db] Neon connection failed: ' + String(err));
  }
}

export function getAdminState(): AdminData {
  return state;
}

export async function upsertUser(user: UserAccount, status: AdminUserAccount['status']): Promise<AdminUserAccount> {
  const idx = state.users.findIndex((u) => u.id === user.id || u.phone === user.phone);
  const entry: AdminUserAccount = { ...user, status } as AdminUserAccount;
  if (idx >= 0) {
    state.users[idx] = { ...state.users[idx], ...entry, status: state.users[idx].status };
  } else {
    state.users.unshift(entry);
  }
  await persistUser(entry.id);
  return state.users[Math.max(0, idx >= 0 ? idx : 0)];
}

export async function updateUser(id: string, patch: Partial<AdminUserAccount>): Promise<AdminUserAccount | null> {
  const idx = state.users.findIndex((u) => u.id === id);
  if (idx < 0) return null;
  state.users[idx] = { ...state.users[idx], ...patch };
  await persistUser(id);
  return state.users[idx];
}

export async function deleteUser(id: string): Promise<void> {
  state.users = state.users.filter((u) => u.id !== id);
  const removedTxns = state.txns.filter((t) => t.userId === id);
  state.txns = state.txns.filter((t) => t.userId !== id);
  await db()`DELETE FROM zfx_users WHERE id = ${id}`;
  await deleteUserAppState(id);
  for (const t of removedTxns) {
    await db()`DELETE FROM zfx_txns WHERE id = ${t.id}`;
  }
}

export async function insertTxn(txn: AdminLedgerTxn): Promise<void> {
  state.txns = [txn, ...state.txns].slice(0, 500);
  await persistTxn(txn.id);
}

export async function updateTxnStatus(
  id: string,
  status: AdminLedgerTxn['status'],
  note?: string
): Promise<AdminLedgerTxn | null> {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) return null;
  txn.status = status;
  txn.note = note ?? txn.note;
  txn.updatedAt = new Date().toISOString();
  await persistTxn(id);
  return txn;
}

export async function saveSettings(settings: PublicSettings): Promise<void> {
  state.settings = settings;
  await persistMeta('settings');
}

export async function saveAdminCreds(creds: AdminData['admin']): Promise<void> {
  state.admin = creds;
  await persistMeta('admin');
}

// ---- Server-side payment credentials (Daraja / NowPayments) ----
// Stored in the DB (zfx_meta 'payment_creds') and configured ONLY via the
// admin console — no env fallback. Secrets are never sent raw to clients.
export interface PaymentCreds {
  daraja: {
    env?: 'sandbox' | 'production';
    consumerKey?: string;
    consumerSecret?: string;
    passkey?: string;
    shortcodePaybill?: string;
    shortcodeBuygoods?: string;
    callbackUrl?: string;
  };
  // StackHero (https://stackhero.co.ke/docs) — alternative M-Pesa STK rails.
  // Credentials belong to a linked till/paybill/bank account in the merchant
  // portal; the webhook secret verifies X-StackHero-Signature callbacks.
  stackhero: {
    accountId?: string;
    secretKey?: string;
    webhookSecret?: string;
    callbackUrl?: string;
  };
  nowpayments: {
    apiKey?: string;
    baseUrl?: string;
    ipnCallbackUrl?: string;
  };
  // Which STK gateway /api/mpesa-stk uses. 'auto' prefers StackHero when it
  // is configured, falling back to Daraja.
  stkProvider?: 'auto' | 'daraja' | 'stackhero';
}

function credsState(): PaymentCreds {
  const meta = state as AdminData & { paymentCreds?: PaymentCreds };
  if (!meta.paymentCreds)
    meta.paymentCreds = { daraja: {}, stackhero: {}, nowpayments: {} };
  return meta.paymentCreds;
}

function envOr(value: string | undefined, envKey: string): string | undefined {
  const v = value?.trim();
  if (v) return v;
  const env = process.env[envKey]?.trim();
  return env || undefined;
}

export function getPaymentCreds(): PaymentCreds {
  const c = credsState();
  return {
    daraja: {
      env: c.daraja.env ?? 'sandbox',
      consumerKey: c.daraja.consumerKey?.trim() || undefined,
      consumerSecret: c.daraja.consumerSecret?.trim() || undefined,
      passkey: c.daraja.passkey?.trim() || undefined,
      shortcodePaybill: c.daraja.shortcodePaybill?.trim() || undefined,
      shortcodeBuygoods: c.daraja.shortcodeBuygoods?.trim() || undefined,
      callbackUrl: c.daraja.callbackUrl?.trim() || undefined,
    },
    stackhero: {
      accountId: c.stackhero.accountId?.trim() || undefined,
      secretKey: c.stackhero.secretKey?.trim() || undefined,
      webhookSecret: c.stackhero.webhookSecret?.trim() || undefined,
      callbackUrl: c.stackhero.callbackUrl?.trim() || undefined,
    },
    nowpayments: {
      apiKey: c.nowpayments.apiKey?.trim() || undefined,
      baseUrl: c.nowpayments.baseUrl?.trim() || 'https://api.nowpayments.io/v1',
      ipnCallbackUrl: c.nowpayments.ipnCallbackUrl?.trim() || undefined,
    },
    stkProvider: c.stkProvider === 'daraja' || c.stkProvider === 'stackhero' ? c.stkProvider : 'auto',
  };
}

export async function savePaymentCreds(patch: {
  daraja?: Partial<PaymentCreds['daraja']>;
  stackhero?: Partial<PaymentCreds['stackhero']>;
  nowpayments?: Partial<PaymentCreds['nowpayments']>;
  stkProvider?: PaymentCreds['stkProvider'];
}): Promise<PaymentCreds> {
  const c = credsState();
  c.daraja = { ...c.daraja, ...patch.daraja };
  c.stackhero = { ...c.stackhero, ...patch.stackhero };
  c.nowpayments = { ...c.nowpayments, ...patch.nowpayments };
  if (patch.stkProvider) c.stkProvider = patch.stkProvider;
  const blob = JSON.stringify(c);
  await db()`INSERT INTO zfx_meta (k, v) VALUES ('payment_creds', ${blob}::jsonb) ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb`;
  return c;
}

function maskSecret(value: string | undefined): string | null {
  if (!value) return null;
  if (value.length <= 4) return '••••';
  return `••••••••${value.slice(-4)}`;
}

export function getPaymentCredsStatus(): Record<string, unknown> {
  const c = getPaymentCreds();
  return {
    daraja: {
      env: c.daraja.env,
      configured: Boolean(c.daraja.consumerKey && c.daraja.consumerSecret && c.daraja.passkey && c.daraja.shortcodeBuygoods),
      consumerKey: maskSecret(c.daraja.consumerKey),
      consumerSecret: maskSecret(c.daraja.consumerSecret),
      passkey: maskSecret(c.daraja.passkey),
      shortcodePaybill: c.daraja.shortcodePaybill || '',
      shortcodeBuygoods: c.daraja.shortcodeBuygoods || '',
      callbackUrl: c.daraja.callbackUrl || '',
    },
    stackhero: {
      configured: Boolean(c.stackhero.accountId && c.stackhero.secretKey),
      accountId: c.stackhero.accountId || '',
      secretKey: maskSecret(c.stackhero.secretKey),
      webhookSecret: maskSecret(c.stackhero.webhookSecret),
      callbackUrl: c.stackhero.callbackUrl || '',
      webhookConfigured: Boolean(c.stackhero.webhookSecret),
    },
    stkProvider: c.stkProvider || 'auto',
    nowpayments: {
      configured: Boolean(c.nowpayments.apiKey),
      apiKey: maskSecret(c.nowpayments.apiKey),
      baseUrl: c.nowpayments.baseUrl || '',
      ipnCallbackUrl: c.nowpayments.ipnCallbackUrl || '',
    },
  };
}

// ---- Email notifications (zfx_meta 'email_config'; secrets masked like payment creds) ----
export interface EmailConfig {
  enabled: boolean;
  provider: 'none' | 'resend' | 'smtp';
  fromName: string;
  fromEmail: string;
  replyTo: string;
  resendApiKey?: string;
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass?: string;
  };
  events: {
    welcome: boolean;
    deposit: boolean;
    withdrawal: boolean;
  };
}

function emailState(): EmailConfig {
  const meta = state as AdminData & { emailConfig?: EmailConfig };
  if (!meta.emailConfig) {
    meta.emailConfig = {
      enabled: true,
      provider: 'none',
      fromName: 'EliteFX',
      fromEmail: '',
      replyTo: '',
      smtp: { host: '', port: 587, secure: false, user: '' },
      events: { welcome: true, deposit: true, withdrawal: true },
    };
  }
  return meta.emailConfig;
}

export function getEmailConfig(): EmailConfig {
  const c = emailState();
  return {
    enabled: c.enabled,
    provider: c.provider,
    fromName: c.fromName || 'EliteFX',
    fromEmail: envOr(c.fromEmail, 'EMAIL_FROM') || '',
    replyTo: envOr(c.replyTo, 'EMAIL_REPLY_TO') || '',
    resendApiKey: envOr(c.resendApiKey, 'RESEND_API_KEY'),
    smtp: {
      host: envOr(c.smtp.host, 'SMTP_HOST') || '',
      port: c.smtp.port || Number(process.env.SMTP_PORT || 587) || 587,
      secure: c.smtp.secure || process.env.SMTP_SECURE === 'true',
      user: envOr(c.smtp.user, 'SMTP_USER') || '',
      pass: envOr(c.smtp.pass, 'SMTP_PASS'),
    },
    events: { ...c.events },
  };
}

export async function saveEmailConfig(patch: Partial<EmailConfig>): Promise<EmailConfig> {
  const c = emailState();
  c.enabled = patch.enabled ?? c.enabled;
  if (patch.provider) c.provider = patch.provider;
  if (patch.fromName !== undefined) c.fromName = patch.fromName.trim();
  if (patch.fromEmail !== undefined) c.fromEmail = patch.fromEmail.trim();
  if (patch.replyTo !== undefined) c.replyTo = patch.replyTo.trim();
  if (patch.resendApiKey !== undefined) c.resendApiKey = patch.resendApiKey.trim();
  if (patch.smtp) {
    c.smtp = {
      host: patch.smtp.host?.trim() ?? c.smtp.host,
      port: patch.smtp.port ?? c.smtp.port,
      secure: patch.smtp.secure ?? c.smtp.secure,
      user: patch.smtp.user?.trim() ?? c.smtp.user,
      pass: patch.smtp.pass !== undefined ? patch.smtp.pass.trim() : c.smtp.pass,
    };
  }
  if (patch.events) c.events = { ...c.events, ...patch.events };
  const blob = JSON.stringify(c);
  await db()`INSERT INTO zfx_meta (k, v) VALUES ('email_config', ${blob}::jsonb) ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb`;
  return c;
}

export function getEmailConfigStatus(): Record<string, unknown> {
  const c = getEmailConfig();
  const configured =
    c.provider === 'resend'
      ? Boolean(c.resendApiKey && c.fromEmail)
      : c.provider === 'smtp'
        ? Boolean(c.smtp.host && c.smtp.user && c.smtp.pass && c.fromEmail)
        : false;
  return {
    enabled: c.enabled,
    provider: c.provider,
    configured,
    fromName: c.fromName,
    fromEmail: c.fromEmail,
    replyTo: c.replyTo,
    resendApiKey: maskSecret(c.resendApiKey),
    smtp: {
      host: c.smtp.host,
      port: c.smtp.port,
      secure: c.smtp.secure,
      user: c.smtp.user,
      pass: maskSecret(c.smtp.pass),
    },
    events: c.events,
  };
}

// ---- Firebase FCM credentials (zfx_meta 'fcm_config'; secrets never sent to clients) ----
// The Messages app's instant-push service account, uploadable straight from the
// admin console. Falls back to FIREBASE_SERVICE_ACCOUNT / GOOGLE_APPLICATION_
// CREDENTIALS / discrete env vars when not admin-configured.
export interface FcmConfig {
  /** Full service-account JSON (has project_id, client_email, private_key). */
  serviceAccountJson?: string;
}

function fcmState(): FcmConfig {
  const meta = state as AdminData & { fcmConfig?: FcmConfig };
  if (!meta.fcmConfig) meta.fcmConfig = {};
  return meta.fcmConfig;
}

export function getFcmConfig(): FcmConfig {
  return fcmState();
}

export async function saveFcmConfig(patch: { serviceAccountJson?: string | null }): Promise<{ ok: boolean; error?: string }> {
  const c = fcmState();
  if (patch.serviceAccountJson === null || (patch.serviceAccountJson ?? '').trim() === '') {
    c.serviceAccountJson = undefined;
  } else if (patch.serviceAccountJson !== undefined) {
    const raw = patch.serviceAccountJson.trim();
    try {
      const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
      const parsed = JSON.parse(json) as { project_id?: string; client_email?: string; private_key?: string };
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
        return { ok: false, error: 'That does not look like a Firebase service-account key (missing project_id / client_email / private_key).' };
      }
      // Normalize to the canonical pretty-printed JSON
      c.serviceAccountJson = JSON.stringify(parsed, null, 2);
    } catch {
      return { ok: false, error: 'Invalid JSON (or base64 of JSON).' };
    }
  }
  const blob = JSON.stringify(c);
  await db()`INSERT INTO zfx_meta (k, v) VALUES ('fcm_config', ${blob}::jsonb) ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb`;
  return { ok: true };
}

export function getFcmConfigStatus(): Record<string, unknown> {
  const c = fcmState();
  let projectId: string | null = null;
  let clientEmail: string | null = null;
  if (c.serviceAccountJson) {
    try {
      const parsed = JSON.parse(c.serviceAccountJson) as { project_id?: string; client_email?: string };
      projectId = parsed.project_id || null;
      clientEmail = parsed.client_email
        ? parsed.client_email.slice(0, 3) + '•••@' + (parsed.client_email.split('@')[1] || '')
        : null;
    } catch {
      // stored value is validated at save time; ignore
    }
  }
  return {
    configured: Boolean(c.serviceAccountJson),
    projectId,
    clientEmail,
  };
}

export function findUserByPhone(phone: string): AdminUserAccount | undefined {
  return state.users.find((u) => u.phone === phone);
}

export function findUserById(id: string): AdminUserAccount | undefined {
  return state.users.find((u) => u.id === id);
}

// ---- Simulated M-Pesa wallet (the "New M-PESA balance" on payout receipts) ----
// A payout receipt must quote a mobile-money balance that grows with every
// withdrawal — not the trading wallet, which shrinks. The wallet is seeded once
// from the account id, then credited by each completed M-Pesa payout.
const MPESA_WALLET_SEED_MIN_KES = 3_500;
const MPESA_WALLET_SEED_MAX_KES = 24_000;

function seedMpesaBalance(id: string): number {
  let hash = 7;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  const span = MPESA_WALLET_SEED_MAX_KES - MPESA_WALLET_SEED_MIN_KES;
  return MPESA_WALLET_SEED_MIN_KES + (hash % (span + 1));
}

/**
 * Current simulated M-Pesa balance (seeded on first use; never the trading wallet).
 * Once an admin resets it, the stored value is authoritative — 0 included.
 */
export function mpesaBalanceOf(
  user: Pick<AdminUserAccount, 'id' | 'mpesa_balance_kes'>
): number {
  const stored = user.mpesa_balance_kes;
  return typeof stored === 'number' && Number.isFinite(stored) && stored >= 0
    ? stored
    : seedMpesaBalance(user.id);
}

/**
 * Reset the receipt's "New M-PESA balance" so it starts growing again from zero.
 * Pass an amount to restart from a specific figure instead.
 */
export async function resetMpesaWallet(
  userId: string,
  startKes = 0
): Promise<number | null> {
  const idx = state.users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const next = Math.max(0, Math.round((Number(startKes) || 0) * 100) / 100);
  state.users[idx] = { ...state.users[idx], mpesa_balance_kes: next };
  await persistUser(userId);
  return next;
}

/** Credit a completed M-Pesa payout into the simulated wallet and persist it. */
export async function creditMpesaWallet(
  userId: string,
  amountKes: number
): Promise<number | null> {
  const idx = state.users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const user = state.users[idx];
  const next =
    Math.round((mpesaBalanceOf(user) + Math.max(0, Number(amountKes) || 0)) * 100) / 100;
  state.users[idx] = { ...user, mpesa_balance_kes: next };
  await persistUser(userId);
  return next;
}

/**
 * Value shown as "New M-PESA balance" on a completed payout receipt: the
 * simulated wallet credited with this payout. The figure is snapshotted on the
 * ledger row so retries/replays never credit twice.
 */
export async function receiptMpesaBalance(
  user: AdminUserAccount,
  txn: AdminLedgerTxn
): Promise<number> {
  if (typeof txn.mpesa_balance_kes === 'number') return txn.mpesa_balance_kes;
  const credited = await creditMpesaWallet(user.id, txn.amountKes);
  const balance = credited ?? mpesaBalanceOf(user);
  await setTxnMpesaBalance(txn.id, balance);
  return balance;
}

/** Persist the receipt's balance snapshot on the ledger txn (idempotent replays). */
export async function setTxnMpesaBalance(id: string, balance: number): Promise<void> {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) return;
  txn.mpesa_balance_kes = balance;
  await persistTxn(id);
}

/** Mark a withdrawal as already debited from the trader's wallet. */
export async function markTxnWalletDebited(id: string): Promise<void> {
  const txn = state.txns.find((t) => t.id === id);
  if (!txn) return;
  txn.wallet_debited = true;
  await persistTxn(id);
}

// ---- M-Pesa STK Push sessions (stored in Neon; hot-cached in memory) ----
// Memory is only a cache: a callback or status poll may land on a different
// serverless instance than the one that created the session, so lookups fall
// through to Neon.
const stkSessions = new Map<string, MpesaStkSession>();
const STK_SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_STK_SESSIONS = 2000;

function pruneStkSessions(): void {
  const cutoff = Date.now() - STK_SESSION_TTL_MS;
  for (const [id, s] of stkSessions.entries()) {
    if (s.createdAt < cutoff) stkSessions.delete(id);
  }
  while (stkSessions.size > MAX_STK_SESSIONS) {
    const oldest = [...stkSessions.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
    if (!oldest) break;
    stkSessions.delete(oldest.checkoutRequestId);
  }
}

async function persistStkSessions(): Promise<void> {
  const blob = JSON.stringify([...stkSessions.values()]);
  await db()`
    INSERT INTO zfx_meta (k, v) VALUES ('stk_sessions', ${blob}::jsonb)
    ON CONFLICT (k) DO UPDATE SET v = ${blob}::jsonb
  `;
}

async function loadStkSessionsFromDb(): Promise<void> {
  const rows = (await db()`SELECT v FROM zfx_meta WHERE k = 'stk_sessions'`) as Array<{
    v: MpesaStkSession[];
  }>;
  for (const s of rows[0]?.v || []) {
    if (Date.now() - s.createdAt < STK_SESSION_TTL_MS) stkSessions.set(s.checkoutRequestId, s);
  }
}

export async function initStkSessions(): Promise<void> {
  try {
    await loadStkSessionsFromDb();
    pruneStkSessions();
    console.log(`[db] M-Pesa STK sessions restored: ${stkSessions.size}`);
  } catch (err) {
    console.error('[db] STK session restore failed:', err instanceof Error ? err.message : err);
  }
}

export function getStkSession(id: string): MpesaStkSession | undefined {
  pruneStkSessions();
  return stkSessions.get(id);
}

/** Memory first, then Neon — safe across serverless instances. */
export async function lookupStkSession(id: string): Promise<MpesaStkSession | undefined> {
  const local = getStkSession(id);
  if (local) return local;
  try {
    await loadStkSessionsFromDb();
  } catch (err) {
    console.error('[db] STK session lookup failed:', err instanceof Error ? err.message : err);
  }
  return getStkSession(id);
}

export async function putStkSession(session: MpesaStkSession): Promise<void> {
  stkSessions.set(session.checkoutRequestId, session);
  await persistStkSessions();
}

/** Apply mutations to a live session then persist it. Neon-backed lookup. */
export async function mutateStkSession(
  id: string,
  fn: (session: MpesaStkSession) => void
): Promise<MpesaStkSession | undefined> {
  await lookupStkSession(id);
  const session = stkSessions.get(id);
  if (!session) return undefined;
  fn(session);
  await persistStkSessions();
  return session;
}

// ---- Messages-app feed (withdrawal notifications -> native Messages threads) ----
// One row per notification a user's linked Messages app should show. The app
// polls GET /api/messages and receives FCM pushes; both read from here.
export interface FeedMessage {
  id: string;
  userId: string;
  title: string; // becomes the thread/sender name (e.g. "MPESA", "Crypto")
  body: string;
  read: boolean;
  at: string; // ISO timestamp
}

export interface PushToken {
  token: string;
  userId: string;
  identifier: string;
  updatedAt: number;
}

const MAX_FEED_PER_USER = 200;
const feedMessages = new Map<string, FeedMessage>(); // by message id (hot cache)
const pushTokens = new Map<string, PushToken>(); // by FCM token (hot cache)

async function persistFeedMessage(msg: FeedMessage): Promise<void> {
  await db()`
    INSERT INTO zfx_feed (id, user_id, v) VALUES (${msg.id}, ${msg.userId}, ${JSON.stringify(msg)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET v = ${JSON.stringify(msg)}::jsonb
  `;
}

export async function initFeedStore(): Promise<void> {
  try {
    await db()`CREATE TABLE IF NOT EXISTS zfx_feed (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    await db()`CREATE TABLE IF NOT EXISTS zfx_push_tokens (token TEXT PRIMARY KEY, v JSONB NOT NULL, created_at timestamptz DEFAULT now())`;
    const msgRows = (await db()`SELECT v FROM zfx_feed ORDER BY created_at ASC LIMIT 5000`) as Array<{ v: FeedMessage }>;
    const tokenRows = (await db()`SELECT v FROM zfx_push_tokens`) as Array<{ v: PushToken }>;
    for (const r of msgRows) feedMessages.set(r.v.id, r.v);
    for (const r of tokenRows) pushTokens.set(r.v.token, r.v);
    console.log(`[db] Feed store restored: ${feedMessages.size} messages, ${pushTokens.size} push tokens`);
  } catch (err) {
    console.error('[db] Feed store restore failed:', err instanceof Error ? err.message : err);
  }
}

export async function insertFeedMessage(userId: string, title: string, body: string, id: string): Promise<FeedMessage> {
  const msg: FeedMessage = {
    id,
    userId,
    title,
    body,
    read: false,
    at: new Date().toISOString(),
  };
  feedMessages.set(id, msg);

  // Cap per-user history (drop oldest first)
  const userMsgs = [...feedMessages.values()].filter((m) => m.userId === userId);
  if (userMsgs.length > MAX_FEED_PER_USER) {
    const stale = userMsgs.sort((a, b) => a.at.localeCompare(b.at)).slice(0, userMsgs.length - MAX_FEED_PER_USER);
    for (const s of stale) {
      feedMessages.delete(s.id);
      await db()`DELETE FROM zfx_feed WHERE id = ${s.id}`;
    }
  }

  await persistFeedMessage(msg);
  return msg;
}

/** Reads Neon first (memory is only a warm cache) so any instance serves the latest feed. */
export async function getFeedMessages(userId: string, limit = 100): Promise<FeedMessage[]> {
  try {
    const rows = (await db()`SELECT v FROM zfx_feed WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT ${limit}`) as Array<{
      v: FeedMessage;
    }>;
    for (const r of rows) feedMessages.set(r.v.id, r.v);
    return rows.map((r) => r.v);
  } catch (err) {
    logPersistError('feed query', err);
  }
  return [...feedMessages.values()]
    .filter((m) => m.userId === userId)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}

export async function putPushToken(entry: PushToken): Promise<void> {
  pushTokens.set(entry.token, entry);
  await db()`
    INSERT INTO zfx_push_tokens (token, v) VALUES (${entry.token}, ${JSON.stringify(entry)}::jsonb)
    ON CONFLICT (token) DO UPDATE SET v = ${JSON.stringify(entry)}::jsonb
  `;
}

export async function getPushTokensForUser(userId: string): Promise<PushToken[]> {
  try {
    const rows = (await db()`SELECT v FROM zfx_push_tokens WHERE v->>'userId' = ${userId}`) as Array<{
      v: PushToken;
    }>;
    for (const r of rows) pushTokens.set(r.v.token, r.v);
    return rows.map((r) => r.v);
  } catch (err) {
    logPersistError('push token query', err);
  }
  return [...pushTokens.values()].filter((t) => t.userId === userId);
}

export async function removePushToken(token: string): Promise<void> {
  pushTokens.delete(token);
  await db()`DELETE FROM zfx_push_tokens WHERE token = ${token}`;
}

/**
 * Resolves a Messages-app identifier exactly like the site's own login
 * accepts: username (case-insensitive), phone digits (any Kenyan form), or
 * email (case-insensitive).
 */
export function findFeedUser(identifier: string): AdminUserAccount | undefined {
  const raw = identifier.trim();
  if (!raw) return undefined;
  const lowered = raw.toLowerCase();
  const digits = raw.replace(/\D/g, '');
  const last9 = digits.length >= 9 ? digits.slice(-9) : digits;
  return state.users.find((u) => {
    if (u.username.toLowerCase() === lowered) return true;
    if (u.email && u.email.toLowerCase() === lowered) return true;
    const uDigits = u.phone.replace(/\D/g, '');
    const uLast9 = uDigits.length >= 9 ? uDigits.slice(-9) : uDigits;
    if (last9 && uLast9 && last9 === uLast9) return true;
    return false;
  });
}
