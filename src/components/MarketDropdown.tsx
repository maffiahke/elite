import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { MarketCategory, TradingPair } from '../types/market';

interface MarketDropdownProps {
  pairs: TradingPair[];
  selectedPair: TradingPair;
  onSelectPair: (pairId: string) => void;
  compact?: boolean;
}

const TRADINGVIEW_ICON_URL: Record<string, string> = {
  // Country / Currency flags
  US: 'https://s3-symbol-logo.tradingview.com/country/US.svg',
  EU: 'https://s3-symbol-logo.tradingview.com/country/EU.svg',
  GB: 'https://s3-symbol-logo.tradingview.com/country/GB.svg',
  JP: 'https://s3-symbol-logo.tradingview.com/country/JP.svg',
  KE: 'https://s3-symbol-logo.tradingview.com/country/KE.svg',
  AU: 'https://s3-symbol-logo.tradingview.com/country/AU.svg',
  CA: 'https://s3-symbol-logo.tradingview.com/country/CA.svg',
  CH: 'https://s3-symbol-logo.tradingview.com/country/CH.svg',
  NZ: 'https://s3-symbol-logo.tradingview.com/country/NZ.svg',
  ZA: 'https://s3-symbol-logo.tradingview.com/country/ZA.svg',
  DE: 'https://s3-symbol-logo.tradingview.com/country/DE.svg',
  SG: 'https://s3-symbol-logo.tradingview.com/country/SG.svg',
  TR: 'https://s3-symbol-logo.tradingview.com/country/TR.svg',
  CN: 'https://s3-symbol-logo.tradingview.com/country/CN.svg',
  HK: 'https://s3-symbol-logo.tradingview.com/country/HK.svg',
  FR: 'https://s3-symbol-logo.tradingview.com/country/FR.svg',
  IN: 'https://s3-symbol-logo.tradingview.com/country/IN.svg',
  NG: 'https://s3-symbol-logo.tradingview.com/country/NG.svg',
  TZ: 'https://s3-symbol-logo.tradingview.com/country/TZ.svg',
  UG: 'https://s3-symbol-logo.tradingview.com/country/UG.svg',

  // Crypto assets
  BTC: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCBTC.svg',
  ETH: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCETH.svg',
  SOL: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCSOL.svg',
  XRP: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCXRP.svg',
  BNB: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCBNB.svg',
  DOGE: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCDOGE.svg',
  ADA: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCADA.svg',
  AVAX: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCAVAX.svg',
  LTC: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCLTC.svg',
  LINK: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCLINK.svg',
  TON: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCTON.svg',

  // Metals & Energy
  XAU: 'https://s3-symbol-logo.tradingview.com/metal/gold.svg',
  XAG: 'https://s3-symbol-logo.tradingview.com/metal/silver.svg',
  XPT: 'https://s3-symbol-logo.tradingview.com/metal/platinum.svg',
  OIL: 'https://s3-symbol-logo.tradingview.com/crude-oil.svg',
  NGAS: 'https://s3-symbol-logo.tradingview.com/natural-gas.svg',

  // Global Indices
  SPX: 'https://s3-symbol-logo.tradingview.com/indices/s-and-p-500.svg',
  NAS: 'https://s3-symbol-logo.tradingview.com/indices/nasdaq-100.svg',
  DOW: 'https://s3-symbol-logo.tradingview.com/indices/dow-30.svg',
  DAX: 'https://s3-symbol-logo.tradingview.com/indices/dax.svg',
  UK100: 'https://s3-symbol-logo.tradingview.com/indices/uk-100.svg',
  CAC: 'https://s3-symbol-logo.tradingview.com/indices/cac-40.svg',
  JP225: 'https://s3-symbol-logo.tradingview.com/indices/nikkei-225.svg',
  HSI: 'https://s3-symbol-logo.tradingview.com/indices/hang-seng.svg',
};

export const FlagIcon: React.FC<{
  code: string;
  size?: 'sm' | 'md';
  overlapped?: boolean;
}> = ({ code, size = 'md', overlapped = false }) => {
  const [broken, setBroken] = useState(false);
  const dim = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  const url = TRADINGVIEW_ICON_URL[code];
  const ringClass = overlapped
    ? 'ring-2 ring-white dark:ring-[#111827]'
    : 'border border-black/15 dark:border-white/15';

  if (!url || broken) {
    return (
      <span
        className={`${dim} rounded-full shrink-0 bg-slate-700 text-white font-bold text-[10px] flex items-center justify-center ${ringClass}`}
      >
        {code.slice(0, 2)}
      </span>
    );
  }

  return (
    <img
      src={url}
      alt={code}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className={`${dim} rounded-full shrink-0 object-cover bg-slate-100 dark:bg-slate-800 ${ringClass}`}
    />
  );
};

export const PairFlags: React.FC<{ flags?: string[]; size?: 'sm' | 'md' }> = ({
  flags = ['US'],
  size = 'md',
}) => {
  const primary = flags[0] || 'US';
  const secondary = flags[1];
  return (
    <span className="inline-flex items-center shrink-0">
      <FlagIcon key={primary} code={primary} size={size} />
      {secondary && (
        <span className="-ml-2 inline-flex">
          <FlagIcon key={secondary} code={secondary} size={size} overlapped />
        </span>
      )}
    </span>
  );
};

const CATEGORY_TABS: { key: 'all' | MarketCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'forex', label: 'Forex' },
  { key: 'crypto', label: 'Crypto' },
  { key: 'commodities', label: 'Metals/Oil' },
  { key: 'indices', label: 'Indices' },
];

export const MarketDropdown: React.FC<MarketDropdownProps> = ({
  pairs,
  selectedPair,
  onSelectPair,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | MarketCategory>('all');
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pairs.filter((p) => {
      const catMatch = category === 'all' || p.category === category;
      const textMatch =
        !q ||
        p.display_name.toLowerCase().includes(q) ||
        p.symbol.toLowerCase().includes(q) ||
        (p.category && p.category.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [pairs, category, query]);

  const payoutPct = Math.round((selectedPair.payout_multiplier - 1) * 100);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`flex items-center gap-2 rounded-lg border border-gray-300 dark:border-[#374151] bg-white dark:bg-[#111827] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap ${
          compact ? 'h-8 px-2 text-xs' : 'h-9 px-2.5 text-xs sm:text-sm'
        }`}
      >
        <PairFlags flags={selectedPair.flags} size={compact ? 'sm' : 'md'} />
        <span className="font-bold text-gray-900 dark:text-white truncate max-w-[130px] sm:max-w-[170px]">
          {selectedPair.display_name}
        </span>
        <span className="text-[11px] font-mono font-bold text-[#10b981]">
          +{payoutPct}%
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 mt-1.5 w-[310px] sm:w-[360px] rounded-xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#374151] shadow-2xl z-50 overflow-hidden"
        >
          {/* Search Input */}
          <div className="p-2.5 border-b border-gray-200 dark:border-[#1f2937]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search market (EUR/USD, Gold, BTC...)"
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#374151] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[var(--theme-accent)]"
              />
            </div>

            <div className="flex items-center gap-1 mt-2 overflow-x-auto scrollbar-none">
              {CATEGORY_TABS.map((t) => {
                const active = category === t.key;
                const count =
                  t.key === 'all'
                    ? pairs.length
                    : pairs.filter((p) => p.category === t.key).length;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setCategory(t.key)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[var(--theme-accent)] text-black font-bold'
                        : 'bg-gray-100 dark:bg-[#1f2937] text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {t.label}{' '}
                    <span className={active ? 'opacity-75' : 'opacity-60'}>
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Market List */}
          <div className="max-h-[340px] overflow-y-auto divide-y divide-gray-100 dark:divide-[#1f2937]">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-500">
                No markets match &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((p) => {
                const isSelected = p.id === selectedPair.id;
                const pct = Math.round((p.payout_multiplier - 1) * 100);
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectPair(p.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-[#162235]'
                        : 'hover:bg-gray-50 dark:hover:bg-[#1a2234]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PairFlags flags={p.flags} size="md" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                          {p.display_name}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          {p.category || 'market'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-mono font-bold text-[#10b981]">
                        +{pct}%
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-[#10b981]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
