import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Loader2, RefreshCw, Smartphone, X } from 'lucide-react';
import { CurrencyCode, PublicSettings, UserAccount } from '../types/market';
import {
  getMpesaStatus,
  initiateMpesaStk,
  waitForMpesaStkConfirmation,
} from '../utils/mpesa';
import { CryptoDepositPanel } from './CryptoDepositPanel';

interface DepositModalProps {
  open: boolean;
  onClose: () => void;
  user: UserAccount | null;
  settings: PublicSettings;
  /** Account currency: KES for Kenya, USD everywhere else. */
  currency?: CurrencyCode;
  onDepositConfirmed: (
    amountKes: number,
    bonusKes: number,
    method: string,
    options?: { status?: 'completed' | 'pending'; reference?: string }
  ) => void;
  onLoginRequired: () => void;
}

const QUICK_KES = [500, 1000, 2000, 5000, 10000, 20000];

export const DepositModal: React.FC<DepositModalProps> = ({
  open,
  onClose,
  user,
  settings,
  currency = 'KES',
  onDepositConfirmed,
  onLoginRequired,
}) => {
  const isUsd = currency === 'USD';
  const rate = settings.conversion_rate || 129;
  const sym = isUsd ? '$' : 'KSh';
  /** Amount typed in the account currency → KES ledger value. */
  const toLedgerKes = (v: number) => Math.round(isUsd ? v * rate : v);
  const limitInCurrency = (kes: number) => (isUsd ? kes / rate : kes);
  const fmtLimit = (kes: number) =>
    `${sym} ${limitInCurrency(kes).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  const quickAmounts = isUsd ? [5, 10, 25, 50, 100, 200] : QUICK_KES;

  const [method, setMethod] = useState<'mpesa' | 'tigopesa' | 'airtel' | 'crypto'>('mpesa');
  const [amountStr, setAmountStr] = useState(() => (currency === 'USD' ? '25' : '1000'));
  const [phone, setPhone] = useState(user?.phone || '0712345678');
  const [step, setStep] = useState<'form' | 'pending' | 'completed' | 'submitted'>('form');
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [customerMessage, setCustomerMessage] = useState('');

  // Deposit methods follow the admin console toggles (Settings → Payment Methods)
  const availableMethods = (
    [
      { id: 'mpesa', label: 'MPESA', enabled: settings.mpesa_enabled },
      { id: 'crypto', label: 'Crypto (BTC / USDT)', enabled: settings.nowpayments_enabled },
      { id: 'tigopesa', label: settings.tigopesa_name, enabled: settings.tigopesa_enabled },
      { id: 'airtel', label: settings.airtel_name, enabled: settings.airtel_enabled },
    ] as const
  ).filter((m) => m.enabled);

  // If the selected method gets disabled while the modal is open, fall back
  // to the first available one.
  useEffect(() => {
    if (availableMethods.length && !availableMethods.some((m) => m.id === method)) {
      setMethod(availableMethods[0].id);
    }
  }, [availableMethods, method]);
  const [receiptNumber, setReceiptNumber] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<{
    coinSymbol: string;
    cryptoAmount: string;
    txHash: string;
  } | null>(null);
  const [checkingManual, setCheckingManual] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      return;
    }
    setPhone(user?.phone || '0712345678');
    setError('');
    setReceiptNumber(null);
    setSubmittedSummary(null);
    setCheckoutId(null);
    setStep('form');
  }, [open, user?.phone]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!open) return null;

  const amountKes = toLedgerKes(Number.parseFloat(amountStr) || 0);
  const bonusEligible =
    settings.deposit_bonus_enabled && amountKes >= settings.min_deposit_kes;
  const bonusKes = bonusEligible
    ? Math.round((amountKes * settings.deposit_bonus_percent) / 100)
    : 0;

  const methodLabel =
    method === 'mpesa'
      ? 'MPESA'
      : method === 'tigopesa'
        ? settings.tigopesa_name
        : method === 'airtel'
          ? settings.airtel_name
          : 'Crypto';

  const handleCancelPending = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStep('form');
  };

  const handleManualCheck = async () => {
    if (!checkoutId) return;
    setCheckingManual(true);
    setError('');
    try {
      const st = await getMpesaStatus(checkoutId);
      if (st.status === 'completed') {
        abortRef.current?.abort();
        setReceiptNumber(st.mpesaReceiptNumber);
        onDepositConfirmed(
          amountKes,
          bonusKes,
          st.mpesaReceiptNumber ? `${methodLabel} · ${st.mpesaReceiptNumber}` : methodLabel
        );
        setStep('completed');
      } else if (st.status === 'failed') {
        abortRef.current?.abort();
        setError(st.resultDesc || 'M-Pesa payment was cancelled or failed.');
        setStep('form');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check payment status.');
    } finally {
      setCheckingManual(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      onClose();
      onLoginRequired();
      return;
    }
    if (amountKes < settings.min_deposit_kes || amountKes > settings.max_deposit_kes) {
      setError(
        `Enter an amount between ${fmtLimit(settings.min_deposit_kes)} and ${fmtLimit(settings.max_deposit_kes)}.`
      );
      return;
    }

    setError('');
    setReceiptNumber(null);

    if (method === 'mpesa') {
      const controller = new AbortController();
      abortRef.current?.abort();
      abortRef.current = controller;

      setStep('pending');
      setCustomerMessage(`Sending Safaricom MPESA STK Push to ${phone}…`);
      try {
        const initRes = await initiateMpesaStk({
          phone,
          amountKes,
          tillType: 'buygoods',
          accountReference: user.username || 'ZelionFX',
        });
        setCheckoutId(initRes.checkoutRequestId);
        setCustomerMessage(initRes.customerMessage);

        const confirmed = await waitForMpesaStkConfirmation({
          checkoutRequestId: initRes.checkoutRequestId,
          signal: controller.signal,
        });
        setReceiptNumber(confirmed.mpesaReceiptNumber);
        onDepositConfirmed(
          amountKes,
          bonusKes,
          confirmed.mpesaReceiptNumber
            ? `${methodLabel} · ${confirmed.mpesaReceiptNumber}`
            : methodLabel
        );
        setStep('completed');
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Failed to process M-Pesa STK Push.');
        setStep('form');
      }
      return;
    }

    setStep('pending');
    setCustomerMessage(`Confirming ${methodLabel} payment reference…`);
    setTimeout(() => {
      onDepositConfirmed(amountKes, bonusKes, methodLabel);
      setStep('completed');
    }, 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] text-gray-900 dark:text-white p-5 shadow-2xl space-y-4 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Deposit Funds</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Top up via MPESA or Crypto
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'submitted' && submittedSummary ? (
          <div className="py-5 text-center space-y-3">
            <Clock className="w-12 h-12 text-amber-400 mx-auto" />
            <div className="text-lg font-bold">Submitted for Approval</div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Your {submittedSummary.coinSymbol} deposit of{' '}
              <strong className="font-mono text-gray-900 dark:text-white">
                {submittedSummary.cryptoAmount} {submittedSummary.coinSymbol}
              </strong>{' '}
              ({sym} {(isUsd ? amountKes / rate : amountKes).toLocaleString(undefined, { maximumFractionDigits: 2 })}) has been submitted for verification.
            </p>
            {submittedSummary.txHash && (
              <div className="text-[11px] font-mono bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] rounded-lg px-3 py-2 break-all text-gray-600 dark:text-gray-300">
                TxHash: {submittedSummary.txHash}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setStep('form');
                onClose();
              }}
              className="w-full h-11 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-sm"
            >
              Done
            </button>
          </div>
        ) : step === 'completed' ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#10b981] mx-auto" />
            <div className="text-lg font-bold">Deposit Credited!</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {fmtLimit(amountKes)} via {methodLabel}
              {receiptNumber ? ` (Receipt ${receiptNumber})` : ''}
              {bonusKes > 0 ? ` + ${fmtLimit(bonusKes)} bonus` : ''} added to your
              account.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep('form');
                onClose();
              }}
              className="w-full h-11 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-sm"
            >
              Start trading
            </button>
          </div>
        ) : step === 'pending' ? (
          <div className="py-6 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-[#10b981] animate-spin mx-auto" />
            <div className="text-sm font-bold">
              {method === 'mpesa' ? 'MPESA STK Push Sent' : `Processing ${methodLabel}…`}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {customerMessage ||
                `Check ${phone} and enter your M-Pesa PIN to confirm ${fmtLimit(amountKes)}.`}
            </p>
            {checkoutId && (
              <div className="text-[10px] font-mono text-gray-400 break-all px-2">
                Ref: {checkoutId}
              </div>
            )}
            <div className="flex items-center justify-center gap-2 pt-2">
              {method === 'mpesa' && checkoutId && (
                <button
                  type="button"
                  disabled={checkingManual}
                  onClick={handleManualCheck}
                  className="h-10 px-4 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingManual ? 'animate-spin' : ''}`} />
                  Check Status
                </button>
              )}
              <button
                type="button"
                onClick={handleCancelPending}
                className="h-10 px-5 rounded-lg border border-gray-300 dark:border-[#374151] text-xs font-semibold text-gray-600 dark:text-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {availableMethods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMethod(m.id);
                    setError('');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                    method === m.id
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/15 text-[var(--theme-accent)]'
                      : 'border-gray-200 dark:border-[#374151] text-gray-600 dark:text-gray-300 hover:border-gray-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-gray-600 dark:text-gray-300">
                  Amount ({isUsd ? 'USD' : 'KES'})
                </span>
                <span className="font-mono text-gray-500">
                  Min: {fmtLimit(settings.min_deposit_kes)} · Max: {fmtLimit(settings.max_deposit_kes)}
                </span>
              </div>
              <input
                type="number"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] font-mono text-base font-bold focus:outline-none focus:border-[var(--theme-accent)]"
              />
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {quickAmounts.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmountStr(String(v))}
                    className={`py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      amountKes === toLedgerKes(v)
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-black font-bold'
                        : 'border-gray-200 dark:border-[#374151] bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {sym} {v.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {method === 'mpesa' && (
              <div className="space-y-2">
                <div>
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
                    M-Pesa Phone Number
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0712 345 678"
                      className="w-full h-10 pl-9 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm font-mono focus:outline-none focus:border-[var(--theme-accent)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {(method === 'tigopesa' || method === 'airtel') && (
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] text-xs space-y-1">
                <div className="text-gray-500">Paybill Number</div>
                <div className="font-mono font-bold text-base text-[var(--theme-accent)]">
                  {method === 'tigopesa' ? settings.tigopesa_paybill : settings.airtel_paybill}
                </div>
                <div className="text-gray-500">
                  Use your registered phone number as the account reference.
                </div>
              </div>
            )}

            {method === 'crypto' ? (
              <CryptoDepositPanel
                amountKes={Number.parseFloat(amountStr) || 0}
                currency={currency}
                conversionRate={settings.conversion_rate}
                minDepositKes={settings.min_deposit_kes}
                maxDepositKes={settings.max_deposit_kes}
                walletOverrides={{
                  BTC: settings.crypto_wallet_btc,
                  USDT: settings.crypto_wallet_usdt,
                  ETH: settings.crypto_wallet_eth,
                  SOL: settings.crypto_wallet_sol,
                  LTC: settings.crypto_wallet_ltc,
                }}
                onSubmitForApproval={({ coin, cryptoAmountStr, txHash }) => {
                  if (!user) {
                    onClose();
                    onLoginRequired();
                    return;
                  }
                  onDepositConfirmed(
                    amountKes,
                    bonusKes,
                    `Crypto · ${coin.symbol} (${cryptoAmountStr} ${coin.symbol})`,
                    {
                      status: 'pending',
                      reference: txHash || 'Pending Approval',
                    }
                  );
                  setSubmittedSummary({
                    coinSymbol: coin.symbol,
                    cryptoAmount: cryptoAmountStr,
                    txHash,
                  });
                  setStep('submitted');
                }}
              />
            ) : (
              <>
                {error && <p className="text-xs text-[#ef4444] font-medium leading-snug">{error}</p>}
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full h-12 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-sm transition-colors"
                >
                  {bonusKes > 0
                    ? `Deposit ${fmtLimit(amountKes)} + get ${fmtLimit(bonusKes)} bonus`
                    : `Deposit via ${methodLabel}`}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full h-8 text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white"
            >
              Maybe later
            </button>
          </>
        )}
      </div>
    </div>
  );
};
