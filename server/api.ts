import crypto from 'crypto';
import { Express, Request, Response } from 'express';
import { AdminLedgerTxn, AdminUserAccount } from '../src/types/admin';
import { PublicSettings, UserAccount } from '../src/types/market';
import * as db from './db';
import { notifyWithdrawal } from './messages';
import { resetFcmCache, verifyFcmCredentials } from './fcm';
import { notifyUser, sendTestEmail } from './email';

// ---- Stateless bearer tokens (HMAC-signed, 12h TTL) ----
// Serverless instances don't share memory, so a token issued by one instance
// must be verifiable by every other instance — hence signed tokens instead of
// an in-session Map.
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
// Prefer an explicit secret; fall back to DATABASE_URL (stable across all
// instances of a deployment, unknowable to outsiders).
const TOKEN_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() ||
  `elitefx:${process.env.DATABASE_URL?.trim() || 'local-dev'}`;

function sign(payload: string): string {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
}

function issueToken(ttlMs = TOKEN_TTL_MS): string {
  const payload = `${Date.now() + ttlMs}.${crypto.randomBytes(12).toString('hex')}`;
  return `${payload}.${sign(payload)}`;
}

// ---- Browser cookie sessions (replace localStorage login persistence) ----
// Opaque signed tokens, HttpOnly so JS (and any XSS) cannot read them.
const TRADER_COOKIE = 'elitefx_session';
const ADMIN_COOKIE = 'elitefx_admin';
const TRADER_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/** Session token: `${exp}.${userId}` + HMAC — resolves straight to a user id. */
function issueSessionToken(userId: string, ttlMs: number): string {
  const payload = `${Date.now() + ttlMs}.${userId}`;
  return `${payload}.${sign(payload)}`;
}

function sessionUserId(token: string | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [expStr, userId, sig] = parts;
  let sigBuf: Buffer;
  try {
    sigBuf = Buffer.from(sig, 'hex');
  } catch {
    return null;
  }
  const expected = Buffer.from(sign(`${expStr}.${userId}`), 'hex');
  if (sigBuf.length !== expected.length || !crypto.timingSafeEqual(sigBuf, expected)) {
    return null;
  }
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;
  return userId;
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return part.slice(eq + 1).trim();
      }
    }
  }
  return null;
}

function setSessionCookie(res: Response, name: string, token: string, ttlMs: number, req?: Request): void {
  const secure = req ? req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' : true;
  res.setHeader(
    'Set-Cookie',
    `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ttlMs / 1000)}${secure ? '; Secure' : ''}`
  );
}

function clearSessionCookie(res: Response, name: string, req?: Request): void {
  const secure = req ? req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' : true;
  res.setHeader(
    'Set-Cookie',
    `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`
  );
}

function traderSessionUserId(req: Request): string | null {
  return sessionUserId(readCookie(req, TRADER_COOKIE));
}

function authed(req: Request): boolean {
  // 1) Bearer token (the console keeps this for its in-memory session)
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const parts = token.split('.');
  if (parts.length === 3) {
    const [expStr, nonce, sig] = parts;
    try {
      const sigBuf = Buffer.from(sig, 'hex');
      const expected = Buffer.from(sign(`${expStr}.${nonce}`), 'hex');
      const exp = Number(expStr);
      if (
        sigBuf.length === expected.length &&
        crypto.timingSafeEqual(sigBuf, expected) &&
        Number.isFinite(exp) &&
        exp > Date.now()
      ) {
        return true;
      }
    } catch {
      // fall through to cookie
    }
  }
  // 2) HttpOnly cookie session — survives refresh without any client storage
  return Boolean(sessionUserId(readCookie(req, ADMIN_COOKIE)));
}

function publicUser(u: AdminUserAccount): UserAccount & { status?: string } {
  // Never expose the password hash to clients.
  const { status, note, password, ...rest } = u as AdminUserAccount & {
    password?: string;
  };
  return { ...rest, status } as UserAccount & { status?: string };
}

// ---- Trader password hashing (scrypt, per-user salt) ----
// Format: "s1$<saltHex>$<hashHex>". Verification is constant-time. Plaintext
// passwords are never stored.
function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(plain, salt, 32);
  return `s1$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(plain: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 's1') {
    // Legacy/unknown format — fail closed rather than comparing plaintext.
    return false;
  }
  try {
    const salt = Buffer.from(parts[1], 'hex');
    const expected = Buffer.from(parts[2], 'hex');
    const actual = crypto.scryptSync(plain, salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/**
 * Wraps an async handler so Neon persistence failures surface to the admin as
 * a 500 instead of being silently dropped (Express 4 does not catch async
 * handler rejections on its own).
 */
function guarded(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response): void => {
    fn(req, res).catch((err) => {
      console.error('[api] request failed:', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({
          error: 'Save failed: ' + (err instanceof Error ? err.message : 'unknown error'),
        });
      }
    });
  };
}

export function registerAdminRoutes(app: Express): void {
  // ---- Admin auth ----
  app.post('/api/admin/login', (req: Request, res: Response) => {
    // (cookie issued below on success)
    const { username, password } = (req.body || {}) as { username?: string; password?: string };
    const creds = db.getAdminState().admin;
    if (
      !username ||
      !password ||
      username.trim().toLowerCase() !== creds.username.toLowerCase() ||
      password !== creds.password
    ) {
      res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
      return;
    }
    const token = issueToken();
    setSessionCookie(res, ADMIN_COOKIE, token, TOKEN_TTL_MS, req);
    res.json({ ok: true, token, username: creds.username });
  });

  // ---- Admin data plane (token protected) ----
  app.get('/api/admin/state', (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const s = db.getAdminState();
    // Password hashes stay server-side — the console only manages balances/status.
    const users = s.users.map(({ password, ...u }) => u);
    res.json({
      users,
      txns: s.txns,
      settings: s.settings,
      admin: { username: s.admin.username },
      dbOnline: db.isDbOnline(),
    });
  });

  app.put('/api/admin/users/:id', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as Partial<AdminUserAccount>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid user payload' });
      return;
    }
    if (!authed(req)) {
      // Public profile saves may not grant admin-only privileges.
      delete body.auto_withdraw;
      delete body.win_rate_override;
      delete body.mpesa_balance_kes;
    }
    const existing = db.findUserById(req.params.id);
    const status = (body.status as AdminUserAccount['status']) || existing?.status || 'active';
    const merged = existing
      ? await db.updateUser(req.params.id, body)
      : await db.upsertUser({ ...(body as UserAccount), id: req.params.id }, status);
    res.json({ ok: true, user: merged });
  }));

  app.patch('/api/admin/users/:id', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const updated = await db.updateUser(req.params.id, req.body as Partial<AdminUserAccount>);
    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ ok: true, user: updated });
  }));

  // ---- Receipt "New M-PESA balance" controls ----
  // The figure on payout receipts only grows. An admin can restart it from zero
  // (or any starting amount) once it climbs too high.
  app.get('/api/admin/users/:id/mpesa-wallet', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const user = db.findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ ok: true, user, mpesa_balance_kes: db.mpesaBalanceOf(user) });
  }));

  app.post('/api/admin/users/:id/mpesa-wallet/reset', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const start = Number((req.body as { startKes?: number })?.startKes ?? 0);
    if (!Number.isFinite(start) || start < 0 || start > 10_000_000) {
      res.status(400).json({ error: 'Invalid starting balance' });
      return;
    }
    const balance = await db.resetMpesaWallet(req.params.id, Math.round(start));
    if (balance === null) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ ok: true, mpesa_balance_kes: balance });
  }));

  app.delete('/api/admin/users/:id', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    await db.deleteUser(req.params.id);
    res.json({ ok: true });
  }));

  app.post('/api/admin/txns', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const txn = req.body as AdminLedgerTxn;
    if (!txn || !txn.id) {
      res.status(400).json({ error: 'Invalid txn payload' });
      return;
    }
    // A completed M-Pesa payout typed in by an admin also moves the simulated
    // receipt wallet; snapshot it before the row is stored so the alert is stable.
    const holder = db.findUserById(txn.userId);
    if (holder && txn.type === 'withdrawal' && txn.status === 'completed') {
      const balance = await db.receiptMpesaBalance(holder, txn);
      txn.mpesa_balance_kes = balance;
    }
    await db.insertTxn(txn);
    // Deliver the Messages-app alert instantly for completed payouts.
    if (txn.type === 'withdrawal' && txn.status === 'completed' && holder) {
      await notifyWithdrawal(holder, txn, 'completed');
    }
    res.json({ ok: true });
  }));

  // ---- Trader ledger mirroring (public; the app's own client posts here) ----
  // Deposits/withdrawals/bonuses the trader initiates land in the admin ledger
  // without an admin token. Validated + capped; completed withdrawals fire
  // Messages-app alerts exactly like the admin-approval path.
  app.post('/api/ledger', guarded(async (req, res) => {
    const t = (req.body || {}) as Partial<AdminLedgerTxn>;
    const validTypes: AdminLedgerTxn['type'][] = ['deposit', 'withdrawal', 'bonus', 'adjustment'];
    if (
      !t ||
      typeof t.id !== 'string' ||
      t.id.length > 64 ||
      !t.userId ||
      typeof t.username !== 'string' ||
      !validTypes.includes(t.type as AdminLedgerTxn['type']) ||
      typeof t.amountKes !== 'number' ||
      !Number.isFinite(t.amountKes) ||
      Math.abs(t.amountKes) > 1_000_000 ||
      (t.type === 'withdrawal' && !(t.amountKes > 0)) ||
      (t.bonusKes !== undefined && (typeof t.bonusKes !== 'number' || !Number.isFinite(t.bonusKes)))
    ) {
      res.status(400).json({ error: 'Invalid ledger payload' });
      return;
    }
    // Users may only create entries for themselves, and only traders whose
    // accounts exist and are active
    const user = db.findUserById(t.userId);
    if (!user || user.status !== 'active') {
      res.status(403).json({ error: 'Unknown or inactive account' });
      return;
    }
    // Idempotent: a retried post must not hold the funds twice.
    if (db.getAdminState().txns.some((x) => x.id === t.id)) {
      res.json({ ok: true, duplicate: true });
      return;
    }
    const amountKes = Math.round(t.amountKes);
    const bonusKes = Math.round(t.bonusKes || 0);
    // Completed deposits are credited server-side too, so the wallet shown on
    // the site (which re-syncs from here) matches the ledger and can fund the
    // payout that follows. Pending deposits stay untouched until approved.
    if (t.type === 'deposit' && t.status === 'completed') {
      await db.updateUser(user.id, {
        balance_kes: user.balance_kes + amountKes,
        bonus_balance_kes: user.bonus_balance_kes + bonusKes,
        has_deposited: true,
      });
    }
    const isWithdrawal = t.type === 'withdrawal';
    // Auto-withdraw is an admin-granted privilege, decided from the
    // authoritative account — never from the client's payload. A privileged
    // payout is approved and paid out in the same request.
    const autoApproved = isWithdrawal && Boolean(user.auto_withdraw);
    // The payout is debited the moment it is accepted (pending payouts are
    // held; a rejection refunds them from the admin console).
    let walletDebited = false;
    if (isWithdrawal) {
      const debited = await db.updateUser(user.id, {
        balance_kes: Math.max(0, Math.round(user.balance_kes - amountKes)),
      });
      walletDebited = debited !== null;
    }
    const txn: AdminLedgerTxn = {
      id: t.id,
      userId: t.userId,
      username: user.username,
      type: t.type as AdminLedgerTxn['type'],
      method: String(t.method || 'Wallet').slice(0, 60),
      amountKes,
      bonusKes,
      status: isWithdrawal
        ? autoApproved
          ? 'completed'
          : 'pending'
        : t.status === 'completed' || t.status === 'rejected'
          ? t.status
          : 'pending',
      reference: String(t.reference || '').slice(0, 40),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      wallet_debited: isWithdrawal ? walletDebited : undefined,
    };
    // Completed M-Pesa payouts move the simulated receipt wallet and freeze the
    // resulting figure on the row before it is stored / alerted.
    if (txn.type === 'withdrawal' && txn.status === 'completed') {
      txn.mpesa_balance_kes = await db.receiptMpesaBalance(user, txn);
    }
    await db.insertTxn(txn);
    // Auto-approved payouts alert the Messages app (MPESA thread) instantly.
    if (txn.type === 'withdrawal' && txn.status === 'completed') {
      await notifyWithdrawal(user, txn, 'completed');
    }
    res.json({ ok: true });
  }));

  app.patch('/api/admin/txns/:id', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { status, note } = req.body as { status?: AdminLedgerTxn['status']; note?: string };
    const beforeStatus = db.getAdminState().txns.find((t) => t.id === req.params.id)?.status;
    const updated = await db.updateTxnStatus(req.params.id, status || 'completed', note);
    if (!updated) {
      res.status(404).json({ error: 'Txn not found' });
      return;
    }
    // Capture the PRE-MUTATION status as a primitive — the txn object itself
    // is mutated in place by updateTxnStatus, so a reference would already
    // read as "unchanged" here.
    const statusChanged = beforeStatus == null || beforeStatus !== updated.status;
    // Payouts queue with the amount already held from the wallet. Anything
    // requested before wallet holds existed is debited at approval instead,
    // so an approved withdrawal can never leave the balance untouched.
    if (
      updated.type === 'withdrawal' &&
      updated.status === 'completed' &&
      !updated.wallet_debited
    ) {
      const holder = db.findUserById(updated.userId);
      if (holder) {
        await db.updateUser(holder.id, {
          balance_kes: Math.max(0, Math.round(holder.balance_kes - updated.amountKes)),
        });
      }
      updated.wallet_debited = true;
      await db.markTxnWalletDebited(updated.id);
    }
    // A payout approved here also freezes the receipt's "New M-PESA balance".
    if (updated.type === 'withdrawal' && updated.status === 'completed') {
      const holder = db.findUserById(updated.userId);
      if (holder) updated.mpesa_balance_kes = await db.receiptMpesaBalance(holder, updated);
    }
    // Fire-and-forget email notification for terminal states
    if (updated.status === 'completed' || updated.status === 'rejected') {
      const user = db.findUserById(updated.userId);
      const email = user?.email?.trim();
      if (email && email.includes('@') && !email.endsWith('@elitefx.com')) {
        const kind = updated.type === 'deposit'
          ? updated.status === 'completed' ? 'deposit_approved' : 'deposit_rejected'
          : updated.type === 'withdrawal'
            ? updated.status === 'completed' ? 'withdrawal_approved' : 'withdrawal_rejected'
            : null;
        if (kind) {
          notifyUser(kind, email, {
            username: user?.username || 'Trader',
            amountKes: updated.amountKes,
            method: updated.method,
            reference: updated.reference,
            reason: note || undefined,
            bonusKes: updated.bonusKes || undefined,
          });
        }
      }
    }
    // Messages-app thread alert (MPESA / Crypto / Bank) on terminal states,
    // only when the status actually transitions — repeated PATCHes must not
    // re-buzz the phone.
    if (
      statusChanged &&
      updated.type === 'withdrawal' &&
      (updated.status === 'completed' || updated.status === 'rejected')
    ) {
      const user = db.findUserById(updated.userId);
      if (user) await notifyWithdrawal(user, updated, updated.status);
    }
    res.json({ ok: true, txn: updated });
  }));

  app.put('/api/admin/settings', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { settings } = req.body as { settings?: PublicSettings };
    if (!settings) {
      res.status(400).json({ error: 'Missing settings' });
      return;
    }
    await db.saveSettings(settings);
    res.json({ ok: true });
  }));

  // Admin account: rename the console user and/or change its password.
  // A password change must prove knowledge of the current password — the token
  // alone is not enough, so a stolen session cannot lock the owner out.
  app.put('/api/admin/credentials', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { username, currentPassword, password } = (req.body || {}) as {
      username?: string;
      currentPassword?: string;
      password?: string;
    };
    const creds = db.getAdminState().admin;
    const nextUsername = (username ?? creds.username).trim();
    const changingPassword = typeof password === 'string' && password.length > 0;

    if (!nextUsername) {
      res.status(400).json({ error: 'Username is required' });
      return;
    }
    if (changingPassword) {
      if (!currentPassword || currentPassword !== creds.password) {
        res.status(400).json({ error: 'Current password is incorrect' });
        return;
      }
      if (password!.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters' });
        return;
      }
    }

    await db.saveAdminCreds({
      username: nextUsername,
      password: changingPassword ? password! : creds.password,
    });
    res.json({ ok: true, admin: { username: nextUsername } });
  }));

  // ---- Payment gateway credentials (stored server-side, secrets never returned raw) ----
  app.get('/api/admin/payment-creds', (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json(db.getPaymentCredsStatus());
  });

  app.put('/api/admin/payment-creds', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = (req.body || {}) as Parameters<typeof db.savePaymentCreds>[0];
    // Never store blank strings — blank means "keep existing"
    const clean = JSON.parse(JSON.stringify(body), (k, v) => (v === '' ? undefined : v));
    await db.savePaymentCreds(clean);
    res.json({ ok: true, status: db.getPaymentCredsStatus() });
  }));

  // ---- Email notification config (stored server-side; secrets masked) ----
  app.get('/api/admin/email-config', (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json(db.getEmailConfigStatus());
  });

  app.put('/api/admin/email-config', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = (req.body || {}) as Parameters<typeof db.saveEmailConfig>[0];
    const clean = JSON.parse(JSON.stringify(body), (_k, v) => (v === '' ? undefined : v));
    await db.saveEmailConfig(clean);
    res.json({ ok: true, status: db.getEmailConfigStatus() });
  }));

  // ---- Firebase FCM (Messages-app instant push; service account uploaded from admin) ----
  app.get('/api/admin/fcm-config', (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json(db.getFcmConfigStatus());
  });

  app.put('/api/admin/fcm-config', guarded(async (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { serviceAccountJson } = (req.body || {}) as { serviceAccountJson?: string | null };
    const result = await db.saveFcmConfig({ serviceAccountJson });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    // Re-resolve credentials (uploaded vs env) on the next send
    resetFcmCache();
    res.json({ ok: true, status: db.getFcmConfigStatus() });
  }));

  app.post('/api/admin/fcm-test', (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    void verifyFcmCredentials().then((result) => {
      if (!res.headersSent) res.json(result);
    });
  });

  app.post('/api/admin/email-test', (req, res) => {
    if (!authed(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { to } = (req.body || {}) as { to?: string };
    const addr = to?.trim() || db.getEmailConfigStatus().fromEmail as string;
    if (!addr || !addr.includes('@')) {
      res.status(400).json({ error: 'A valid recipient email is required' });
      return;
    }
    void sendTestEmail(addr).then((result) => {
      if (!res.headersSent) res.json(result);
    });
  });

  // Public settings for all visitors (no secrets included by design)
  app.get('/api/public/settings', (_req, res) => {
    res.json(db.getAdminState().settings);
  });

  // ---- Trader session endpoints (public, scoped) ----
  app.post('/api/auth/login', guarded(async (req, res) => {
    const { phone, candidate, password } = (req.body || {}) as {
      phone?: string;
      candidate?: UserAccount;
      password?: string;
    };
    if (!phone || !candidate) {
      res.status(400).json({ error: 'Missing phone or candidate' });
      return;
    }
    const existing = db.findUserById(candidate.id) || db.findUserByPhone(phone);
    if (existing) {
      if (existing.status !== 'active') {
        res.status(403).json({ ok: false, reason: existing.status });
        return;
      }
      // If this account has a password set, require it. Accounts without one
      // (registered before passwords existed) keep phone-only login.
      if (existing.password) {
        if (!password) {
          res.status(401).json({ error: 'Please enter your password.' });
          return;
        }
        if (!verifyPassword(password, existing.password)) {
          res.status(401).json({ error: 'Incorrect password for this account.' });
          return;
        }
      }
      setSessionCookie(res, TRADER_COOKIE, issueSessionToken(existing.id, TRADER_TTL_MS), TRADER_TTL_MS, req);
      res.json({ ok: true, user: publicUser(existing) });
      return;
    }
    // Admin-only privileges (auto-withdraw, forced win rate, M-Pesa wallet
    // snapshot) are never accepted from a public registration payload.
    const cleanCandidate: UserAccount & { password?: string } = { ...candidate };
    delete (cleanCandidate as Partial<AdminUserAccount>).auto_withdraw;
    delete (cleanCandidate as Partial<AdminUserAccount>).win_rate_override;
    delete (cleanCandidate as Partial<AdminUserAccount>).mpesa_balance_kes;
    // Persist the password chosen at registration (hashed; min 6 enforced client-side).
    if (cleanCandidate.password) {
      cleanCandidate.password = hashPassword(cleanCandidate.password);
    }
    const created = await db.upsertUser(cleanCandidate, 'active');
    setSessionCookie(res, TRADER_COOKIE, issueSessionToken(created.id, TRADER_TTL_MS), TRADER_TTL_MS, req);
    res.json({ ok: true, user: publicUser(created) });
  }));

  // Restore the signed-in trader from the session cookie (no localStorage).
  app.get('/api/auth/session', async (req, res) => {
    const userId = traderSessionUserId(req);
    const user = userId ? db.findUserById(userId) : null;
    if (!user || user.status !== 'active') {
      if (user && user.status !== 'active') clearSessionCookie(res, TRADER_COOKIE, req);
      res.json({ ok: true, user: null });
      return;
    }
    res.json({ ok: true, user: publicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res, TRADER_COOKIE, req);
    res.json({ ok: true });
  });

  // ---- Per-user app state (the localStorage replacement) ----
  // One JSON blob per signed-in user: trades, txns, tickets, copy traders,
  // tournament joins, display prefs. Requires the session cookie.
  app.get('/api/appstate', async (req, res) => {
    const userId = traderSessionUserId(req);
    if (!userId || !db.findUserById(userId)) {
      res.status(401).json({ error: 'Not signed in' });
      return;
    }
    try {
      const state = await db.getUserAppState(userId);
      res.json({ ok: true, state: state || {} });
    } catch (err) {
      console.error('[api] appstate read failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to load app state.' });
    }
  });

  app.put('/api/appstate', async (req, res) => {
    const userId = traderSessionUserId(req);
    if (!userId || !db.findUserById(userId)) {
      res.status(401).json({ error: 'Not signed in' });
      return;
    }
    const body = req.body as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Invalid state payload.' });
      return;
    }
    if (JSON.stringify(body).length > 512 * 1024) {
      res.status(413).json({ error: 'App state too large.' });
      return;
    }
    try {
      await db.saveUserAppState(userId, body as Record<string, unknown>);
      res.json({ ok: true });
    } catch (err) {
      console.error('[api] appstate save failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to save app state.' });
    }
  });

  app.get('/api/auth/user/:id', (req, res) => {
    const user = db.findUserById(req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(publicUser(user));
  });

  // Public profile save — the trader-side equivalent of admin's user PATCH.
  // Only display/banking fields are editable here; money balances, status and
  // admin privileges are ignored, and the password has its own endpoint.
  app.put('/api/auth/profile/:id', guarded(async (req, res) => {
    const body = (req.body || {}) as Partial<UserAccount>;
    const patch: Partial<UserAccount> = {};

    if (body.username !== undefined) {
      const username = String(body.username).trim();
      if (username.length < 2 || username.length > 30) {
        res.status(400).json({ error: 'Username must be 2–30 characters.' });
        return;
      }
      patch.username = username;
    }
    if (body.email !== undefined) {
      const email = String(body.email).trim();
      if (!email.includes('@') || email.length > 120) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      patch.email = email;
    }
    if (body.bank_name !== undefined) {
      patch.bank_name = String(body.bank_name).trim().slice(0, 60);
    }
    if (body.bank_account !== undefined) {
      patch.bank_account = String(body.bank_account).trim().slice(0, 40);
    }

    if (Object.keys(patch).length === 0) {
      res.status(400).json({ error: 'Nothing to update.' });
      return;
    }

    const existing = db.findUserById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const updated = await db.updateUser(req.params.id, patch);
    res.json({ ok: true, user: publicUser(updated!) });
  }));

  // Password change — verifies the current password when one is already set.
  app.post('/api/auth/password/:id', guarded(async (req, res) => {
    const { currentPassword, newPassword } = (req.body || {}) as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword.length > 100) {
      res.status(400).json({ error: 'New password is too long.' });
      return;
    }
    const existing = db.findUserById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (existing.password) {
      if (!currentPassword) {
        res.status(401).json({ error: 'Enter your current password first.' });
        return;
      }
      if (!verifyPassword(currentPassword, existing.password)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
    }
    const updated = await db.updateUser(req.params.id, {
      password: hashPassword(newPassword),
    } as Partial<AdminUserAccount>);
    res.json({ ok: true, user: publicUser(updated!) });
  }));

  // Fire-and-forget welcome email after client-side registration
  app.post('/api/auth/welcome', (req, res) => {
    const { userId, email, username } = (req.body || {}) as {
      userId?: string;
      email?: string;
      username?: string;
    };
    const addr = email?.trim() || '';
    if (!userId || !addr.includes('@')) {
      res.status(400).json({ error: 'userId and a valid email are required' });
      return;
    }
    const user = db.findUserById(userId);
    notifyUser('welcome', addr, {
      username: user?.username || username || 'Trader',
      amountKes: 0,
      method: 'Registration',
      reference: 'WELCOME',
      bonusKes: user ? user.bonus_balance_kes : undefined,
    });
    res.json({ ok: true, queued: true });
  });
}
