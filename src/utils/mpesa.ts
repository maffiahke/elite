export type MpesaTillType = 'paybill' | 'buygoods';

export interface MpesaConfigInfo {
  configured: boolean;
  env: 'sandbox' | 'production';
  /** Which gateway handles STK pushes: 'stackhero', 'daraja', or 'auto' resolved server-side. */
  provider?: 'stackhero' | 'daraja';
  supportsPaybill: boolean;
  supportsBuygoods: boolean;
}

export interface StkPushResponse {
  checkoutRequestId: string;
  merchantRequestId: string;
  customerMessage: string;
  responseDescription: string;
  status: 'pending' | 'completed' | 'failed';
}

export interface StkStatusResponse {
  checkoutRequestId: string;
  status: 'pending' | 'completed' | 'failed';
  amountKes: number;
  mpesaReceiptNumber: string | null;
  resultDesc: string | null;
}

export async function fetchMpesaConfig(): Promise<MpesaConfigInfo> {
  const resp = await fetch('/api/mpesa-config');
  if (!resp.ok) {
    throw new Error('Unable to fetch M-Pesa configuration.');
  }
  return (await resp.json()) as MpesaConfigInfo;
}

export async function initiateMpesaStk(params: {
  phone: string;
  amountKes: number;
  tillType?: MpesaTillType;
  accountReference?: string;
}): Promise<StkPushResponse> {
  const resp = await fetch('/api/mpesa-stk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: params.phone,
      amount: Math.round(params.amountKes),
      tillType: params.tillType || 'buygoods',
      accountReference: params.accountReference || 'EliteFX',
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as Partial<StkPushResponse> & {
    error?: string;
  };

  if (!resp.ok || !data.checkoutRequestId) {
    throw new Error(data.error || 'Failed to initiate M-Pesa STK Push.');
  }

  return data as StkPushResponse;
}

export async function getMpesaStatus(checkoutRequestId: string): Promise<StkStatusResponse> {
  const resp = await fetch(`/api/mpesa-status/${encodeURIComponent(checkoutRequestId)}`);
  const data = (await resp.json().catch(() => ({}))) as Partial<StkStatusResponse> & {
    error?: string;
  };
  if (!resp.ok || !data.status) {
    throw new Error(data.error || 'Failed to check M-Pesa transaction status.');
  }
  return data as StkStatusResponse;
}

export async function waitForMpesaStkConfirmation(options: {
  checkoutRequestId: string;
  signal?: AbortSignal;
  intervalMs?: number;
  maxAttempts?: number;
}): Promise<StkStatusResponse> {
  const intervalMs = options.intervalMs ?? 2500;
  const maxAttempts = options.maxAttempts ?? 36;

  for (let i = 0; i < maxAttempts; i += 1) {
    if (options.signal?.aborted) {
      throw new Error('Payment confirmation cancelled.');
    }

    await new Promise<void>((resolve, reject) => {
      const id = window.setTimeout(resolve, intervalMs);
      options.signal?.addEventListener(
        'abort',
        () => {
          window.clearTimeout(id);
          reject(new Error('Payment confirmation cancelled.'));
        },
        { once: true }
      );
    });

    const st = await getMpesaStatus(options.checkoutRequestId);
    if (st.status === 'completed') {
      return st;
    }
    if (st.status === 'failed') {
      throw new Error(st.resultDesc || 'M-Pesa payment was cancelled or declined.');
    }
  }

  throw new Error('M-Pesa confirmation timed out. If you entered your PIN, check History shortly.');
}
