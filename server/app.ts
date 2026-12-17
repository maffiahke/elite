import 'dotenv/config';
import express, { Express, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  MpesaStkSession,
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
  const configured = getPaymentCreds().daraja.callbackUrl?.trim();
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
        return new URL('/api/mpesa-callback', base).toString();
      }
    } catch {
      // fall through
    }
  }

  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const proto = req.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  if (rawHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)) {
    try {
      const derived = new URL(`${proto}://${rawHost}/api/mpesa-callback`);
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
  app.use(express.json({ limit: '300kb' }));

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

    res.json({
      configured: configured && supportsBuygoods,
      env: getDarajaEnv(),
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
      if (!Number.isFinite(parsedAmount) || parsedAmount < 1 || parsedAmount > 150000) {
        res.status(400).json({
          error: 'Amount must be between KSh 1 and KSh 150,000.',
        });
        return;
      }

      const tillType: TillType = 'buygoods';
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

    // If callback hasn't arrived yet and 4+ seconds passed since last Daraja query, check STK Query API
    if (session.status === 'pending' && Date.now() - session.lastQueriedAt >= 4000) {
      await mutateStkSession(rawId, (s) => {
        s.lastQueriedAt = Date.now();
      });
      try {
        // queryDarajaStkStatus mutates the shared session object; persist its result
        await queryDarajaStkStatus(session);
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
