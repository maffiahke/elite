import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Phone, ShieldCheck, X } from 'lucide-react';
import { CurrencyCode, UserAccount } from '../types/market';
import { initiateMpesaStk, waitForMpesaStkConfirmation } from '../utils/mpesa';
import { maskUsername } from '../utils/privacy';

interface WelcomeBonusModalProps {
  open: boolean;
  user: UserAccount | null;
  currency?: CurrencyCode;
  conversionRate?: number;
  onClose: () => void;
  onDepositConfirmed: (amountKes: number, bonusKes: number, method: string) => void;
}

export const WelcomeBonusModal: React.FC<WelcomeBonusModalProps> = ({
  open,
  user,
  currency = 'KES',
  conversionRate = 129,
  onClose,
  onDepositConfirmed,
}) => {
  const isUsd = currency === 'USD';
  const sym = isUsd ? '$' : 'KSh';
  const minDeposit = isUsd ? 5 : 300;
  const maxDeposit = isUsd ? 800 : 100000;
  const tierThresholds = isUsd
    ? ([
        { min: 5, pct: 50, label: '$5+' },
        { min: 10, pct: 100, label: '$10+' },
        { min: 40, pct: 200, label: '$40+' },
      ] as const)
    : ([
        { min: 300, pct: 50, label: 'KSh 300+' },
        { min: 1000, pct: 100, label: 'KSh 1,000+' },
        { min: 5000, pct: 200, label: 'KSh 5,000+' },
      ] as const);
  const quickAmounts = isUsd ? [5, 10, 25, 50] : [300, 500, 1000, 2000];

  const [amountStr, setAmountStr] = useState(String(minDeposit));
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [step, setStep] = useState<'offer' | 'stk' | 'waiting' | 'done'>('offer');
  const [stkMessage, setStkMessage] = useState('');
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      setAmountStr(isUsd ? '5' : '300');
      setPhone(user?.phone ?? '');
      setStep('offer');
      setStkMessage('');
      setError('');
    } else {
      abortRef.current?.abort();
      abortRef.current = null;
    }
  }, [open, user?.phone, isUsd]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!open || !user) return null;

  const parsedAmount = Math.floor(Number.parseFloat(amountStr) || 0);
  const clampedForDisplay = Math.max(0, parsedAmount);

  const bonusPct =
    clampedForDisplay >= tierThresholds[2].min
      ? 200
      : clampedForDisplay >= tierThresholds[1].min
        ? 100
        : clampedForDisplay >= tierThresholds[0].min
          ? 50
          : 0;

  const bonusAmount = Math.round((clampedForDisplay * bonusPct) / 100);
  const totalTrading = clampedForDisplay + bonusAmount;

  const getUpsellCopy = () => {
    if (clampedForDisplay < tierThresholds[0].min) {
      return `Deposit at least ${sym} ${tierThresholds[0].min.toLocaleString()} to unlock a 50% welcome bonus (+${sym} ${Math.round(tierThresholds[0].min * 0.5).toLocaleString()})`;
    }
    if (clampedForDisplay < tierThresholds[1].min) {
      const diff = tierThresholds[1].min - clampedForDisplay;
      return `Add ${sym} ${diff.toLocaleString()} more to get a 100% bonus (+${sym} ${tierThresholds[1].min.toLocaleString()})`;
    }
    if (clampedForDisplay < tierThresholds[2].min) {
      const diff = tierThresholds[2].min - clampedForDisplay;
      return `Add ${sym} ${diff.toLocaleString()} more to get a 200% bonus (+${sym} ${(tierThresholds[2].min * 2).toLocaleString()})`;
    }
    return `Maximum 200% bonus unlocked! (+${sym} ${bonusAmount.toLocaleString()})`;
  };

  const handleProceed = () => {
    setError('');
    if (parsedAmount < minDeposit || parsedAmount > maxDeposit) {
      setError(`Enter an amount between ${sym} ${minDeposit.toLocaleString()} and ${sym} ${maxDeposit.toLocaleString()}.`);
      return;
    }
    setStep('stk');
  };

  const handleConfirmStk = async () => {
    setError('');
    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.length < 7) {
      setError(isUsd ? 'Enter a valid account or phone reference.' : 'Enter a valid M-Pesa phone number.');
      return;
    }

    const amountKes = isUsd ? Math.round(parsedAmount * conversionRate) : parsedAmount;
    const bonusKes = isUsd ? Math.round(bonusAmount * conversionRate) : bonusAmount;

    if (isUsd) {
      onDepositConfirmed(amountKes, bonusKes, 'USD Instant Deposit');
      setStep('done');
      return;
    }

    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    setStep('waiting');
    setStkMessage(`Sending Safaricom M-Pesa STK prompt to ${phone}…`);
    try {
      const initRes = await initiateMpesaStk({
        phone,
        amountKes: parsedAmount,
        tillType: 'buygoods',
        accountReference: user.username || 'EliteFX',
      });
      setStkMessage(initRes.customerMessage);

      const confirmed = await waitForMpesaStkConfirmation({
        checkoutRequestId: initRes.checkoutRequestId,
        signal: controller.signal,
      });

      const methodLabel = confirmed.mpesaReceiptNumber
        ? `M-Pesa STK · ${confirmed.mpesaReceiptNumber}`
        : 'M-Pesa STK';
      onDepositConfirmed(amountKes, bonusKes, methodLabel);
      setStep('done');
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to initiate M-Pesa STK Push.');
      setStep('stk');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[440px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] text-gray-900 dark:text-white shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome bonus modal"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#1f2937] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {step === 'done' ? (
          <div className="py-5 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#22c55e]/20 text-[#22c55e] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black">First Deposit Credited!</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                {sym} {parsedAmount.toLocaleString()} + {sym} {bonusAmount.toLocaleString()} welcome bonus
                added to your account.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-sm transition-colors"
            >
              Start Trading Now
            </button>
          </div>
        ) : step === 'waiting' ? (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-[#22c55e] animate-spin mx-auto" />
            <h3 className="text-base font-bold">M-Pesa STK Push Sent</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {stkMessage || `Enter your M-Pesa PIN on ${phone} to complete your deposit.`}
            </p>
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setStep('stk');
              }}
              className="h-9 px-5 rounded-lg border border-gray-300 dark:border-[#374151] text-xs font-semibold text-gray-600 dark:text-gray-300"
            >
              Cancel
            </button>
          </div>
        ) : step === 'stk' ? (
          <div className="space-y-4 pt-1">
            <div className="pr-8">
              <h2 className="text-lg font-extrabold">
                {isUsd ? 'Confirm Welcome Deposit' : 'Confirm M-Pesa Deposit'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Depositing {sym} {parsedAmount.toLocaleString()} (+{sym} {bonusAmount.toLocaleString()} bonus)
              </p>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-1.5">
                {isUsd ? 'Phone or Payment Reference' : 'M-Pesa Phone Number'}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={isUsd ? '+1 555 0100' : '0712 345 678'}
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] font-mono text-sm font-semibold focus:outline-none focus:border-[#22c55e]"
                />
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Deposit Amount</span>
                <span className="font-mono font-bold">
                  {sym} {parsedAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Welcome Bonus ({bonusPct}%)</span>
                <span className="font-mono font-bold text-[#eab308]">
                  + {sym} {bonusAmount.toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-gray-200 dark:border-[#1f2937] flex justify-between text-sm">
                <span className="font-bold">Total Trading Balance</span>
                <span className="font-mono font-black text-[#22c55e]">
                  {sym} {totalTrading.toLocaleString()}
                </span>
              </div>
            </div>

            {error && <p className="text-xs text-[#ef4444] font-medium leading-snug">{error}</p>}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleConfirmStk}
                className="w-full h-12 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isUsd ? 'Confirm Deposit & Claim Bonus' : 'Send M-Pesa Prompt & Claim Bonus'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStep('offer')}
                className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                Back to bonus tiers
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Welcome Headline */}
            <div className="text-center pr-6 pl-2">
              <h2 className="text-xl sm:text-[22px] font-black tracking-tight flex items-center justify-center gap-2 flex-wrap">
                <span aria-hidden="true">🎉</span>
                <span>Welcome, {maskUsername(user.username)}!</span>
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 leading-snug">
                Make your first deposit and get up to 200% bonus!
              </p>
            </div>

            {/* Golden Bonus Tier Box */}
            <div className="rounded-xl border border-amber-400/70 dark:border-[#6e541b] bg-amber-50 dark:bg-[#1b170e] p-3.5 sm:p-4 space-y-3">
              <div>
                <div className="text-sm font-extrabold text-amber-700 dark:text-[#facc15] flex items-start gap-1.5 leading-snug">
                  <span aria-hidden="true">🎁</span>
                  <span>Get up to 200% bonus on your first deposit</span>
                </div>
                <p className="text-xs text-amber-800/90 dark:text-[#d4a948] mt-1">
                  The bigger your first deposit, the bigger your bonus.
                </p>
              </div>

              {/* Tier Cards */}
              <div className="grid grid-cols-3 gap-2">
                {tierThresholds.map((tier) => {
                  const isActive = bonusPct === tier.pct;
                  return (
                    <button
                      key={tier.pct}
                      type="button"
                      onClick={() => {
                        setAmountStr(String(tier.min));
                        setError('');
                      }}
                      className={`rounded-xl py-2.5 px-2 text-center border transition-colors ${
                        isActive
                          ? 'border-2 border-[#eab308] bg-amber-100 dark:bg-[#2a2210]'
                          : 'border-amber-300/70 dark:border-[#3b3016] bg-white dark:bg-[#14110b] hover:border-[#eab308]'
                      }`}
                    >
                      <div
                        className={`text-base font-black leading-none ${
                          isActive
                            ? 'text-amber-700 dark:text-[#facc15]'
                            : 'text-amber-600 dark:text-[#eab308]'
                        }`}
                      >
                        {tier.pct}%
                      </div>
                      <div className="text-[11px] font-semibold text-amber-800 dark:text-[#b79444] mt-1 whitespace-nowrap">
                        {tier.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Calculated Bonus Summary */}
              <div className="rounded-xl bg-white dark:bg-[#121318] border border-amber-200 dark:border-[#2e2614] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200">
                  Bonus ({bonusPct}%)
                </span>
                <div className="text-right">
                  <div className="text-sm sm:text-base font-mono font-black text-amber-600 dark:text-[#facc15] leading-tight">
                    + {sym} {bonusAmount.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                    You trade with {sym} {totalTrading.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Dashed Upsell Callout */}
              <div className="rounded-xl border border-dashed border-amber-400 dark:border-[#6e541b] px-3 py-2 text-center text-xs text-amber-800 dark:text-[#e5bd5c] leading-snug">
                {getUpsellCopy()}
              </div>
            </div>

            {/* Amount Selector */}
            <div className="space-y-2.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Amount ({currency})
              </label>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-500 dark:text-gray-400 pointer-events-none">
                  {sym}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amountStr}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^\d*$/.test(v)) {
                      setAmountStr(v);
                      setError('');
                    }
                  }}
                  className="w-full h-12 pl-12 pr-4 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] font-mono text-lg font-bold text-gray-900 dark:text-white focus:outline-none focus:border-[#22c55e]"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {quickAmounts.map((amt) => {
                  const active = parsedAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setAmountStr(String(amt));
                        setError('');
                      }}
                      className={`h-9 rounded-lg text-xs font-mono font-bold border transition-colors ${
                        active
                          ? 'bg-[#22c55e] border-[#16a34a] text-black'
                          : 'bg-gray-100 dark:bg-[#1f2937] border-gray-200 dark:border-[#374151] text-gray-700 dark:text-gray-200 hover:border-gray-400 dark:hover:border-[#4b5563]'
                      }`}
                    >
                      {isUsd ? `$${amt}` : amt.toLocaleString()}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Min {sym} {minDeposit.toLocaleString()} · Max {sym} {maxDeposit.toLocaleString()}
              </p>
            </div>

            {error && <p className="text-xs text-[#ef4444] font-medium">{error}</p>}

            {/* Primary CTA */}
            <button
              type="button"
              onClick={handleProceed}
              className="w-full py-3 px-4 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-sm sm:text-base leading-snug transition-colors shadow-md"
            >
              Deposit {sym} {clampedForDisplay.toLocaleString()} + get {sym} {bonusAmount.toLocaleString()} bonus
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-1.5 text-center text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Maybe later
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
