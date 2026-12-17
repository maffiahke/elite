import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Send, Wallet } from 'lucide-react';
import { CurrencyCode } from '../types/market';
import { CRYPTO_OPTIONS, CryptoAssetOption } from './CryptoDepositPanel';

interface CryptoWithdrawPanelProps {
  amountKes: number;
  conversionRate: number;
  minWithdrawalKes: number;
  maxWithdrawalKes: number;
  availableBalanceKes: number;
  /** Account currency; USD accounts never see a Kenyan reference. */
  currency?: CurrencyCode;
  onRequestWithdrawal: (payload: {
    coin: CryptoAssetOption;
    cryptoAmountStr: string;
    walletAddress: string;
  }) => boolean;
}

export const CryptoWithdrawPanel: React.FC<CryptoWithdrawPanelProps> = ({
  amountKes,
  conversionRate,
  minWithdrawalKes,
  maxWithdrawalKes,
  availableBalanceKes,
  currency = 'KES',
  onRequestWithdrawal,
}) => {
  const [selectedCoin, setSelectedCoin] = useState<CryptoAssetOption | null>(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [error, setError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<{
    coin: CryptoAssetOption;
    cryptoAmountStr: string;
    walletAddress: string;
  } | null>(null);

  const rate = conversionRate || 129;
  const isUsd = currency === 'USD';
  const amountUsd = Math.max(0, isUsd ? amountKes : amountKes / rate);
  const fmtLimit = (kes: number) =>
    `${isUsd ? '$' : 'KSh'} ${(isUsd ? kes / rate : kes).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  if (submittedInfo) {
    return (
      <div className="rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-[#0d1f1a] p-4 space-y-3 text-center">
        <CheckCircle2 className="w-10 h-10 text-[#10b981] mx-auto" />
        <div className="space-y-1">
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            Crypto Withdrawal Requested
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            Your withdrawal of{' '}
            <strong className="font-mono text-[#10b981]">
              {submittedInfo.cryptoAmountStr} {submittedInfo.coin.symbol}
            </strong>{' '}
            (≈ ${amountUsd.toFixed(2)} USD) on{' '}
            <span className="font-semibold">{submittedInfo.coin.network}</span> is queued for
            payout to:
          </p>
          <div className="font-mono text-[11px] bg-white dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] rounded-lg px-3 py-2 break-all text-gray-800 dark:text-gray-200">
            {submittedInfo.walletAddress}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmittedInfo(null);
            setWalletAddress('');
            setError('');
          }}
          className="px-4 py-2 rounded-lg border border-gray-300 dark:border-[#374151] hover:border-[#22c55e] text-xs font-bold text-gray-800 dark:text-gray-200 transition-colors"
        >
          Make Another Withdrawal
        </button>
      </div>
    );
  }

  if (!selectedCoin) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-gray-600 dark:text-gray-300">
            Select Payout Cryptocurrency
          </span>
          <span className="font-mono text-gray-500">≈ ${amountUsd.toFixed(2)} USD</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CRYPTO_OPTIONS.map((coin) => {
            const estCrypto = (amountUsd / coin.usdPrice).toFixed(coin.decimals);
            return (
              <button
                key={coin.symbol}
                type="button"
                onClick={() => {
                  setSelectedCoin(coin);
                  setError('');
                }}
                className="p-2.5 rounded-xl border border-gray-200 dark:border-[#374151] bg-gray-50 dark:bg-[#0a0f1c] hover:border-[#22c55e] flex items-center gap-2.5 text-left transition-colors"
              >
                <img
                  src={coin.iconUrl}
                  alt={coin.symbol}
                  className="w-7 h-7 rounded-full shrink-0 object-cover bg-slate-100 dark:bg-slate-800 border border-black/15 dark:border-white/15"
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-gray-900 dark:text-white leading-tight">
                    {coin.symbol}
                  </div>
                  <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                    {coin.network}
                  </div>
                  <div className="text-[10px] font-mono font-semibold text-[#10b981] truncate mt-0.5">
                    {estCrypto}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const cryptoAmountStr = (amountUsd / selectedCoin.usdPrice).toFixed(selectedCoin.decimals);

  const handleSubmit = () => {
    // Limits and the wallet headroom are stored in KES; compare in KES so the
    // check works in either currency, but word it in the account currency.
    const amountInKes = isUsd ? amountUsd * rate : amountKes;
    if (amountInKes < minWithdrawalKes || amountInKes > maxWithdrawalKes) {
      setError(
        `Withdrawal must be between ${fmtLimit(minWithdrawalKes)} and ${fmtLimit(maxWithdrawalKes)}.`
      );
      return;
    }
    if (amountInKes > availableBalanceKes) {
      setError('Insufficient withdrawable balance.');
      return;
    }

    const trimmedAddress = walletAddress.trim();
    if (!/^[a-zA-Z0-9]{20,96}$/.test(trimmedAddress)) {
      setError(
        `Enter a valid ${selectedCoin.symbol} (${selectedCoin.network}) wallet address without spaces.`
      );
      return;
    }

    setError('');
    const ok = onRequestWithdrawal({
      coin: selectedCoin,
      cryptoAmountStr,
      walletAddress: trimmedAddress,
    });
    if (!ok) {
      setError('Insufficient withdrawable balance.');
      return;
    }

    setSubmittedInfo({
      coin: selectedCoin,
      cryptoAmountStr,
      walletAddress: trimmedAddress,
    });
  };

  return (
    <div className="rounded-xl border border-gray-200 dark:border-[#1f2937] bg-gray-50 dark:bg-[#0a0f1c] p-3.5 space-y-3">
      {/* Header with Coin Switcher */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedCoin(null);
            setError('');
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Change coin
        </button>

        <div className="flex items-center gap-2">
          <img
            src={selectedCoin.iconUrl}
            alt={selectedCoin.symbol}
            className="w-5 h-5 rounded-full object-cover border border-black/15 dark:border-white/15"
          />
          <span className="text-xs font-bold text-gray-900 dark:text-white">
            {selectedCoin.name}
          </span>
          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-[#10b981]">
            {selectedCoin.network}
          </span>
        </div>
      </div>

      {/* Estimated Payout */}
      <div className="rounded-lg bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#374151] p-3">
        <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">
          Estimated Payout Amount
        </div>
        <div className="text-base font-mono font-black text-[#10b981] truncate mt-0.5">
          {cryptoAmountStr} {selectedCoin.symbol}
        </div>
        <div className="text-[10px] font-mono text-gray-500">
          ≈ ${amountUsd.toFixed(2)} USD{isUsd ? '' : ` (KSh ${amountKes.toLocaleString()})`}
        </div>
      </div>

      {/* Recipient Wallet Address */}
      <div>
        <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
          Recipient {selectedCoin.symbol} Wallet Address ({selectedCoin.network})
        </label>
        <div className="relative">
          <Wallet className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder={`Paste your ${selectedCoin.symbol} (${selectedCoin.network}) address`}
            className="w-full h-10 pl-8 pr-3 rounded-lg bg-white dark:bg-[#111827] border border-gray-300 dark:border-[#374151] text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-[#22c55e]"
          />
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          Ensure your address matches the <strong>{selectedCoin.network}</strong> network. Transfers
          to the wrong network cannot be reversed.
        </span>
      </div>

      {error && <p className="text-xs text-[#ef4444] font-medium">{error}</p>}

      <button
        type="button"
        onClick={handleSubmit}
        className="w-full h-11 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-colors"
      >
        <Send className="w-4 h-4" />
        Request {selectedCoin.symbol} Withdrawal
      </button>
    </div>
  );
};
