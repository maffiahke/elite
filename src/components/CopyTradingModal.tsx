import React, { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, BadgeCheck, Check, Copy, Layers, Target, TrendingDown, TrendingUp, Users, X } from 'lucide-react';
import { INITIAL_LEADERBOARD } from '../data/defaults';
import { ActiveTrade, CopyTrader, CurrencyCode, TradeDirection } from '../types/market';
import { FlagIcon } from './MarketDropdown';

interface CopyTradingModalProps {
  open: boolean;
  onClose: () => void;
  copyTraders: CopyTrader[];
  currency: CurrencyCode;
  conversionRate: number;
  minStake: number;
  maxStake: number;
  /** Currently running trade, if any — copying is blocked while one is open. */
  activeTrade: ActiveTrade | null;
  onCopyTrader: (traderId: string, stakeKes: number) => void;
  onUpdateCopyTrader: (traderId: string, patch: Partial<CopyTrader>) => void;
  onStopCopyTrader: (traderId: string) => void;
  /** Places a single copied order. Triggered only by the user, never automatically. */
  onCopyTradeNow: (traderId: string, direction: TradeDirection, stakeKes: number) => void;
}

interface TraderOffer {
  id: string;
  name: string;
  avatarSeed: string;
  countryCode: string;
  successRate: number;
  verified: boolean;
  /** How many users copy this trader. */
  copiers: number;
}

/** Every leaderboard trader, best success rate first, de-duplicated by name. */
const TRADER_POOL: TraderOffer[] = Array.from(
  new Map(
    Object.values(INITIAL_LEADERBOARD)
      .flat()
      .sort((a, b) => b.success_rate - a.success_rate)
      .map((t) => [
        t.name,
        {
          id: t.id,
          name: t.name,
          avatarSeed: t.avatar_seed,
          countryCode: t.country_code,
          successRate: t.success_rate,
          verified: Boolean(t.verified),
          copiers: t.copiers,
        },
      ] as const)
  ).values()
);

/** Minimum stake for a copied trade, in USD. */
const COPY_MIN_USD = 30;

/** "Copied by 1,240 users" — the social proof line shown on every tradable trader. */
const CopiedBy: React.FC<{ count: number }> = ({ count }) => (
  <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
    <Users className="w-3 h-3" />
    {count.toLocaleString()} copiers
  </span>
);

/** Success rates are percentages and may be fractional (e.g. 98.9). */
const formatRate = (rate: number) => (Number.isInteger(rate) ? String(rate) : rate.toFixed(1));

const successColor = (rate: number) =>
  rate >= 90 ? '#10b981' : rate >= 80 ? '#84cc16' : rate >= 70 ? '#f59e0b' : '#9ca3af';

/** Circular country flag for a trader's country code. */
const TraderFlag: React.FC<{ code: string }> = ({ code }) => (
  <span className="inline-flex shrink-0" title={code.toUpperCase()}>
    <FlagIcon code={code.toUpperCase()} size="sm" />
  </span>
);

const VerifiedBadge: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <span
    className={`inline-flex items-center gap-0.5 shrink-0 text-[#38bdf8] ${compact ? '' : 'px-1 rounded bg-[#38bdf8]/10'}`}
    title="Verified trader — identity and track record checked by the platform"
  >
    <BadgeCheck className="w-3.5 h-3.5" />
    {!compact && <span className="text-[9px] font-bold uppercase tracking-wider">Verified</span>}
  </span>
);

export const CopyTradingModal: React.FC<CopyTradingModalProps> = ({
  open,
  onClose,
  copyTraders,
  currency,
  conversionRate,
  minStake,
  maxStake,
  activeTrade,
  onCopyTrader,
  onUpdateCopyTrader,
  onStopCopyTrader,
  onCopyTradeNow,
}) => {
  const sym = currency === 'USD' ? '$' : 'KSh';
  const [stakeInput, setStakeInput] = useState<string>(String(Math.round(minStake)));
  const [direction, setDirection] = useState<TradeDirection>('buy');

  useEffect(() => {
    setStakeInput(String(Math.max(Math.round(minStake), Math.ceil(COPY_MIN_USD * conversionRate))));
  }, [minStake, conversionRate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  // Copy trading has its own floor: the equivalent of $30, never below the platform minimum.
  const minCopyStake = Math.max(minStake, Math.ceil(COPY_MIN_USD * conversionRate));
  const stakeKes = Math.min(
    Math.max(Math.round(Number.parseFloat(stakeInput) || minCopyStake), minCopyStake),
    maxStake
  );
  const formatKes = (kes: number) =>
    `${sym} ${(currency === 'USD' ? kes / conversionRate : kes).toLocaleString(undefined, {
      maximumFractionDigits: 2,
    })}`;
  const copiedNames = new Set(copyTraders.map((t) => t.name));
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Copy Trading"
    >
      <div
        className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl shadow-2xl p-4 sm:p-5 bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] text-gray-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <Copy className="w-4 h-4 text-[var(--theme-accent)]" />
            <span className="text-sm font-bold tracking-wide">Copy Trading</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-4">
          Follow verified top traders and copy a trade when you choose. Nothing is ever placed
          automatically.
        </p>

        <div className="mb-4">
          <label className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block mb-1">
            Stake per copied trade ({sym})
          </label>
          <input
            type="number"
            value={stakeInput}
            onChange={(e) => setStakeInput(e.target.value)}
            min={minCopyStake}
            max={maxStake}
            className="w-full px-3 py-2 rounded-lg text-sm font-semibold text-center font-mono bg-gray-100 dark:bg-[#1f2937] border border-gray-300 dark:border-[#374151] text-gray-900 dark:text-white outline-none focus:border-[var(--theme-accent)]"
          />
          <div className="text-[10px] text-gray-500 text-center font-mono mt-1">
            {sym} {minCopyStake.toLocaleString()} (min ${COPY_MIN_USD}) – {sym}{' '}
            {maxStake.toLocaleString()}
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {(['buy', 'sell'] as TradeDirection[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDirection(d)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                  direction === d
                    ? d === 'buy'
                      ? 'border-[#22c55e] text-[#22c55e] bg-[#22c55e]/10'
                      : 'border-[#ef4444] text-[#ef4444] bg-[#ef4444]/10'
                    : 'border-gray-300 dark:border-[#374151] text-gray-500'
                }`}
              >
                {d === 'buy' ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {d.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {copyTraders.length > 0 && (
          <div className="mb-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Following · {copyTraders.length}
            </div>
            {copyTraders.map((t) => {
              const settled = t.wins + t.losses;
              // Live record wins over the historical rate once there is something to show
              const liveRate = settled > 0 ? (t.wins / settled) * 100 : t.successRate;
              return (
                <div
                  key={t.traderId}
                  className="rounded-lg border border-gray-200 dark:border-[#1f2937] p-2.5 bg-gray-50 dark:bg-[#0a0f1c]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                      style={{ backgroundColor: successColor(t.successRate) }}
                    >
                      {t.avatarSeed}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate">{t.name}</span>
                        <TraderFlag code={t.countryCode} />
                        {t.verified && <VerifiedBadge compact />}
                      </div>
                      <div className="text-[10px] font-mono text-gray-500 flex items-center gap-1.5">
                        <span>{t.copiedCount} copied · {formatKes(t.stakeKes)}</span>
                        {t.copiers > 0 && <CopiedBy count={t.copiers} />}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className="text-xs font-bold font-mono flex items-center gap-0.5 justify-end"
                        style={{ color: successColor(liveRate) }}
                      >
                        <Target className="w-3 h-3" />
                        {formatRate(Math.round(liveRate * 10) / 10)}%
                      </div>
                      <div className="text-[9px] text-gray-500 uppercase tracking-wider">success</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={() => onUpdateCopyTrader(t.traderId, { stakeKes })}
                      className="px-2.5 py-1.5 rounded-md text-[11px] font-bold border border-gray-300 dark:border-[#374151] text-gray-600 dark:text-gray-300 hover:border-[var(--theme-accent)] transition-colors"
                      title="Apply the stake above to this trader"
                    >
                      Set stake
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyTradeNow(t.traderId, direction, stakeKes)}
                      disabled={Boolean(activeTrade)}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-bold bg-[var(--theme-accent)] text-black hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity`}
                      title={activeTrade ? 'Wait for the active trade to settle' : undefined}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Copy {direction.toUpperCase()} · {formatKes(stakeKes)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStopCopyTrader(t.traderId)}
                      className="px-2.5 py-1.5 rounded-md text-[11px] font-bold border border-gray-300 dark:border-[#374151] text-gray-500 hover:text-red-500 hover:border-red-500 transition-colors"
                    >
                      Stop
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          Traders to copy
        </div>
        <div className="space-y-1.5">
          {TRADER_POOL.map((t) => {
            const isCopying = copiedNames.has(t.name);
            return (
              <div
                key={t.id}
                className="flex items-center gap-2.5 p-2 rounded-lg border border-gray-200 dark:border-[#1f2937]"
              >
                <div className="relative shrink-0">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${successColor(t.successRate)} 70%, #0f172a)`,
                    }}
                  >
                    {t.avatarSeed}
                  </span>
                  <span className="absolute -bottom-1 -right-1 flex">
                    <TraderFlag code={t.countryCode} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold truncate">{t.name}</span>
                    {t.verified && <VerifiedBadge compact />}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="flex items-center gap-1" style={{ color: successColor(t.successRate) }}>
                      <Target className="w-3 h-3" />
                      {formatRate(t.successRate)}% success rate
                    </span>
                    <span className="flex items-center gap-1 text-gray-500">
                      <CopiedBy count={t.copiers} />
                    </span>
                  </div>
                </div>
                <div className="w-14 h-1.5 rounded-full bg-gray-200 dark:bg-[#1f2937] overflow-hidden shrink-0">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${t.successRate}%`, backgroundColor: successColor(t.successRate) }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onCopyTrader(t.id, stakeKes)}
                  disabled={isCopying}
                  className={`shrink-0 w-[68px] py-1.5 rounded-md text-[11px] font-bold transition-colors ${
                    isCopying
                      ? 'bg-emerald-500/15 text-emerald-500 cursor-default'
                      : 'bg-[var(--theme-accent)] text-black hover:opacity-90'
                  }`}
                >
                  {isCopying ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Follow
                    </span>
                  ) : (
                    'Follow'
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-3 space-y-1 text-[10px] text-gray-500 leading-tight">
          <p className="flex items-center gap-1">
            <VerifiedBadge compact />
            Verified traders have had identity and track record checked by the platform.
          </p>
          <p className="flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-500" />
            You place every copied order yourself.
            <TrendingDown className="w-3 h-3 text-red-500" />
            Past success does not guarantee future results.
          </p>
        </div>
      </div>
    </div>
  );
};
