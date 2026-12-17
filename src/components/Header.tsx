import React, { useEffect, useState } from 'react';
import {
  BarChart2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  DollarSign,
  Gift,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Send,
  Shield,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { AccountMode, AppRoute, CurrencyCode, UserAccount } from '../types/market';
import { maskUsername } from '../utils/privacy';

interface HeaderProps {
  siteName: string;
  user: UserAccount | null;
  accountMode: AccountMode;
  onAccountModeChange: (mode: AccountMode) => void;
  activeCurrency: CurrencyCode;
  onToggleCurrency: () => void;
  /** Real accounts are pinned to their country's currency; only guests can switch. */
  currencyLocked?: boolean;
  accountCurrency?: CurrencyCode;
  /** Country flag of the account currency (KE for KES, US for USD). */
  flagUrl?: string;
  formattedBalance: string;
  currentRoute: AppRoute;
  isDark: boolean;
  onToggleTheme: () => void;
  activeSection: 'trade' | 'leaders' | 'tournaments' | 'dashboard';
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onHowToTradeClick: () => void;
  onTopTradersClick: () => void;
  onTournamentsClick: () => void;
  onDepositClick: () => void;
  onCopyTradingClick: () => void;
  /** Number of mirrored traders, shown as a badge next to Copy Trading. */
  copyTradingCount?: number;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}

const SIDEBAR_MENU: {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}[] = [
  { route: '/dashboard/profile', label: 'Profile', icon: User },
  { route: '/dashboard/deposit', label: 'Deposit', icon: DollarSign },
  { route: '/dashboard/withdraw', label: 'Withdraw', icon: Send },
  { route: '/dashboard/history', label: 'History', icon: BarChart2 },
  { route: '/dashboard/referrals', label: 'Referrals', icon: Users },
  { route: '/dashboard/support', label: 'Support', icon: MessageSquare },
  { route: '/dashboard/bonus', label: 'Bonus', icon: Gift, badge: '200%' },
];

export const Header: React.FC<HeaderProps> = ({
  siteName,
  user,
  accountMode,
  onAccountModeChange,
  activeCurrency,
  onToggleCurrency,
  currencyLocked = false,
  accountCurrency,
  flagUrl,
  formattedBalance,
  currentRoute,
  isDark,
  onToggleTheme,
  activeSection,
  onLoginClick,
  onRegisterClick,
  onHowToTradeClick,
  onTopTradersClick,
  onTournamentsClick,
  onDepositClick,
  onCopyTradingClick,
  copyTradingCount = 0,
  onNavigate,
  onLogout,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const brandSuffix = siteName.endsWith('FX') ? 'FX' : siteName.endsWith('254') ? '254' : '';
  const brandMain = brandSuffix ? siteName.slice(0, -brandSuffix.length) : siteName;

  const handleSidebarNavigate = (route: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  return (
    <>
      <div className="relative z-40 flex w-full justify-center bg-gray-50 px-3 py-1.5 dark:bg-[#0a0f1c]">
        <a
          href="https://apk.e-droid.net/apk/app4270651-n4hetr.apk?v=1"
          download
          className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-semibold text-gray-700 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-900 dark:bg-[#101a28] dark:text-gray-200 dark:hover:border-emerald-600 dark:hover:text-emerald-300"
          aria-label="Download the Elite Android app"
        >
          <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Get the Elite app</span>
          <span className="text-emerald-600 dark:text-emerald-400">Download</span>
        </a>
      </div>
      <header className="h-14 md:h-16 w-full flex items-center justify-between gap-1.5 sm:gap-3 md:gap-6 px-2.5 sm:px-4 md:px-6 bg-white dark:bg-[#0d1322] border-b border-gray-200 dark:border-slate-800 shrink-0 z-30">
        {/* Zone 1: Brand Wordmark & Account Mode Switch */}
        <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 min-w-0 flex-1 lg:flex-initial">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-1.5 sm:gap-2 group min-w-0 overflow-hidden focus-visible:outline-none"
          >
            <span className="hidden sm:flex w-7 h-7 rounded-lg bg-[#10b981]/15 border border-[#10b981]/35 items-center justify-center shrink-0 transition-colors group-hover:bg-[#10b981]/25">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-4 h-4 text-[#10b981]"
                aria-hidden="true"
              >
                <path
                  d="M4 16L9.5 10.5L13.5 14L20 7"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15.5 7H20V11.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="truncate text-[13px] sm:text-base md:text-lg font-extrabold tracking-tight text-gray-900 dark:text-white">
              {brandMain}
              {brandSuffix && <span className="text-[#10b981]">{brandSuffix}</span>}
            </span>
          </button>

          <div
            role="group"
            aria-label="Account mode"
            className="flex shrink-0 items-center rounded-full border border-gray-200 dark:border-slate-700 p-0.5 text-[10px] sm:text-[11px] font-bold bg-gray-100 dark:bg-[#080d18]"
          >
            <button
              type="button"
              onClick={() => onAccountModeChange('real')}
              className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full transition-colors whitespace-nowrap ${
                accountMode === 'real'
                  ? 'bg-[#10b981] text-black shadow-xs'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Real
            </button>
            <button
              type="button"
              onClick={() => onAccountModeChange('demo')}
              className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full transition-colors whitespace-nowrap ${
                accountMode === 'demo'
                  ? 'bg-amber-400 text-black shadow-xs'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Demo
            </button>
          </div>
        </div>

        {/* Zone 2: Clean Center Navigation (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-[13px] font-semibold"
        >
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'trade'
                ? 'text-gray-900 dark:text-white'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Trade
            {activeSection === 'trade' && (
              <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#10b981] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={onTopTradersClick}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'leaders'
                ? 'text-gray-900 dark:text-white'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Top Traders
            {activeSection === 'leaders' && (
              <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#10b981] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={onTournamentsClick}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'tournaments'
                ? 'text-gray-900 dark:text-white'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Tournaments
            {activeSection === 'tournaments' && (
              <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#10b981] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={onHowToTradeClick}
            className="relative py-1 text-gray-500 dark:text-slate-400 hover:text-[#10b981] transition-colors whitespace-nowrap shrink-0"
          >
            How to Trade
          </button>
        </nav>

        {/* Zone 3: Grouped Utilities & Primary Action */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5 md:gap-3">
          <button
            type="button"
            onClick={onHowToTradeClick}
            className="hidden sm:inline-flex lg:hidden items-center px-2.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:text-[#10b981] transition-colors whitespace-nowrap shrink-0"
          >
            Guide
          </button>

          <div className="hidden sm:flex items-center rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#080d18] divide-x divide-gray-200 dark:divide-slate-800 overflow-hidden shrink-0">
            <button
              type="button"
              onClick={onToggleCurrency}
              disabled={currencyLocked}
              title={
                currencyLocked
                  ? `Account currency (${accountCurrency})`
                  : 'Switch currency (KES / USD)'
              }
              className="h-8 px-2.5 text-xs font-mono font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {activeCurrency}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex items-center justify-center w-8 h-8 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onDepositClick}
                className="inline-flex items-center justify-center h-7 sm:h-8 px-2.5 sm:px-4 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-bold text-[11px] sm:text-xs transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                Deposit
              </button>

              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open account sidebar"
                className="flex items-center gap-1.5 sm:gap-2 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#080d18] text-xs font-bold text-gray-900 dark:text-white hover:border-[#10b981]/60 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="w-5 h-5 rounded-full bg-[#22c55e] text-slate-950 flex items-center justify-center text-[11px] font-black">
                  {user.username.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[96px] truncate">{maskUsername(user.username)}</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onLoginClick}
                className="h-7 sm:h-8 px-2 sm:px-3 rounded-lg border border-gray-200 dark:border-slate-700 sm:border-transparent bg-gray-50 dark:bg-[#111827] sm:bg-transparent sm:dark:bg-transparent text-gray-800 dark:text-slate-100 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </button>
              <button
                type="button"
                onClick={onRegisterClick}
                className="h-7 sm:h-8 px-2.5 sm:px-4 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-bold text-[11px] sm:text-xs transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                Register
              </button>
            </div>
          )}

          {/* Mobile Menu Trigger (< sm when logged out; logged-in uses the profile menu button) */}
          {!user && (
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Open menu"
              className="flex sm:hidden items-center justify-center w-7 h-7 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#111827] text-gray-700 dark:text-slate-200 hover:border-[#10b981] transition-colors shrink-0"
            >
              <Menu className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Compact Minimized Account & Navigation Menu (Profile-dropdown footprint) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            aria-label="Account navigation menu"
            className="absolute right-2.5 sm:right-4 md:right-6 top-[58px] md:top-[66px] w-60 max-h-[calc(100dvh-74px)] rounded-xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Compact Profile Header */}
            <div className="px-3.5 py-2.5 border-b border-gray-200 dark:border-slate-800 flex items-center gap-2.5 bg-gray-50 dark:bg-[#0d1322]">
              <div className="w-8 h-8 rounded-full bg-[#22c55e] text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
                {user ? user.username.charAt(0).toUpperCase() : 'G'}
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                  {user ? maskUsername(user.username) : 'Guest Trader'}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#22c55e] leading-tight truncate">
                  {accountMode === 'real' && (
                    <img
                      src={
                        flagUrl ||
                        `https://s3-symbol-logo.tradingview.com/country/${activeCurrency === 'KES' ? 'KE' : 'US'}.svg`
                      }
                      alt={activeCurrency}
                      className="w-3.5 h-3.5 rounded-full object-cover shrink-0 border border-black/15 dark:border-white/15"
                    />
                  )}
                  <span className="truncate">{formattedBalance}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
                className="p-1 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Menu Items */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
              {currentRoute !== '/' && (
                <button
                  type="button"
                  onClick={() => handleSidebarNavigate('/')}
                  className="w-full px-3.5 py-2 flex items-center justify-between text-left bg-emerald-50 dark:bg-[#122022] hover:bg-emerald-100 dark:hover:bg-[#172a2c] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <BarChart2 className="w-3.5 h-3.5 text-[#22c55e]" />
                    <span className="text-xs font-bold text-[#10b981]">Trading Terminal</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#10b981]" />
                </button>
              )}

              {SIDEBAR_MENU.map((item) => {
                const Icon = item.icon;
                const active = currentRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleSidebarNavigate(item.route)}
                    className={`w-full px-3.5 py-2 flex items-center justify-between text-left transition-colors ${
                      active
                        ? 'bg-emerald-50 dark:bg-[#14202d] text-[#10b981]'
                        : 'text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-[#22c55e]' : 'text-gray-400 dark:text-slate-400'
                        }`}
                      />
                      <span className="text-xs font-medium truncate">{item.label}</span>
                      {item.badge && (
                        <span className="text-[9px] font-mono font-extrabold px-1 py-0.5 rounded bg-amber-400 text-black shrink-0 leading-none">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#22c55e]' : 'text-gray-400 dark:text-slate-500'
                      }`}
                    />
                  </button>
                );
              })}

              {/* Copy Trading */}
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onCopyTradingClick();
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between text-left text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Copy className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400 shrink-0" />
                  <span className="text-xs font-medium">Copy Trading</span>
                  {copyTradingCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-extrabold px-1 py-0.5 rounded bg-emerald-500/15 text-[#10b981] shrink-0 leading-none">
                      <span className="w-1 h-1 rounded-full bg-[#10b981] animate-pulse" />
                      {copyTradingCount}
                    </span>
                  )}
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 shrink-0" />
              </button>

              {/* How to trade */}
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onHowToTradeClick();
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between text-left text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400 shrink-0" />
                  <span className="text-xs font-medium">How to trade</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 shrink-0" />
              </button>

              {/* Dark theme Mini Switch */}
              <div className="px-3.5 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Moon className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400 shrink-0" />
                  <span className="text-xs font-medium text-gray-700 dark:text-slate-200">
                    Dark theme
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isDark}
                  aria-label="Toggle dark theme"
                  onClick={onToggleTheme}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none ${
                    isDark ? 'bg-[#22c55e]' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                      isDark ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {/* Mobile-only Currency row */}
              <div className="sm:hidden px-3.5 py-2 flex items-center justify-between bg-gray-50 dark:bg-[#0d1322]">
                <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400">
                  Currency
                </span>
                <button
                  type="button"
                  onClick={onToggleCurrency}
                  className="px-2 py-0.5 rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[11px] font-mono font-bold text-gray-900 dark:text-white"
                >
                  {activeCurrency}
                </button>
              </div>
            </div>

            {/* Compact Footer */}
            <div className="px-3.5 py-2 border-t border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#0d1322]">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 py-1 rounded-md text-xs font-semibold text-[#ef4444] hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Log out</span>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onLoginClick();
                    }}
                    className="h-8 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      onRegisterClick();
                    }}
                    className="h-8 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 text-xs font-black transition-colors"
                  >
                    Register
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
