import 'dotenv/config';
import crypto from 'crypto';
import express, { Express, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  MpesaStkSession,
  StkProvider,
  TillType,
  getPaymentCreds,
  lookupStkSession,
  mutateStkSession,
  putStkSession,
} from './db';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface BuildAppOptions {
  /** Vite dev middlewares (local `npm run dev` only). */
  dev?: boolean;
  /** Serve the built dist/ folder and SPA catch-all (local `npm start` only). */
  static?: boolean;
}

// Daraja access token cache, keyed by the credentials it was issued for —
// saving new credentials in the admin console invalidates it immediately.
let cachedToken: { credsKey: string; token: string; expiresAt: number } | null = null;

const STACKHERO_BASE_URL = 'https://stackhero.co.ke';

function getStackHeroCreds() {
  return getPaymentCreds().stackhero;
}

function isStackHeroConfigured(): boolean {
  const sh = getStackHeroCreds();
  return Boolean(sh.accountId?.trim() && sh.secretKey?.trim());
}

/** Which gateway /api/mpesa-stk should use right now. */
function resolveStkProvider(): StkProvider {
  const pref = getPaymentCreds().stkProvider || 'auto';
  if (pref === 'stackhero') return 'stackhero';
  if (pref === 'daraja') return 'daraja';
  // auto: prefer StackHero when it is configured, Daraja otherwise
  return isStackHeroConfigured() ? 'stackhero' : 'daraja';
}

function darajaCredsKey(): string {
  const d = getPaymentCreds().daraja;
  return `${getDarajaEnv()}:${d.consumerKey?.trim() || ''}`;
}

function getDarajaEnv(): 'sandbox' | 'production' {
  return getPaymentCreds().daraja.env === 'production' ? 'production' : 'sandbox';
}

function getDarajaBaseUrl(): string {
  return getDarajaEnv() === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';
}

function normalizeKenyaPhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\s\-()]/g, '').replace(/^\+/, '');
  if (/^254[17]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^0[17]\d{8}$/.test(cleaned)) {
    return `254${cleaned.slice(1)}`;
  }
  if (/^[17]\d{8}$/.test(cleaned)) {
    return `254${cleaned}`;
  }
  return null;
}

function getNairobiTimestamp(): string {
  // Nairobi is strictly UTC+3 (no DST)
  const eat = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(eat.getUTCFullYear()) +
    pad(eat.getUTCMonth() + 1) +
    pad(eat.getUTCDate()) +
    pad(eat.getUTCHours()) +
    pad(eat.getUTCMinutes()) +
    pad(eat.getUTCSeconds())
  );
}

function resolveCallbackUrl(req: Request): string | null {
  return resolveGatewayCallbackUrl(req, '/api/mpesa-callback', getPaymentCreds().daraja.callbackUrl);
}

function resolveStackHeroCallbackUrl(req: Request): string | null {
  return resolveGatewayCallbackUrl(
    req,
    '/api/stackhero-callback',
    getStackHeroCreds().callbackUrl
  );
}

function resolveGatewayCallbackUrl(
  req: Request,
  callbackPath: string,
  configuredUrl: string | undefined
): string | null {
  const configured = configuredUrl?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }

  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && !appUrl.includes('MY_APP_URL')) {
    try {
      const base = new URL(appUrl);
      if (base.protocol === 'https:' || base.protocol === 'http:') {
        return new URL(callbackPath, base).toString();
      }
    } catch {
      // fall through
    }
  }

  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const proto = req.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  if (rawHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)) {
    try {
      const derived = new URL(`${proto}://${rawHost}${callbackPath}`);
      return derived.toString();
    } catch {
      return null;
    }
  }
  return null;
}

function resolveShortcodes(): {
  businessShortCode: string;
  partyB: string;
  transactionType: 'CustomerBuyGoodsOnline';
} | null {
  const paybill = getPaymentCreds().daraja.shortcodePaybill?.trim() || '';
  const buygoods = getPaymentCreds().daraja.shortcodeBuygoods?.trim() || '';

  if (!buygoods) return null;
  return {
    businessShortCode: paybill || buygoods,
    partyB: buygoods,
    transactionType: 'CustomerBuyGoodsOnline',
  };
}

async function getDarajaAccessToken(): Promise<string> {
  const consumerKey = getPaymentCreds().daraja.consumerKey?.trim();
  const consumerSecret = getPaymentCreds().daraja.consumerSecret?.trim();
  if (!consumerKey || !consumerSecret) {
    throw new Error(
      'M-Pesa is not configured — set the Daraja consumer key/secret in Admin → Payment Methods.'
    );
  }

  const credsKey = darajaCredsKey();
  if (cachedToken && cachedToken.credsKey === credsKey && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const basic = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  const resp = await fetch(
    `${getDarajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: 'GET',
      headers: {
        Authorization: `Basic ${basic}`,
      },
    }
  );

  const data = (await resp.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: string;
    errorMessage?: string;
  };

  if (!resp.ok || !data.access_token) {
    throw new Error(data.errorMessage || `Daraja auth failed (${resp.status})`);
  }

  const ttlSec = Math.max(60, Number.parseInt(data.expires_in || '3599', 10) - 60);
  cachedToken = {
    credsKey,
    token: data.access_token,
    expiresAt: Date.now() + ttlSec * 1000,
  };
  return data.access_token;
}

async function queryStackHeroStkStatus(session: MpesaStkSession): Promise<void> {
  const sh = getStackHeroCreds();
  if (!sh.accountId?.trim() || !sh.secretKey?.trim()) return;

  const resp = await fetch(`${STACKHERO_BASE_URL}/v1/tstatus`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      account_id: sh.accountId.trim(),
      secret_key: sh.secretKey.trim(),
      transaction_request_id: session.checkoutRequestId,
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    success?: boolean;
    data?: {
      status?: 'pending' | 'success' | 'cancelled' | 'timeout' | 'failed';
      result_desc?: string;
      mpesa_receipt?: string | null;
      transaction_date?: string | null;
      amount?: number;
    };
  };

  const st = data.data?.status;
  if (!st || st === 'pending') return;

  if (st === 'success') {
    const paidAmount = Number(data.data?.amount);
    if (Number.isFinite(paidAmount) && paidAmount < session.amountKes) {
      session.status = 'failed';
      session.resultDesc = 'Paid amount mismatch';
      return;
    }
    session.status = 'completed';
    session.resultCode = 0;
    session.resultDesc = data.data?.result_desc || 'Confirmed via M-Pesa';
    if (data.data?.mpesa_receipt) {
      session.mpesaReceiptNumber = String(data.data.mpesa_receipt);
    }
    if (data.data?.transaction_date) {
      session.transactionDate = String(data.data.transaction_date);
    }
  } else {
    session.status = 'failed';
    session.resultCode = st;
    session.resultDesc =
      data.data?.result_desc ||
      (st === 'cancelled'
        ? 'Transaction cancelled by user'
        : st === 'timeout'
          ? 'Transaction timed out'
          : 'Transaction cancelled or failed');
  }
}

async function queryDarajaStkStatus(session: MpesaStkSession): Promise<void> {
  const passkey = getPaymentCreds().daraja.passkey?.trim();
  const codes = resolveShortcodes();
  if (!passkey || !codes) return;

  const accessToken = await getDarajaAccessToken();
  const timestamp = getNairobiTimestamp();
  const password = Buffer.from(`${codes.businessShortCode}${passkey}${timestamp}`).toString(
    'base64'
  );

  const resp = await fetch(`${getDarajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      BusinessShortCode: codes.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: session.checkoutRequestId,
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    ResponseCode?: string;
    ResultCode?: string | number;
    ResultDesc?: string;
    errorCode?: string;
  };

  // Safaricom returns 500.001.1001 while customer hasn't finished PIN entry yet
  if (data.errorCode === '500.001.1001') {
    return;
  }

  if (data.ResultCode !== undefined) {
    const codeStr = String(data.ResultCode);
    if (codeStr === '0') {
      session.status = 'completed';
      session.resultCode = 0;
      session.resultDesc = data.ResultDesc || 'Confirmed via M-Pesa';
    } else {
      session.status = 'failed';
      session.resultCode = data.ResultCode;
      session.resultDesc = data.ResultDesc || 'Transaction cancelled or failed';
    }
  }
}

/**
 * Assembles the Express app: DB init, admin/auth API, M-Pesa STK rails and
 * the Messages-app feed. Everything is serverless-safe — on Vercel the same
 * builder runs inside api/index.ts with all options off.
 */
export async function buildApp(options: BuildAppOptions = {}): Promise<Express> {
  const app = express();
  app.set('trust proxy', 1);
  // Keep the raw body around — StackHero webhook signatures are HMAC over the
  // exact bytes Stripe-style (timestamp + '.' + rawBody), not re-serialized JSON.
  app.use(
    express.json({
      limit: '300kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );

  // Neon Postgres data layer + admin/auth API (falls back to a local file store when unconfigured)
  const { initDb, initStkSessions, initFeedStore } = await import('./db');
  const { registerAdminRoutes } = await import('./api');
  const { registerMessagesRoutes } = await import('./messages');
  await initDb();
  await initStkSessions();
  await initFeedStore();
  registerAdminRoutes(app);
  registerMessagesRoutes(app);

  // Public non-secret M-Pesa capability status
  app.get('/api/mpesa-config', (_req: Request, res: Response) => {
    const creds = getPaymentCreds().daraja;
    const configured = Boolean(
      creds.consumerKey?.trim() && creds.consumerSecret?.trim() && creds.passkey?.trim()
    );
    const supportsBuygoods = Boolean(creds.shortcodeBuygoods?.trim());
    const provider = resolveStkProvider();

    res.json({
      configured: provider === 'stackhero' ? isStackHeroConfigured() : configured && supportsBuygoods,
      env: getDarajaEnv(),
      provider,
      supportsPaybill: false,
      supportsBuygoods,
    });
  });

  // Initiate Safaricom Daraja Lipa Na M-Pesa Online (STK Push -> Buy Goods Till Number)
  app.post('/api/mpesa-stk', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        phone?: unknown;
        amount?: unknown;
        accountReference?: unknown;
      };

      const normalizedPhone = normalizeKenyaPhone(body.phone);
      if (!normalizedPhone) {
        res.status(400).json({
          error: 'Enter a valid Kenyan M-Pesa phone number (e.g. 0712345678 or 254712345678).',
        });
        return;
      }

      const parsedAmount = Math.round(Number(body.amount));
      if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
        res.status(400).json({
          error: 'Amount must be at least KSh 1.',
        });
        return;
      }

      const provider = resolveStkProvider();
      // StackHero caps at 250,000; Daraja Online Lipa caps lower
      const maxAmount = provider === 'stackhero' ? 250000 : 150000;
      if (parsedAmount > maxAmount) {
        res.status(400).json({
          error: `Amount must be between KSh 1 and KSh ${maxAmount.toLocaleString()}.`,
        });
        return;
      }

      const tillType: TillType = 'buygoods';

      if (provider === 'stackhero') {
        const sh = getStackHeroCreds();
        const accountId = sh.accountId?.trim();
        const secretKey = sh.secretKey?.trim();
        if (!accountId || !secretKey) {
          res.status(503).json({
            missingCredentials: true,
            error:
              'StackHero deposits are not configured yet. An admin must set the StackHero account ID and secret key in Admin → Payment Methods.',
          });
          return;
        }

        const callbackUrl = resolveStackHeroCallbackUrl(req);
        const rawRef =
          typeof body.accountReference === 'string' ? body.accountReference : 'EliteFX';
        // Paybill refs are letters/digits only (max 12); till refs keep the same
        // sanitization so one code path serves both account types.
        const reference = rawRef.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'EliteFX';

        const shResp = await fetch(`${STACKHERO_BASE_URL}/v1/stkpush`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            account_id: accountId,
            secret_key: secretKey,
            phone: normalizedPhone,
            amount: parsedAmount,
            reference,
            description: 'EliteFX Deposit',
            ...(callbackUrl ? { callback_url: callbackUrl } : {}),
          }),
        });

        const shData = (await shResp.json().catch(() => ({}))) as {
          success?: boolean;
          message?: string;
          error?: { code?: string; message?: string; details?: Record<string, string> };
          data?: {
            transaction_request_id?: string;
            status?: string;
            customer_message?: string;
          };
        };

        if (!shResp.ok || !shData.success || !shData.data?.transaction_request_id) {
          res.status(shResp.status === 401 || shResp.status === 403 ? 400 : 502).json({
            error:
              shData.error?.message ||
              (shData.error?.details ? Object.values(shData.error.details)[0] : undefined) ||
              'Failed to initiate M-Pesa STK Push via StackHero.',
          });
          return;
        }

        const session: MpesaStkSession = {
          checkoutRequestId: shData.data.transaction_request_id,
          merchantRequestId: '',
          phone: normalizedPhone,
          amountKes: parsedAmount,
          tillType,
          status: 'pending',
          provider: 'stackhero',
          createdAt: Date.now(),
          lastQueriedAt: Date.now(),
        };
        await putStkSession(session);

        res.json({
          checkoutRequestId: session.checkoutRequestId,
          merchantRequestId: session.merchantRequestId,
          customerMessage:
            shData.data.customer_message ||
            shData.message ||
            'Success. Request accepted for processing. Check your phone for the M-Pesa prompt.',
          responseDescription: shData.message || 'Success',
          status: session.status,
        });
        return;
      }

      // ---- Daraja (Safaricom) path ----
      const darajaCreds = getPaymentCreds().daraja;
      const passkey = darajaCreds.passkey?.trim();
      const consumerKey = darajaCreds.consumerKey?.trim();
      const consumerSecret = darajaCreds.consumerSecret?.trim();
      const codes = resolveShortcodes();
      const callbackUrl = resolveCallbackUrl(req);

      if (!consumerKey || !consumerSecret || !passkey || !codes || !callbackUrl) {
        res.status(503).json({
          missingCredentials: true,
          error:
            'M-Pesa deposits are not configured yet. An admin must set the Daraja consumer key, consumer secret, passkey, buy-goods shortcode, and callback URL in Admin → Payment Methods.',
        });
        return;
      }

      const accessToken = await getDarajaAccessToken();
      const timestamp = getNairobiTimestamp();
      const password = Buffer.from(
        `${codes.businessShortCode}${passkey}${timestamp}`
      ).toString('base64');

      const rawRef =
        typeof body.accountReference === 'string' ? body.accountReference : 'EliteFX';
      const accountReference =
        rawRef.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'EliteFX';

      const stkPayload = {
        BusinessShortCode: codes.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: codes.transactionType,
        Amount: parsedAmount,
        PartyA: normalizedPhone,
        PartyB: codes.partyB,
        PhoneNumber: normalizedPhone,
        CallBackURL: callbackUrl,
        AccountReference: accountReference,
        TransactionDesc: 'EliteFX Deposit',
      };

      const darajaResp = await fetch(
        `${getDarajaBaseUrl()}/mpesa/stkpush/v1/processrequest`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(stkPayload),
        }
      );

      const darajaData = (await darajaResp.json().catch(() => ({}))) as {
        MerchantRequestID?: string;
        CheckoutRequestID?: string;
        ResponseCode?: string;
        ResponseDescription?: string;
        CustomerMessage?: string;
        errorMessage?: string;
      };

      if (
        !darajaResp.ok ||
        darajaData.ResponseCode !== '0' ||
        !darajaData.CheckoutRequestID
      ) {
        res.status(400).json({
          error:
            darajaData.errorMessage ||
            darajaData.ResponseDescription ||
            'Failed to initiate M-Pesa STK Push.',
        });
        return;
      }

      const session: MpesaStkSession = {
        checkoutRequestId: darajaData.CheckoutRequestID,
        merchantRequestId: darajaData.MerchantRequestID || '',
        phone: normalizedPhone,
        amountKes: parsedAmount,
        tillType,
        status: 'pending',
        provider: 'daraja',
        createdAt: Date.now(),
        lastQueriedAt: Date.now(),
      };
      await putStkSession(session);

      res.json({
        checkoutRequestId: session.checkoutRequestId,
        merchantRequestId: session.merchantRequestId,
        customerMessage:
          darajaData.CustomerMessage ||
          'Success. Request accepted for processing. Check your phone for the M-Pesa prompt.',
        responseDescription: darajaData.ResponseDescription || 'Success',
        status: session.status,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'M-Pesa STK request failed.';
      res.status(502).json({ error: msg });
    }
  });

  // StackHero STK result webhook (https://stackhero.co.ke/docs — Webhooks).
  // Events: stkpush.success / failed / cancelled / timeout. Signature is
  // HMAC-SHA256 over `${timestamp}.${rawBody}` with the account's webhook secret.
  app.post('/api/stackhero-callback', async (req: Request, res: Response) => {
    try {
      const webhookSecret = getStackHeroCreds().webhookSecret?.trim();
      const timestamp = req.get('x-stackhero-timestamp') || '';
      const signature = req.get('x-stackhero-signature') || '';

      if (webhookSecret) {
        const raw = (req as Request & { rawBody?: Buffer }).rawBody;
        if (!raw || !timestamp || !signature) {
          res.status(401).json({ error: 'Missing signature' });
          return;
        }
        const expected =
          'sha256=' +
          crypto.createHmac('sha256', webhookSecret).update(`${timestamp}.${raw.toString('utf8')}`).digest('hex');
        const a = Buffer.from(expected);
        const b = Buffer.from(signature);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          res.status(401).json({ error: 'Invalid signature' });
          return;
        }
        const ts = Number.parseInt(timestamp, 10);
        // Reject replays older than 5 minutes (clock skew of a few seconds allowed)
        if (Number.isFinite(ts) && Math.abs(Date.now() / 1000 - ts) > 5 * 60) {
          res.status(401).json({ error: 'Stale timestamp' });
          return;
        }
      }

      const payload = (req.body || {}) as {
        event?: string;
        data?: {
          transaction_request_id?: string;
          status?: 'pending' | 'success' | 'cancelled' | 'timeout' | 'failed';
          result_desc?: string;
          amount?: number;
          mpesa_receipt?: string | null;
          transaction_date?: string | null;
        };
      };

      const txId = payload.data?.transaction_request_id;
      const event = payload.event || '';
      if (txId && event.startsWith('stkpush.')) {
        await mutateStkSession(txId, (session) => {
          if (session.provider !== 'stackhero' || session.status !== 'pending') return;
          const st = payload.data?.status;
          if (!st || st === 'pending') return;

          if (st === 'success') {
            const paidAmount = Number(payload.data?.amount);
            if (Number.isFinite(paidAmount) && paidAmount < session.amountKes) {
              session.status = 'failed';
              session.resultDesc = 'Paid amount mismatch';
              return;
            }
            session.status = 'completed';
            session.resultCode = 0;
            session.resultDesc = payload.data?.result_desc || 'Confirmed via M-Pesa';
            if (payload.data?.mpesa_receipt) {
              session.mpesaReceiptNumber = String(payload.data.mpesa_receipt);
            }
            if (payload.data?.transaction_date) {
              session.transactionDate = String(payload.data.transaction_date);
            }
          } else {
            session.status = 'failed';
            session.resultCode = st;
            session.resultDesc =
              payload.data?.result_desc ||
              (st === 'cancelled'
                ? 'Transaction cancelled by user'
                : st === 'timeout'
                  ? 'Transaction timed out'
                  : 'Transaction cancelled or failed');
          }
        });
      }
    } catch {
      // Never crash webhook ack
    }

    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  });

  // Safaricom Daraja STK Callback Webhook
  app.post('/api/mpesa-callback', async (req: Request, res: Response) => {
    try {
      const stkCallback = (req.body as {
        Body?: {
          stkCallback?: {
            MerchantRequestID?: string;
            CheckoutRequestID?: string;
            ResultCode?: number;
            ResultDesc?: string;
            CallbackMetadata?: {
              Item?: Array<{ Name?: string; Value?: string | number }>;
            };
          };
        };
      })?.Body?.stkCallback;

      if (stkCallback?.CheckoutRequestID) {
        const updated = await mutateStkSession(stkCallback.CheckoutRequestID, (session) => {
          if (
            session.status === 'pending' &&
            (!session.merchantRequestId ||
              !stkCallback.MerchantRequestID ||
              session.merchantRequestId === stkCallback.MerchantRequestID)
          ) {
            session.resultCode = stkCallback.ResultCode;
            session.resultDesc = stkCallback.ResultDesc || '';

            if (stkCallback.ResultCode === 0) {
              const items = stkCallback.CallbackMetadata?.Item || [];
              const receiptItem = items.find((i) => i.Name === 'MpesaReceiptNumber');
              const amountItem = items.find((i) => i.Name === 'Amount');
              const dateItem = items.find((i) => i.Name === 'TransactionDate');
              const paidAmount =
                amountItem?.Value !== undefined ? Number(amountItem.Value) : session.amountKes;

              if (Number.isFinite(paidAmount) && paidAmount >= session.amountKes) {
                session.status = 'completed';
                if (receiptItem?.Value !== undefined) {
                  session.mpesaReceiptNumber = String(receiptItem.Value);
                }
                if (dateItem?.Value !== undefined) {
                  session.transactionDate = String(dateItem.Value);
                }
              } else {
                session.status = 'failed';
                session.resultDesc = 'Paid amount mismatch';
              }
            } else {
              session.status = 'failed';
            }
          }
        });
        void updated;
      }
    } catch {
      // Never crash webhook ack
    }

    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  });

  // Poll STK Checkout Status (reads callback result and falls back to Daraja STK Query)
  app.get('/api/mpesa-status/:checkoutRequestId', async (req: Request, res: Response) => {
    const rawId = req.params.checkoutRequestId;
    if (typeof rawId !== 'string' || !/^[a-zA-Z0-9_\-:.]{6,120}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid checkoutRequestId' });
      return;
    }

    const session = await lookupStkSession(rawId);
    if (!session) {
      res.status(404).json({ error: 'STK session not found or expired' });
      return;
    }

    // If callback hasn't arrived yet and 4+ seconds passed since last gateway query, ask the gateway
    if (session.status === 'pending' && Date.now() - session.lastQueriedAt >= 4000) {
      await mutateStkSession(rawId, (s) => {
        s.lastQueriedAt = Date.now();
      });
      try {
        // The query helper mutates the shared session object; persist its result
        if (session.provider === 'stackhero') {
          await queryStackHeroStkStatus(session);
        } else {
          await queryDarajaStkStatus(session);
        }
        await mutateStkSession(rawId, () => undefined);
      } catch {
        // Keep pending on transient query errors
      }
    }

    res.json({
      checkoutRequestId: session.checkoutRequestId,
      status: session.status,
      amountKes: session.amountKes,
      mpesaReceiptNumber: session.mpesaReceiptNumber || null,
      resultDesc: session.resultDesc || null,
    });
  });

  if (options.dev) {
    // The admin console is a second page (admin.html) in the same Vite
    // project. Rewrite /admin* to it so Vite transforms and serves it live;
    // this mirrors the /admin -> /admin.html rewrites in vercel.json.
    // Mounted at root (no path prefix): a path-prefixed app.use() would let
    // Express restore req.url after the layer, undoing the rewrite.
    app.use((req: Request, _res: Response, next: Function) => {
      // Page requests under /admin (no file extension) map to admin.html;
      // /admin/src/* assets pass through to Vite untouched.
      if (req.path.startsWith('/admin') && !path.extname(req.path)) {
        req.url = '/admin.html';
      }
      next();
    });
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (options.static) {
    const distDir = path.resolve(__dirname, '..', 'dist');
    app.use(express.static(distDir));
    // Admin console page (admin.html) — same single-deployment layout as Vercel
    app.get(['/admin', '/admin/*'], (_req: Request, res: Response) => {
      const adminFile = path.join(distDir, 'admin.html');
      if (fs.existsSync(adminFile)) {
        res.sendFile(adminFile);
      } else {
        res.status(404).send('Admin build output not found');
      }
    });
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }
  // On Vercel (neither dev nor static) static assets and the SPA fallback are
  // served by the CDN via vercel.json rewrites — the function only handles /api.

  return app;
}
