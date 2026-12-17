import { Request, Response, Express } from 'express';
import { AdminLedgerTxn, AdminUserAccount } from '../src/types/admin';
import {
  FeedMessage,
  creditMpesaWallet,
  findFeedUser,
  getFeedMessages,
  getPushTokensForUser,
  insertFeedMessage,
  mpesaBalanceOf,
  putPushToken,
  removePushToken,
  setTxnMpesaBalance,
} from './db';
import { fcmSource, sendFcmData } from './fcm';

/**
 * The trading site's contract with the native Messages app:
 *
 *   GET  /api/messages?username=<identifier>
 *        Identity resolves exactly like the site's own login (username ->
 *        phone digits -> email). Returns { messages: [{ id, title, body,
 *        read, at }] } — one entry per withdrawal notification, newest first.
 *
 *   POST /api/messages/devices  { identifier, token }
 *        Binds the phone's FCM token to the account so payout receipts are
 *        pushed the moment they settle (data message: { id, title, body }).
 *
 * Every notification is grouped into a thread by its sender title, so MPESA
 * payouts land in the "MPESA" thread and crypto payouts in "ZELIONFX" — their
 * respective threads — even when both methods are mixed.
 */

const MOBILE_MONEY_PATTERN = /m[\s-]?pesa|tigo|airtel|mobile[\s-]?money/i;

/** Thread sender title for a withdrawal method ("MPESA", "ZELIONFX", "Bank", …). */
function threadTitleForMethod(method: string): string {
  const m = (method || '').trim();
  if (!m) return 'MPESA';
  if (MOBILE_MONEY_PATTERN.test(m)) return 'MPESA';
  if (/crypt|usdt|btc|bitcoin|eth|sol|ltc|wallet/i.test(m)) return 'ZELIONFX';
  if (/bank/i.test(m)) return 'Bank';
  // Fall back to a deterministic per-method thread
  return m.replace(/\s+/g, ' ').slice(0, 20);
}

function formatStamp(at: Date): string {
  // M-Pesa-style: "26/6/25 at 2:31 PM" (Africa/Nairobi wall clock)
  const eat = new Date(at.getTime() + 3 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const h24 = eat.getUTCHours();
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const ampm = h24 < 12 ? 'AM' : 'PM';
  return `${pad(eat.getUTCDate())}/${pad(eat.getUTCMonth() + 1)}/${String(
    eat.getUTCFullYear()
  ).slice(2)} at ${h12}:${pad(eat.getUTCMinutes())} ${ampm}`;
}

function kes(amount: number): string {
  return Math.round(amount).toLocaleString('en-KE');
}

/** M-Pesa SMS money format: "Ksh1,290.00" (two decimals). */
function kes2(amount: number): string {
  return (Number.isFinite(amount) ? amount : 0).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Builds the SMS-style body the Messages app shows in the thread. */
function buildWithdrawalBody(
  txn: Pick<AdminLedgerTxn, 'amountKes' | 'method' | 'reference' | 'status' | 'note' | 'updatedAt'>,
  user: Pick<AdminUserAccount, 'username'>,
  mpesaBalanceKes: number,
  outcome: 'completed' | 'rejected'
): string {
  const stamp = formatStamp(new Date(txn.updatedAt || Date.now()));
  if (outcome === 'rejected') {
    return (
      `Withdrawal of KSh ${kes(txn.amountKes)} requested at ${stamp} was declined. ` +
      `The full amount has been returned to your ZelionFX wallet. ` +
      `Ref ${txn.reference}.${txn.note ? ` Reason: ${txn.note}.` : ''}`
    );
  }
  if (threadTitleForMethod(txn.method) === 'MPESA') {
    // Mirrors the genuine Safaricom "received" SMS layout.
    return (
      `${txn.reference} Confirmed.You have received Ksh${kes2(txn.amountKes)} from ZELIONFX LTD ` +
      `on ${stamp}  New M-PESA balance is Ksh${kes2(mpesaBalanceKes)}. ` +
      `Invest & earn daily interest with ZIIDI on https://saf.cx/cF6ir`
    );
  }
  if (threadTitleForMethod(txn.method) === 'ZELIONFX') {
    return (
      `Payout confirmed: KSh ${kes(txn.amountKes)} via ${txn.method} withdrawn at ${stamp}. ` +
      `Ref ${txn.reference}. Auto withdrawal processed instantly — broadcast on-chain.`
    );
  }
  return (
    `Withdrawal of KSh ${kes(txn.amountKes)} via ${txn.method} completed at ${stamp}. ` +
    `Ref ${txn.reference}. Auto withdrawal processed instantly.`
  );
}

/**
 * Stores a withdrawal notification in the user's feed and pushes it to every
 * registered Messages-app device. Fire-and-forget; never throws.
 */
export async function notifyWithdrawal(
  user: AdminUserAccount,
  txn: AdminLedgerTxn,
  outcome: 'completed' | 'rejected'
): Promise<void> {
  try {
    const title = threadTitleForMethod(txn.method);
    // The receipt must quote a growing M-Pesa wallet balance, so credit the
    // payout into the simulated wallet *before* rendering the SMS. The ledger
    // txn keeps the snapshot, so replays/re-sends never double-credit.
    let mpesaBalanceKes = mpesaBalanceOf(user);
    if (outcome === 'completed' && title === 'MPESA') {
      if (typeof txn.mpesa_balance_kes === 'number') {
        mpesaBalanceKes = txn.mpesa_balance_kes;
      } else {
        const credited = await creditMpesaWallet(user.id, txn.amountKes);
        if (credited !== null) {
          mpesaBalanceKes = credited;
          await setTxnMpesaBalance(txn.id, credited);
        }
      }
    }
    const body = buildWithdrawalBody(txn, user, mpesaBalanceKes, outcome);
    const id = `wd_${txn.id}_${outcome}`;
    const msg: FeedMessage = await insertFeedMessage(user.id, title, body, id);

    const tokens = (await getPushTokensForUser(user.id)).map((t) => t.token);
    if (tokens.length === 0) {
      console.log(
        `[messages] ${title} alert stored for ${user.username} (no devices registered — polling will deliver it)`
      );
      return;
    }
    if (fcmSource() === 'none') {
      console.log(
        `[messages] ${title} alert stored for ${user.username} (no FCM credentials — polling will deliver it)`
      );
      return;
    }
    void sendFcmData(tokens, { id: msg.id, title, body }).then((res) => {
      for (const bad of res.invalidTokens) {
        void removePushToken(bad).catch(() => undefined);
      }
      console.log(
        `[messages] ${title} alert → ${user.username}: pushed to ${res.sent}/${tokens.length} device(s)`
      );
    });
  } catch (err) {
    console.error(
      '[messages] withdrawal notification failed:',
      err instanceof Error ? err.message : err
    );
  }
}

export function registerMessagesRoutes(app: Express): void {
  // Feed poll — the Messages app pulls this every few seconds as a fallback
  app.get('/api/messages', async (req: Request, res: Response) => {
    const raw = String(req.query.username ?? '').trim();
    if (!raw) {
      res.status(400).json({ error: 'username query is required' });
      return;
    }
    const user = findFeedUser(raw);
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    if (user.status !== 'active') {
      res.status(403).json({ error: 'Account ' + user.status });
      return;
    }
    const messages = (await getFeedMessages(user.id)).map(({ userId: _u, ...m }) => m);
    res.json({ messages });
  });

  // FCM device registration — binds a phone to the linked account for instant push
  app.post('/api/messages/devices', async (req: Request, res: Response) => {
    const { identifier, token } = (req.body || {}) as { identifier?: string; token?: string };
    const id = (identifier || '').trim();
    const fcm = (token || '').trim();
    if (!id || !fcm || fcm.length > 4096) {
      res.status(400).json({ error: 'identifier and token are required' });
      return;
    }
    const user = findFeedUser(id);
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    await putPushToken({ token: fcm, userId: user.id, identifier: id, updatedAt: Date.now() });
    console.log(`[messages] device registered for ${user.username} (${user.id})`);
    res.json({ ok: true });
  });

  // Diagnostics: is instant push live on this deployment?
  app.get('/api/messages/push-status', (_req: Request, res: Response) => {
    const source = fcmSource();
    res.json({ fcmConfigured: source !== 'none', source });
  });
}
