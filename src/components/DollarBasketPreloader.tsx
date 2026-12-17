import React, { useEffect, useState } from 'react';

interface DollarBasketPreloaderProps {
  onDone: () => void;
}

const FALLING_DOLLARS = [
  { id: 'd1', kind: 'bill', anim: 'animate-dollar-left', delay: '0s' },
  { id: 'd2', kind: 'coin', anim: 'animate-dollar-center', delay: '0.22s' },
  { id: 'd3', kind: 'bill', anim: 'animate-dollar-right', delay: '0.45s' },
  { id: 'd4', kind: 'coin', anim: 'animate-dollar-left', delay: '0.68s' },
  { id: 'd5', kind: 'bill', anim: 'animate-dollar-center', delay: '0.9s' },
  { id: 'd6', kind: 'coin', anim: 'animate-dollar-right', delay: '1.12s' },
] as const;

export const DollarBasketPreloader: React.FC<DollarBasketPreloaderProps> = ({ onDone }) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const durationMs = 2000;
    const started = performance.now();
    let rafId = 0;
    let fadeTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - started;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);
      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFading(true);
        fadeTimer = window.setTimeout(onDone, 320);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (fadeTimer) window.clearTimeout(fadeTimer);
    };
  }, [onDone]);

  const fillScale = Math.min(1, 0.25 + (progress / 100) * 0.75);

  return (
    <div
      role="status"
      aria-label="Loading EliteFX"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a0f1c] text-white px-6 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Animation Stage */}
      <div className="relative w-56 h-52 flex items-end justify-center select-none overflow-visible">
        {/* Subtle emerald ambient floor glow (solid radial gradient, no blur) */}
        <div
          className="absolute bottom-2 w-40 h-6 rounded-full bg-[#10b981]/20"
          aria-hidden="true"
        />

        {/* Falling Dollar Bills & Gold Dollar Coins */}
        <div
          className="absolute left-1/2 bottom-[74px] -translate-x-1/2 pointer-events-none z-10"
          aria-hidden="true"
        >
          {FALLING_DOLLARS.map((item) => (
            <div
              key={item.id}
              className={`absolute left-1/2 top-0 -translate-x-1/2 ${item.anim}`}
              style={{ animationDelay: item.delay }}
            >
              {item.kind === 'bill' ? (
                <div className="w-11 h-6 rounded-[4px] bg-[#16a34a] border-2 border-[#86efac] shadow-md flex items-center justify-between px-1.5">
                  <span className="w-1 h-1 rounded-full bg-[#dcfce7]" />
                  <span className="font-mono font-black text-xs text-[#ecfdf5] leading-none">
                    $
                  </span>
                  <span className="w-1 h-1 rounded-full bg-[#dcfce7]" />
                </div>
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#facc15] border-2 border-[#ca8a04] shadow-md flex items-center justify-center">
                  <span className="font-mono font-black text-xs text-[#713f12] leading-none">
                    $
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* +$ Sparkle indicators popping at the basket rim */}
        <div
          className="absolute left-1/2 bottom-[84px] -translate-x-1/2 w-36 pointer-events-none z-30 flex justify-between px-3"
          aria-hidden="true"
        >
          <span
            className="text-xs font-mono font-black text-[#34d399] animate-rim-sparkle"
            style={{ animationDelay: '0.35s' }}
          >
            +$
          </span>
          <span
            className="text-xs font-mono font-black text-[#facc15] animate-rim-sparkle"
            style={{ animationDelay: '0.8s' }}
          >
            +$
          </span>
        </div>

        {/* Woven Basket catching the dollars (front + interior stack) */}
        <div className="relative z-20 animate-basket-bounce pb-3">
          <svg
            viewBox="0 0 180 120"
            className="w-44 h-28 drop-shadow-2xl overflow-visible"
            aria-hidden="true"
          >
            {/* Dark basket interior cavity */}
            <ellipse cx="90" cy="36" rx="68" ry="15" fill="#451a03" />

            {/* Growing stack of dollar bills inside the basket */}
            <g
              style={{
                transform: `translateY(${(1 - fillScale) * 14}px)`,
                transition: 'transform 120ms linear',
              }}
            >
              {/* Back dollar bill */}
              <g transform="translate(36, 13) rotate(-10)">
                <rect
                  width="46"
                  height="24"
                  rx="4"
                  fill="#15803d"
                  stroke="#86efac"
                  strokeWidth="2"
                />
                <text
                  x="23"
                  y="16"
                  textAnchor="middle"
                  fill="#ecfdf5"
                  fontSize="13"
                  fontWeight="900"
                  fontFamily="monospace"
                >
                  $
                </text>
              </g>
              {/* Right dollar bill */}
              <g transform="translate(96, 10) rotate(12)">
                <rect
                  width="46"
                  height="24"
                  rx="4"
                  fill="#16a34a"
                  stroke="#bbf7d0"
                  strokeWidth="2"
                />
                <text
                  x="23"
                  y="16"
                  textAnchor="middle"
                  fill="#ecfdf5"
                  fontSize="13"
                  fontWeight="900"
                  fontFamily="monospace"
                >
                  $
                </text>
              </g>
              {/* Center top dollar bill */}
              <g transform="translate(67, 8) rotate(-2)">
                <rect
                  width="48"
                  height="25"
                  rx="4"
                  fill="#22c55e"
                  stroke="#dcfce7"
                  strokeWidth="2"
                />
                <text
                  x="24"
                  y="17"
                  textAnchor="middle"
                  fill="#052e16"
                  fontSize="14"
                  fontWeight="900"
                  fontFamily="monospace"
                >
                  $
                </text>
              </g>
            </g>

            {/* Basket handle arched behind */}
            <path
              d="M 28 38 C 32 -14, 148 -14, 152 38"
              fill="none"
              stroke="#92400e"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 28 38 C 32 -14, 148 -14, 152 38"
              fill="none"
              stroke="#d97706"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Woven Basket Body (covers bottom of bills) */}
            <path
              d="M 20 38 L 38 100 C 41 108, 139 108, 142 100 L 160 38 Z"
              fill="#b45309"
              stroke="#78350f"
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Horizontal weave bands */}
            <path
              d="M 26 56 Q 90 64 154 56"
              fill="none"
              stroke="#d97706"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M 32 76 Q 90 84 148 76"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M 37 94 Q 90 101 143 94"
              fill="none"
              stroke="#92400e"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Vertical weave ribs */}
            <path d="M 46 42 L 54 102" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 68 43 L 72 104" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 90 44 L 90 105" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 112 43 L 108 104" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 134 42 L 126 102" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />

            {/* Front Basket Rim */}
            <rect
              x="14"
              y="32"
              width="152"
              height="14"
              rx="7"
              fill="#d97706"
              stroke="#78350f"
              strokeWidth="3"
            />
            <line
              x1="24"
              y1="37"
              x2="156"
              y2="37"
              stroke="#fbbf24"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>
        </div>
      </div>

      {/* Brand Wordmark & Progress Bar */}
      <div className="mt-4 text-center w-full max-w-[230px] space-y-3">
        <div className="text-xl font-black tracking-tight">
          <span className="text-white">Elite</span>
          <span className="text-[#10b981]">FX</span>
        </div>

        <div className="h-2 w-full rounded-full bg-[#1f2937] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#10b981] transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
          <span>Preparing trading terminal</span>
          <span className="font-bold text-[#34d399]">{progress}%</span>
        </div>
      </div>
    </div>
  );
};
