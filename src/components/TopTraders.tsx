import React, { useState } from 'react';
import { Heart, Medal, Target, Trophy, UserCheck, UserPlus } from 'lucide-react';
import { INITIAL_LEADERBOARD } from '../data/defaults';
import { CurrencyCode, LeaderboardTrader } from '../types/market';

interface TopTradersProps {
  conversionRate: number;
  currency: CurrencyCode;
}

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
] as const;

const AVATAR_COLORS = ['#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#10b981'];

/** Success rates are percentages and may be fractional (e.g. 98.9). */
const formatRate = (rate: number) => (Number.isInteger(rate) ? String(rate) : rate.toFixed(1));

const successColor = (rate: number) => (rate >= 85 ? '#10b981' : rate >= 75 ? '#f59e0b' : '#9ca3af');

export const TopTraders: React.FC<TopTradersProps> = ({ conversionRate, currency }) => {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['key']>('today');
  const [boards, setBoards] = useState<Record<string, LeaderboardTrader[]>>(INITIAL_LEADERBOARD);

  const sym = currency === 'USD' ? '$' : 'KSh';
  const traders = boards[period] || [];

  const toggleFollow = (id: string) => {
    setBoards((prev) => ({
      ...prev,
      [period]: (prev[period] || []).map((t) =>
        t.id === id ? { ...t, following: !t.following } : t
      ),
    }));
  };

  const toggleLike = (id: string) => {
    setBoards((prev) => ({
      ...prev,
      [period]: (prev[period] || []).map((t) =>
        t.id === id
          ? { ...t, liked: !t.liked, likes: t.liked ? t.likes - 1 : t.likes + 1 }
          : t
      ),
    }));
  };

  return (
    <div className="w-full h-full flex flex-col bg-white dark:bg-[#0a0f1c]">
      <div className="px-4 py-2.5 bg-gray-50 dark:bg-[#111827] border-b border-gray-200 dark:border-[#1f2937] shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Top Traders</span>
          </div>
          <span className="text-[11px] font-mono text-gray-500">{traders.length} ranked</span>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-gray-200 dark:bg-[#0a0f1c] p-1 rounded-lg">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={`py-1 px-1.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${
                period === p.key
                  ? 'bg-[var(--theme-accent)] text-black font-bold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {traders.map((t, idx) => {
          const rank = idx + 1;
          const profitDisplay = currency === 'USD' ? t.profit_kes / conversionRate : t.profit_kes;
          const bgColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];

          return (
            <div
              key={t.id}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937]"
            >
              <div className="w-6 text-center shrink-0">
                {rank === 1 ? (
                  <Trophy className="w-4 h-4 text-amber-400 mx-auto" />
                ) : rank === 2 ? (
                  <Medal className="w-4 h-4 text-gray-300 mx-auto" />
                ) : rank === 3 ? (
                  <Medal className="w-4 h-4 text-amber-600 mx-auto" />
                ) : (
                  <span className="text-xs font-mono font-bold text-gray-500">#{rank}</span>
                )}
              </div>

              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: bgColor }}
              >
                {t.avatar_seed}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                    {t.name}
                  </span>
                  <span className="text-[10px] font-mono text-gray-500 uppercase">
                    {t.country_code}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-mono">
                  <span>
                    {t.trades} {t.trades === 1 ? 'trade' : 'trades'}
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5 font-bold"
                    style={{ color: successColor(t.success_rate) }}
                    title="Historical success rate"
                  >
                    <Target className="w-3 h-3" />
                    {formatRate(t.success_rate)}%
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-mono font-bold text-[#10b981]">
                  +{sym} {profitDisplay.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div className="flex items-center justify-end gap-1.5 mt-1">
                  <button
                    type="button"
                    onClick={() => toggleLike(t.id)}
                    className={`flex items-center gap-0.5 text-[10px] font-mono transition-colors ${
                      t.liked ? 'text-rose-500' : 'text-gray-400 hover:text-rose-400'
                    }`}
                    title="Like trader"
                  >
                    <Heart className={`w-3 h-3 ${t.liked ? 'fill-current' : ''}`} />
                    {t.likes}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFollow(t.id)}
                    className={`p-1 rounded transition-colors ${
                      t.following
                        ? 'text-[var(--theme-accent)]'
                        : 'text-gray-400 hover:text-gray-700 dark:hover:text-white'
                    }`}
                    title={t.following ? 'Following' : 'Follow trader'}
                  >
                    {t.following ? (
                      <UserCheck className="w-3.5 h-3.5" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
