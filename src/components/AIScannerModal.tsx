import React, { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Bot, RefreshCw, Sparkles, TrendingDown, TrendingUp, X } from 'lucide-react';
import { Candle, CurrencyCode, TradeDirection } from '../types/market';
import { loadScannerSeen, saveScannerSeen } from '../utils/storage';
import {
  ScannerAnalysis,
  ScannerFactor,
  analyzeMarketAutoScan,
  analyzeMarketForScan,
} from '../utils/marketSim';

interface AIScannerModalProps {
  historicalCandles: Candle[];
  liveCandle: Candle | null;
  pairName: string;
  minStake: number;
  maxStake: number;
  currencySymbol: string;
  activeCurrency: CurrencyCode;
  showTriggerOnMobile?: boolean;
  onExecuteTrade: (direction: TradeDirection, stake: number) => void;
}

type ScanMode = TradeDirection | 'auto';

const SCAN_DELAY_MS = 900;

const sideColor = (direction: 'BUY' | 'SELL' | 'NEUTRAL') =>
  direction === 'BUY' ? '#22c55e' : direction === 'SELL' ? '#ef4444' : '#9ca3af';

// Seen-signal markers live in the app's server-backed memory store
// (src/utils/storage.ts) — no localStorage.
function loadSeenSignals(): Record<string, number> {
  const map = loadScannerSeen();
  // Values are timestamps (numbers) stored in a boolean-tolerant blob
  return map as unknown as Record<string, number>;
}

function saveSeenSignals(map: Record<string, number>): void {
  saveScannerSeen(map as unknown as Record<string, boolean>);
}

const FactorList: React.FC<{ factors: ScannerFactor[] }> = ({ factors }) => (
  <ul className="space-y-1.5 mb-2">
    {factors.map((f) => (
      <li key={f.name} className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-gray-700 dark:text-gray-300 shrink-0">{f.name}</span>
        <span className="text-gray-500 dark:text-gray-400 truncate text-right">{f.note}</span>
      </li>
    ))}
  </ul>
);

export const AIScannerModal: React.FC<AIScannerModalProps> = ({
  historicalCandles,
  liveCandle,
  pairName,
  minStake,
  maxStake,
  currencySymbol,
  showTriggerOnMobile = true,
  onExecuteTrade,
}) => {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<ScanMode | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScannerAnalysis | null>(null);
  const [scanCount, setScanCount] = useState(0);
  const [lastScanAt, setLastScanAt] = useState<number | null>(null);
  const [seenSignals, setSeenSignals] = useState<Record<string, number>>(() => loadSeenSignals());
  const [stakeInput, setStakeInput] = useState<string>(String(Math.round(minStake)));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const candlesRef = useRef<Candle[]>(historicalCandles);
  const liveRef = useRef<Candle | null>(liveCandle);

  candlesRef.current = historicalCandles;
  liveRef.current = liveCandle;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    setStakeInput(String(Math.round(minStake)));
  }, [minStake]);

  // Switching market abandons any in-flight scan and its result
  useEffect(() => {
    setResult(null);
    setSide(null);
    setScanning(false);
    setScanCount(0);
    setLastScanAt(null);
    if (timerRef.current) clearTimeout(timerRef.current);
  }, [pairName]);

  const clampStake = (raw: number) => Math.min(Math.max(raw, minStake), maxStake);

  const closeModal = () => {
    setOpen(false);
    setSide(null);
    setScanning(false);
    setResult(null);
    setScanCount(0);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const rememberSignal = (analysis: ScannerAnalysis) => {
    if (analysis.direction === 'NEUTRAL') return;
    setSeenSignals((prev) => {
      const next: Record<string, number> = { ...prev, [pairName]: analysis.direction === 'BUY' ? 1 : 0 };
      const keys = Object.keys(next);
      if (keys.length > 40) keys.slice(0, keys.length - 40).forEach((k) => delete next[k]);
      saveSeenSignals(next);
      return next;
    });
  };

  /** Runs a scan. Rescan re-reads the live candles and re-ranks the same market. */
  const runScan = (target: ScanMode) => {
    setSide(target);
    setScanning(true);
    setResult(null);
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      const merged = liveRef.current
        ? [...candlesRef.current.slice(0, -1), liveRef.current]
        : candlesRef.current;
      const analysis =
        target === 'auto' ? analyzeMarketAutoScan(merged) : analyzeMarketForScan(merged, target);
      setResult(analysis);
      setScanning(false);
      setScanCount((n) => n + 1);
      setLastScanAt(Date.now());
      rememberSignal(analysis);
      // A scan only reports a setup — it never places an order.
    }, SCAN_DELAY_MS);
  };

  const rescan = () => runScan(side ?? 'auto');

  const signalColor = sideColor(result?.direction ?? 'NEUTRAL');
  const strengthColor =
    result?.strength === 'STRONG' ? '#22c55e' : result?.strength === 'MEDIUM' ? '#f59e0b' : '#9ca3af';
  const scanLabel =
    side === 'buy' ? 'BUY' : side === 'sell' ? 'SELL' : side === 'auto' ? 'AUTO' : '';
  const lastSeen = seenSignals[pairName];

  return (
    <>
      <div
        className={`fixed bottom-16 md:bottom-24 right-3 z-20 flex-col items-end gap-2 pointer-events-none ${
          showTriggerOnMobile ? 'flex' : 'hidden md:flex'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={scanning}
          className="pointer-events-auto flex items-center justify-center w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-br from-[var(--theme-accent-hover)] to-[var(--theme-accent)] text-white shadow-xl hover:scale-105 active:scale-95 disabled:opacity-70 transition-transform"
          title="Open AI Scanner"
          aria-label="Open AI Scanner"
        >
          <Sparkles className={`w-5 h-5 md:w-6 md:h-6 ${scanning ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pointer-events-auto bg-black/75"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl shadow-2xl p-4 sm:p-5 bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] text-gray-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold tracking-wide text-gray-900 dark:text-white">
                AI Scanner{pairName ? ` · ${pairName}` : ''}
              </span>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="p-1 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(
              <>
                {!side && !result && (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                      Which market do you want to scan?
                    </p>
                    <button
                      type="button"
                      onClick={() => runScan('auto')}
                      disabled={scanning}
                      className="w-full py-3 px-4 rounded-lg font-bold transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 border border-[var(--theme-accent)] bg-[var(--theme-accent)]/15 text-[var(--theme-accent)]"
                    >
                      <Bot className="w-4 h-4" />
                      Auto Scan Both Sides
                    </button>
                    <button
                      type="button"
                      onClick={() => runScan('buy')}
                      disabled={scanning}
                      className="w-full py-3 px-4 rounded-lg font-bold transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 border border-emerald-500/50 bg-emerald-500/15 text-emerald-500"
                    >
                      <TrendingUp className="w-4 h-4" />
                      Scan BUY Market
                    </button>
                    <button
                      type="button"
                      onClick={() => runScan('sell')}
                      disabled={scanning}
                      className="w-full py-3 px-4 rounded-lg font-bold transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 border border-red-500/50 bg-red-500/15 text-red-500"
                    >
                      <TrendingDown className="w-4 h-4" />
                      Scan SELL Market
                    </button>

                    {lastSeen !== undefined && (
                      <div className="flex items-center justify-center gap-2 pt-1 text-[11px] text-gray-500 dark:text-gray-400">
                        <Activity className="w-3.5 h-3.5" />
                        <span>Last signal on this pair:</span>
                        <span
                          className="font-bold font-mono"
                          style={{ color: sideColor(lastSeen === 1 ? 'BUY' : 'SELL') }}
                        >
                          {lastSeen === 1 ? 'BUY' : 'SELL'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {side && scanning && (
                  <div className="py-6 flex flex-col items-center gap-3">
                    <div className="w-6 h-6 border-2 border-[var(--theme-accent)] border-t-transparent rounded-full animate-spin" />
                    <div className="text-center space-y-1">
                      <div
                        className="text-sm font-bold"
                        style={{
                          color: side === 'buy' ? '#22c55e' : side === 'sell' ? '#ef4444' : 'var(--theme-accent)',
                        }}
                      >
                        {side === 'auto' ? 'Ranking BUY vs SELL' : `Scanning ${scanLabel} Market`}
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {side === 'auto'
                          ? 'Comparing EMA, RSI and momentum on both sides…'
                          : 'Analysing candles, trend & momentum…'}
                      </span>
                    </div>
                  </div>
                )}

                {result && !scanning && (
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${signalColor}22`, color: signalColor }}
                        >
                          {result.direction === 'NEUTRAL' ? (
                            <span className="font-bold">–</span>
                          ) : result.direction === 'BUY' ? (
                            <TrendingUp className="w-6 h-6" />
                          ) : (
                            <TrendingDown className="w-6 h-6" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xl font-black leading-none" style={{ color: signalColor }}>
                            {result.direction}
                          </div>
                          {result.direction !== 'NEUTRAL' && (
                            <div
                              className="mt-1 text-[11px] font-bold tracking-wider font-mono"
                              style={{ color: strengthColor }}
                            >
                              {result.strength} · {result.confidence}%
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={rescan}
                        className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-bold border border-gray-300 dark:border-[#374151] text-gray-700 dark:text-gray-200 hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
                        title="Run a fresh scan on the live candles"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Rescan
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 mb-2 text-[10px] font-mono text-gray-500 dark:text-gray-400">
                      <span>
                        Scan #{scanCount} · {scanLabel}
                      </span>
                      {lastScanAt && <span>{new Date(lastScanAt).toLocaleTimeString()}</span>}
                    </div>

                    {result.direction !== 'NEUTRAL' && (
                      <div className="h-1.5 rounded-full bg-gray-200 dark:bg-[#1f2937] overflow-hidden mb-2.5">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${result.confidence}%`, backgroundColor: strengthColor }}
                        />
                      </div>
                    )}

                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug mb-3">{result.summary}</p>

                    {result.factors.length > 0 && <FactorList factors={result.factors} />}

                    <p className="mt-2 text-[10px] text-gray-500 leading-tight">
                      Technical analysis estimate, not financial advice. Markets can move against any signal.
                    </p>

                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-[#374151] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                          Estimated Win %
                        </span>
                        <span className="text-sm font-bold font-mono" style={{ color: strengthColor }}>
                          {result.confidence}%
                        </span>
                      </div>

                      {result.direction !== 'NEUTRAL' && (
                        <div className="space-y-1">
                          <label className="text-[11px] text-gray-500 dark:text-gray-400 font-medium block">
                            Trade Amount ({currencySymbol})
                          </label>
                          <input
                            type="number"
                            value={stakeInput}
                            onChange={(e) => setStakeInput(e.target.value)}
                            min={minStake}
                            max={maxStake}
                            className="w-full px-3 py-2 rounded-lg text-sm font-semibold text-center font-mono bg-gray-100 dark:bg-[#1f2937] border border-gray-300 dark:border-[#374151] text-gray-900 dark:text-white outline-none focus:border-[var(--theme-accent)]"
                          />
                          <div className="text-[10px] text-gray-500 text-center font-mono">
                            {currencySymbol} {minStake.toLocaleString()} – {currencySymbol} {maxStake.toLocaleString()}
                          </div>
                        </div>
                      )}

                      {result.direction !== 'NEUTRAL' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const raw = Number.parseFloat(stakeInput) || minStake;
                              onExecuteTrade(result.direction === 'BUY' ? 'buy' : 'sell', clampStake(raw));
                              closeModal();
                            }}
                            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-bold text-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
                            style={{
                              background: `linear-gradient(135deg, ${signalColor}33, ${signalColor}22)`,
                              color: signalColor,
                              border: `1.5px solid ${signalColor}66`,
                            }}
                          >
                            Execute {result.direction}
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => runScan(side === 'sell' ? 'buy' : side === 'buy' ? 'sell' : 'auto')}
                            className="px-3 rounded-lg text-[11px] font-semibold bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-[#374151]"
                            title="Scan the opposite market"
                          >
                            Flip
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={rescan}
                            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-[#374151]"
                          >
                            <RefreshCw className="w-4 h-4" />
                            Rescan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResult(null);
                              setSide(null);
                            }}
                            className="px-3 rounded-lg text-[11px] font-semibold bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-[#374151]"
                          >
                            Menu
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
