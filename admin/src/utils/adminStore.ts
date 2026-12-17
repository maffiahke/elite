import { AdminCredentials, AdminData, AdminLedgerTxn, AdminUserAccount } from '../types/admin';
import { PublicSettings, UserAccount } from '../types/market';
import { buildAdminData, normalizeAdminData, normalizeSettings } from '../data/adminSeed';

/**
 * Admin data store.
 *
 * Source of truth is the server (Neon Postgres via /api/admin/*). The client keeps a
 * synchronous local mirror in localStorage so the UI renders instantly and keeps working
 * when the server/database is unreachable. Mutations apply locally first, then sync to
 * the server; a periodic poll pulls fresh server state into all open consoles.
 */

const DB_KEY = 'mp254_admin_db';
const SESSION_KEY = 'mp254_admin_session';
const TOKEN_KEY = 'mp254_admin_token';

type Listener = (data: AdminData) => void;
const listeners = new Set<Listener>();
let cache: AdminData | null = null;
let serverOnline: boolean | null = null; // null = not probed yet
let token: string | null = null;
let bootstrapped = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;

function readToken(): string | null {
  if (token) return token;
  try {
    token = sessionStorage.getItem(TOKEN_KEY);
  } catch {
    token = null;
  }
  return token;
}

function persistLocal(): void {
  try {
    if (cache) localStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch {
    // storage unavailable
  }
}

function notify(): void {
  if (!cache) return;
  listeners.forEach((l) => l(cache as AdminData));
}

export function getAdminData(): AdminData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      cache = normalizeAdminData(JSON.parse(raw));
    }
  } catch {
    // fall through to seed
  }
  if (!cache) {
    cache = buildAdminData();
    persistLocal();
  }
  void bootstrap();
  startPolling();
  return cache;
}

function authHeaders(): Record<string, string> {
  const t = readToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function serverSend(path: string, method: string, body?: unknown): Promise<boolean> {
  if (serverOnline === false) return false;
  try {
    const res = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) return false;
    serverOnline = res.ok;
    return res.ok;
  } catch {
    serverOnline = false;
    return false;
  }
}

/** Pull public settings from the server (no admin token needed, no secrets included). */
export async function refreshPublicSettings(): Promise<boolean> {
  try {
    const res = await fetch('/api/public/settings');
    if (!res.ok) return false;
    const settings = (await res.json()) as PublicSettings;
    serverOnline = true;
    const prev = getAdminData();
    const nextSettings = JSON.stringify(normalizeSettings(settings));
    if (nextSettings === JSON.stringify(prev.settings)) return true;
    cache = { ...prev, settings: JSON.parse(nextSettings) };
    persistLocal();
    notify();
    return true;
  } catch {
    serverOnline = false;
    return false;
  }
}

/** Pull authoritative server state (requires an admin token for full data). */
export async function bootstrap(force = false): Promise<void> {
  if (bootstrapped && !force) return;
  bootstrapped = true;
  // Public settings always refresh (visitors need admin-configured limits/wallets too)
  await refreshPublicSettings();
  try {
    const res = await fetch('/api/admin/state', { headers: authHeaders() });
    if (!res.ok) return;
    const raw = (await res.json()) as Partial<AdminData>;
    const wasOnline = serverOnline;
    serverOnline = true;
    const next = normalizeAdminData(raw);
    const changed =
      !cache ||
      JSON.stringify(cache.users) !== JSON.stringify(next.users) ||
      JSON.stringify(cache.txns) !== JSON.stringify(next.txns) ||
      JSON.stringify(cache.settings) !== JSON.stringify(next.settings);
    cache = next;
    persistLocal();
    if (changed || wasOnline !== true) notify();
  } catch {
    serverOnline = false;
  }
}

function startPolling(): void {
  if (pollTimer || typeof window === 'undefined') return;
  pollTimer = setInterval(() => {
    void refreshPublicSettings();
    if (readToken()) void bootstrap(true);
  }, 20000);
}

export function setAdminData(updater: (prev: AdminData) => AdminData): AdminData {
  const prev = getAdminData();
  const settingsBefore = JSON.stringify(prev.settings);
  cache = updater(prev);
  persistLocal();
  notify();
  if (JSON.stringify(cache.settings) !== settingsBefore) {
    void serverSend('/api/admin/settings', 'PUT', { settings: cache.settings });
  }
  return cache;
}

export function subscribeAdmin(listener: Listener): () => void {
  listeners.add(listener);
  listener(getAdminData());
  return () => {
    listeners.delete(listener);
  };
}

export function upsertAdminUser(user: UserAccount, status: AdminUserAccount['status'] = 'active'): void {
  setAdminData((d) => {
    const idx = d.users.findIndex((u) => u.id === user.id || u.phone === user.phone);
    const entry = { ...user, status } as AdminUserAccount;
    if (idx >= 0) {
      const users = [...d.users];
      users[idx] = { ...users[idx], ...entry, status: users[idx].status };
      return { ...d, users };
    }
    return { ...d, users: [entry, ...d.users] };
  });
  void serverSend(`/api/admin/users/${user.id}`, 'PUT', { ...user, status });
}

export function updateAdminUser(id: string, patch: Partial<AdminUserAccount>): void {
  setAdminData((d) => ({
    ...d,
    users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
  }));
  void serverSend(`/api/admin/users/${id}`, 'PATCH', patch);
}

// ---- Receipt "New M-PESA balance" (simulated wallet, no effect on money balances) ----
// The figure printed on payout receipts only grows with each M-Pesa payout, so an
// admin can restart it from zero. This touches nothing else: no wallet balance,
// no bonus, no ledger entry.

/** Current receipt balance for a user (server value; null when unknown/offline). */
export async function fetchMpesaReceiptBalance(
  id: string
): Promise<number | 'expired' | null> {
  try {
    const res = await fetch(`/api/admin/users/${id}/mpesa-wallet`, { headers: authHeaders() });
    if (res.status === 401) return 'expired';
    if (!res.ok) return null;
    const data = (await res.json()) as { mpesa_balance_kes?: number };
    return typeof data.mpesa_balance_kes === 'number' ? data.mpesa_balance_kes : null;
  } catch {
    return null;
  }
}

/** Reset the receipt balance so the next receipt starts from `startKes` (default 0). */
export async function resetMpesaReceiptBalance(
  id: string,
  startKes = 0
): Promise<number | null> {
  try {
    const res = await fetch(`/api/admin/users/${id}/mpesa-wallet/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ startKes }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { mpesa_balance_kes?: number };
    return typeof data.mpesa_balance_kes === 'number' ? data.mpesa_balance_kes : null;
  } catch {
    return null;
  }
}

export function deleteAdminUser(id: string): void {
  setAdminData((d) => ({
    ...d,
    users: d.users.filter((u) => u.id !== id),
    txns: d.txns.filter((t) => t.userId !== id),
  }));
  void serverSend(`/api/admin/users/${id}`, 'DELETE');
}

export function recordLedgerTxn(txn: {
  id: string;
  userId: string;
  username: string;
  type: AdminLedgerTxn['type'];
  method: string;
  amountKes: number;
  bonusKes: number;
  status: AdminLedgerTxn['status'];
  reference: string;
}): void {
  const now = new Date().toISOString();
  const entry = { ...txn, createdAt: now, updatedAt: now } as AdminLedgerTxn;
  setAdminData((d) => ({ ...d, txns: [entry, ...d.txns].slice(0, 500) }));
  // Public mirror endpoint — traders don't hold admin tokens
  void serverSend('/api/ledger', 'POST', entry);
}

export function setLedgerTxnStatus(id: string, status: AdminLedgerTxn['status'], note?: string): void {
  setAdminData((d) => ({
    ...d,
    txns: d.txns.map((t) =>
      t.id === id ? { ...t, status, note: note ?? t.note, updatedAt: new Date().toISOString() } : t
    ),
  }));
  void serverSend(`/api/admin/txns/${id}`, 'PATCH', { status, note });
}

export function isServerBacked(): boolean {
  getAdminData();
  return serverOnline === true;
}

// ---- Email notification config (server-side; secrets masked) ----
export interface EmailConfigStatus {
  enabled: boolean;
  provider: 'none' | 'resend' | 'smtp';
  configured: boolean;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  resendApiKey: string | null;
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string | null;
  };
  events: { welcome: boolean; deposit: boolean; withdrawal: boolean };
}

export async function fetchEmailConfigStatus(): Promise<EmailConfigStatus | 'expired' | null> {
  try {
    const res = await fetch('/api/admin/email-config', { headers: authHeaders() });
    if (res.status === 401) return 'expired';
    if (!res.ok) return null;
    return (await res.json()) as EmailConfigStatus;
  } catch {
    return null;
  }
}

export async function saveEmailConfig(
  patch: Record<string, unknown>
): Promise<EmailConfigStatus | null> {
  try {
    const res = await fetch('/api/admin/email-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { status: EmailConfigStatus };
    return data.status;
  } catch {
    return null;
  }
}

export async function sendTestEmail(to: string): Promise<{ ok: boolean; error?: string } | null> {
  try {
    const res = await fetch('/api/admin/email-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ to }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: body.error || `HTTP ${res.status}` };
    }
    return (await res.json()) as { ok: boolean; error?: string };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

// ---- Payment gateway credentials (server-side; values never leave the server raw) ----
export interface PaymentCredsStatus {
  daraja: {
    env: 'sandbox' | 'production';
    configured: boolean;
    consumerKey: string | null;
    consumerSecret: string | null;
    passkey: string | null;
    shortcodePaybill: string;
    shortcodeBuygoods: string;
    callbackUrl: string;
  };
  stackhero: {
    configured: boolean;
    accountId: string;
    secretKey: string | null;
    webhookSecret: string | null;
    callbackUrl: string;
    webhookConfigured: boolean;
  };
  stkProvider: 'auto' | 'daraja' | 'stackhero';
  nowpayments: {
    configured: boolean;
    apiKey: string | null;
    baseUrl: string;
    ipnCallbackUrl: string;
  };
}

export async function fetchPaymentCredsStatus(): Promise<PaymentCredsStatus | 'expired' | null> {
  try {
    const res = await fetch('/api/admin/payment-creds', { headers: authHeaders() });
    if (res.status === 401) return 'expired';
    if (!res.ok) return null;
    return (await res.json()) as PaymentCredsStatus;
  } catch {
    return null;
  }
}

export async function savePaymentCreds(patch: {
  daraja?: Record<string, string | undefined>;
  stackhero?: Record<string, string | undefined>;
  stkProvider?: 'auto' | 'daraja' | 'stackhero';
  nowpayments?: Record<string, string | undefined>;
}): Promise<PaymentCredsStatus | null> {
  try {
    const res = await fetch('/api/admin/payment-creds', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { status: PaymentCredsStatus };
    return data.status;
  } catch {
    return null;
  }
}

// ---- Firebase FCM config (Messages-app instant push) ----
export interface FcmConfigStatus {
  configured: boolean;
  projectId: string | null;
  clientEmail: string | null;
}

export async function fetchFcmConfigStatus(): Promise<FcmConfigStatus | 'expired' | null> {
  try {
    const res = await fetch('/api/admin/fcm-config', { headers: authHeaders() });
    if (res.status === 401) return 'expired';
    if (!res.ok) return null;
    return (await res.json()) as FcmConfigStatus;
  } catch {
    return null;
  }
}

export async function saveFcmConfig(
  serviceAccountJson: string | null
): Promise<{ ok: boolean; error?: string; status?: FcmConfigStatus }> {
  try {
    const res = await fetch('/api/admin/fcm-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ serviceAccountJson }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      status?: FcmConfigStatus;
    };
    if (!res.ok) return { ok: false, error: data.error || 'Save failed.' };
    return { ok: true, status: data.status };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function testFcmConfig(): Promise<{ ok: boolean; error?: string; projectId?: string }> {
  try {
    const res = await fetch('/api/admin/fcm-test', {
      method: 'POST',
      headers: authHeaders(),
    });
    return (await res.json()) as { ok: boolean; error?: string; projectId?: string };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

// ---- Admin session ----
export function adminSessionActive(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export async function loginAdmin(username: string, password: string): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (res.ok) {
      const data = (await res.json()) as { token?: string };
      if (data.token) {
        token = data.token;
        try {
          sessionStorage.setItem(TOKEN_KEY, token);
        } catch {
          // ignore
        }
      }
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore
      }
      serverOnline = true;
      bootstrapped = false;
      await bootstrap(true);
      return true;
    }
    return false;
  } catch {
    // Server unreachable — fall back to locally mirrored credentials
    const creds = getAdminData().admin;
    const ok =
      username.trim().toLowerCase() === creds.username.toLowerCase() && password === creds.password;
    if (ok) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore
      }
    }
    return ok;
  }
}

export function logoutAdmin(): void {
  token = null;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export interface CredentialUpdateInput {
  username?: string;
  /** Required only when setting a new password. */
  currentPassword?: string;
  /** New password; omit to keep the existing one. */
  password?: string;
}

export interface CredentialUpdateResult {
  ok: boolean;
  error?: string;
}

/**
 * Save the console account. Returns the server's verdict so the UI can show
 * real errors instead of optimistically claiming success.
 */
export async function updateAdminCredentials(
  input: CredentialUpdateInput
): Promise<CredentialUpdateResult> {
  try {
    const res = await fetch('/api/admin/credentials', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(input),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string; admin?: { username: string } };
    if (!res.ok) {
      if (res.status === 401) serverOnline = false;
      return { ok: false, error: body.error || 'Could not update credentials' };
    }
    serverOnline = true;
    // Mirror locally for the offline fallback; no second request is sent.
    setAdminData((d) => ({
      ...d,
      admin: {
        username: body.admin?.username ?? input.username ?? d.admin.username,
        password: input.password ?? d.admin.password,
      },
    }));
    return { ok: true };
  } catch {
    serverOnline = false;
    return { ok: false, error: 'Server unreachable — try again.' };
  }
}

export function loadPublicSettings(): PublicSettings {
  return normalizeSettings(getAdminData().settings);
}

// ---- Trader auth against the server user registry ----
export interface TraderLoginResult {
  ok: boolean;
  user?: UserAccount;
  reason?: string;
}

/** Find the registered account for a phone number, or register the candidate. */
export async function loginUserByPhone(phone: string, candidate: UserAccount): Promise<TraderLoginResult> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, candidate }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; user: UserAccount };
      serverOnline = true;
      // Refresh local mirror so admin console (if open) reflects reality
      setAdminData((d) => {
        const idx = d.users.findIndex((u) => u.id === data.user.id || u.phone === phone);
        if (idx < 0) return { ...d, users: [{ ...data.user, status: 'active' } as AdminUserAccount, ...d.users] };
        const users = [...d.users];
        users[idx] = { ...users[idx], ...data.user, status: 'active' } as AdminUserAccount;
        return { ...d, users };
      });
      return { ok: true, user: data.user };
    }
    if (res.status === 403) {
      const data = (await res.json().catch(() => ({}))) as { reason?: string };
      return { ok: false, reason: data.reason || 'suspended' };
    }
    return { ok: false, reason: 'error' };
  } catch {
    // Offline fallback: use the local registry mirror
    const existing = getAdminData().users.find((u) => u.phone === phone);
    if (existing) {
      if (existing.status !== 'active') return { ok: false, reason: existing.status };
      return { ok: true, user: existing };
    }
    upsertAdminUser(candidate, 'active');
    return { ok: true, user: candidate };
  }
}
