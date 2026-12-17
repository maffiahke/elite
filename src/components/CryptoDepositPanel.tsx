import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Hash, Send } from 'lucide-react';
import { CurrencyCode } from '../types/market';

export interface CryptoAssetOption {
  symbol: string;
  name: string;
  network: string;
  iconUrl: string;
  usdPrice: number;
  decimals: number;
  address: string;
}

export const CRYPTO_OPTIONS: CryptoAssetOption[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    network: 'Bitcoin (BTC)',
    iconUrl: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCBTC.svg',
    usdPrice: 94218.5,
    decimals: 8,
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
  },
  {
    symbol: 'USDT',
    name: 'Tether USDT',
    network: 'TRC20 (Tron)',
    iconUrl: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCUSDT.svg',
    usdPrice: 1,
    decimals: 2,
    address: 'TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf',
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    network: 'ERC20',
    iconUrl: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCETH.svg',
    usdPrice: 3412.8,
    decimals: 6,
    address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    network: 'Solana (SOL)',
    iconUrl: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCSOL.svg',
    usdPrice: 214.65,
    decimals: 4,
    address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
  },
  {
    symbol: 'LTC',
    name: 'Litecoin',
    network: 'Litecoin (LTC)',
    iconUrl: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCLTC.svg',
    usdPrice: 112.4,
    decimals: 5,
    address: 'ltc1q48z2x7l2z7v80w3x3h3f6v3s5d0y8n6x4e2j9a',
  },
];

interface CryptoDepositPanelProps {
  /** Amount the trader wants to fund, in the account currency (KES or USD). */
  amountKes: number;
  conversionRate: number;
  minDepositKes: number;
  maxDepositKes: number;
  /** Account currency; USD accounts never see a Kenyan reference. */
  currency?: CurrencyCode;
  /** Admin-configured deposit wallet addresses keyed by coin symbol (e.g. { USDT: 'T...' }). */
  walletOverrides?: Partial<Record<string, string>>;
  onSubmitForApproval: (payload: {
    coin: CryptoAssetOption;
    cryptoAmountStr: string;
    txHash: string;
  }) => void;
}

export const CryptoDepositPanel: React.FC<CryptoDepositPanelProps> = ({
  amountKes,
  conversionRate,
  minDepositKes,
  maxDepositKes,
  currency = 'KES',
  walletOverrides,
  onSubmitForApproval,
}) => {
  const [selectedCoin, setSelectedCoin] = useState<CryptoAssetOption | null>(null);
  const [txHash, setTxHash] = useState('');
  const [copiedField, setCopiedField] = useState<'amount' | 'address' | null>(null);
  const [error, setError] = useState('');

  const rate = conversionRate || 129;
  const isUsd = currency === 'USD';
  const amountUsd = Math.max(0, isUsd ? amountKes : amountKes / rate);
  const fmtLimit = (kes: number) =>
    `${isUsd ? '$' : 'KSh'} ${(isUsd ? kes / rate : kes).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  // Admin-configured deposit wallet wins over the built-in demo address
  const walletOptions = useMemo(
    () =>
      CRYPTO_OPTIONS.map((c) =>
        walletOverrides?.[c.symbol]?.trim() ? { ...c, address: (walletOverrides[c.symbol] as string).trim() } : c
      ),
    [walletOverrides]
  );

  const handleCopy = (field: 'amount' | 'address', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  if (!selectedCoin) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-gray-600 dark:text-gray-300">
            Select Cryptocurrency
          </span>
          <span className="font-mono text-gray-500">
            ≈ ${amountUsd.toFixed(2)} USD
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {walletOptions.map((coin) => {
            const estCrypto = (amountUsd / coin.usdPrice).toFixed(coin.decimals);
            return (
              <button
                key={coin.symbol}
                type="button"
                onClick={() => {
                  setSelectedCoin(coin);
                  setError('');
                }}
                className="p-2.5 rounded-xl border border-gray-200 dark:border-[#374151] bg-gray-50 dark:bg-[#0a0f1c] hover:border-[var(--theme-accent)] flex items-center gap-2.5 text-left transition-colors"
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

      {/* Amount Required to Pay */}
      <div className="rounded-lg bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#374151] p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">
            Amount Required to Pay
          </div>
          <div className="text-base font-mono font-black text-[#10b981] truncate mt-0.5">
            {cryptoAmountStr} {selectedCoin.symbol}
          </div>
          <div className="text-[10px] font-mono text-gray-500">
            ≈ ${amountUsd.toFixed(2)} USD{isUsd ? '' : ` (KSh ${amountKes.toLocaleString()})`}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('amount', cryptoAmountStr)}
          className="shrink-0 h-8 px-2.5 rounded-lg border border-gray-200 dark:border-[#374151] bg-gray-50 dark:bg-[#0a0f1c] hover:border-[#10b981] text-[11px] font-bold flex items-center gap-1 text-gray-700 dark:text-gray-200 transition-colors"
        >
          {copiedField === 'amount' ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#10b981]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Wallet Address with Copy Option */}
      <div className="rounded-lg bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#374151] p-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">
            {selectedCoin.symbol} Deposit Address
          </span>
          <button
            type="button"
            onClick={() => handleCopy('address', selectedCoin.address)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#10b981] hover:underline"
          >
            {copiedField === 'address' ? (
              <>
                <Check className="w-3 h-3" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy Address
              </>
            )}
          </button>
        </div>
        <div className="font-mono text-xs font-semibold text-gray-900 dark:text-white break-all select-all bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] rounded-md px-2.5 py-2">
          {selectedCoin.address}
        </div>
      </div>

      {/* Optional Transaction Hash */}
      <div>
        <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
          Transaction Hash / TxID <span className="text-gray-400 font-normal">(Optional)</span>
        </label>
        <div className="relative">
          <Hash className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            placeholder={`Paste ${selectedCoin.symbol} transaction hash if available`}
            className="w-full h-10 pl-8 pr-3 rounded-lg bg-white dark:bg-[#111827] border border-gray-300 dark:border-[#374151] text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-[var(--theme-accent)]"
          />
        </div>
      </div>

      {error && <p className="text-xs text-[#ef4444] font-medium">{error}</p>}

      {/* Submit for Approval */}
      <button
        type="button"
        onClick={() => {
          // Limits are configured in KES; compare in KES so both currencies work,
          // but always word the error in the account currency.
          const amountInKes = isUsd ? amountUsd * rate : amountKes;
          if (amountInKes < minDepositKes || amountInKes > maxDepositKes) {
            setError(
              `Amount must be between ${fmtLimit(minDepositKes)} and ${fmtLimit(maxDepositKes)}.`
            );
            return;
          }
          setError('');
          onSubmitForApproval({
            coin: selectedCoin,
            cryptoAmountStr,
            txHash: txHash.trim(),
          });
        }}
        className="w-full h-11 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-black font-black text-sm flex items-center justify-center gap-2 transition-colors"
      >
        <Send className="w-4 h-4" />
        Submit for Approval
      </button>
    </div>
  );
};
