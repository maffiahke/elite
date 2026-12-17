import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart2,
  Check,
  ChevronRight,
  Copy,
  DollarSign,
  Gift,
  HelpCircle,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Send,
  Smartphone,
  User,
  Users,
} from 'lucide-react';
import { initiateMpesaStk, waitForMpesaStkConfirmation } from '../utils/mpesa';
import { CryptoDepositPanel } from './CryptoDepositPanel';
import { CryptoWithdrawPanel } from './CryptoWithdrawPanel';
import {
  AppRoute,
  CurrencyCode,
  PublicSettings,
  SupportTicket,
  TradeRecord,
  TransactionRecord,
  UserAccount,
} from '../types/market';
import { isKenyanAccount } from '../utils/currency';
import { changeTraderPassword, saveTraderProfile } from '../utils/account';
import { maskAccountNumber, maskEmail, maskPhone, maskUsername } from '../utils/privacy';

interface DashboardViewProps {
  route: AppRoute;
  user: UserAccount;
  settings: PublicSettings;
  currency: CurrencyCode;
  isDark: boolean;
  onToggleTheme: () => void;
  onHowToTradeClick: () => void;
  onLogout: () => void;
  trades: TradeRecord[];
  transactions: TransactionRecord[];
  tickets: SupportTicket[];
  onNavigate: (route: AppRoute) => void;
  onUpdateUser: (user: UserAccount) => void;
  onDeposit: (
    amountKes: number,
    bonusKes: number,
    method: string,
    options?: { status?: 'completed' | 'pending'; reference?: string }
  ) => void;
  onWithdraw: (
    amountKes: number,
    method: string,
    options?: { reference?: string }
  ) => boolean;
  onClaimReferral: () => string;
  onCreateTicket: (category: string, subject: string, message: string) => void;
  onRedeemPromo: (code: string) => string;
}

const NAV_ITEMS: {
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

export const DashboardView: React.FC<DashboardViewProps> = ({
  route,
  user,
  settings,
  currency,
  isDark,
  onToggleTheme,
  onHowToTradeClick,
  onLogout,
  trades,
  transactions,
  tickets,
  onNavigate,
  onUpdateUser,
  onDeposit,
  onWithdraw,
  onClaimReferral,
  onCreateTicket,
  onRedeemPromo,
}) => {
  const isUsd = currency === 'USD';
  const sym = isUsd ? '$' : 'KSh';
  const rate = settings.conversion_rate || 129;
  const accountFlagUrl = `https://s3-symbol-logo.tradingview.com/country/${isUsd ? 'US' : 'KE'}.svg`;

  const fmtMoney = (kes: number) => {
    const val = isUsd ? kes / rate : kes;
    return `${sym} ${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  /** Compact amount without decimals, e.g. "KSh 1,000" or "$ 750". */
  const fmtCompact = (kes: number) =>
    `${sym} ${(isUsd ? kes / rate : kes).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  /** Convert an amount typed in the account currency into its KES ledger value. */
  const toLedgerKes = (v: number) => (isUsd ? v * rate : v);
  const quickDeposit = isUsd ? [5, 10, 25, 50, 100, 200] : [300, 500, 1000, 2000, 5000, 10000];
  const quickWithdraw = isUsd ? [5, 10, 25, 50] : [500, 1000, 2500, 5000];
  // Fee-bearing transfer rails belong to Kenya only.
  const wdMethods = isKenyanAccount(user)
    ? (['M-Pesa', 'Bank', 'Crypto'] as const)
    : (['Bank', 'Crypto'] as const);

  // Profile form state
  const [editUsername, setEditUsername] = useState(user.username);
  const [editEmail, setEditEmail] = useState(user.email);
  const [bankName, setBankName] = useState(user.bank_name || '');
  const [bankAccount, setBankAccount] = useState(user.bank_account || '');
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [passBusy, setPassBusy] = useState(false);

  // Deposit form state
  // Amount is typed in the account currency (KEN = KSh, international = USD)
  const [depAmount, setDepAmount] = useState(isUsd ? '25' : '1000');
  const [depMethod, setDepMethod] = useState<'M-Pesa' | 'Tigo Pesa' | 'Airtel' | 'Crypto'>('M-Pesa');
  const [depPhone, setDepPhone] = useState(user.phone);
  const [depBusy, setDepBusy] = useState(false);
  const [depMsg, setDepMsg] = useState('');
  const [depError, setDepError] = useState('');
  const depAbortRef = useRef<AbortController | null>(null);

  // Deposit methods follow the admin console toggles (Admin → Payment Methods)
  const depMethodsAvailable = (
    [
      { id: 'M-Pesa', enabled: settings.mpesa_enabled },
      { id: 'Tigo Pesa', enabled: settings.tigopesa_enabled },
      { id: 'Airtel', enabled: settings.airtel_enabled },
      { id: 'Crypto', enabled: settings.nowpayments_enabled },
    ] as const
  ).filter((m) => m.enabled);

  // If the selected method gets disabled while the view is open, fall back
  // to the first available one.
  useEffect(() => {
    if (depMethodsAvailable.length && !depMethodsAvailable.some((m) => m.id === depMethod)) {
      setDepMethod(depMethodsAvailable[0].id);
    }
  }, [depMethodsAvailable, depMethod]);

  useEffect(() => {
    return () => {
      depAbortRef.current?.abort();
    };
  }, []);

  // Withdraw form state
  const [wdAmount, setWdAmount] = useState(isUsd ? '10' : '500');
  const [wdMethod, setWdMethod] = useState<'M-Pesa' | 'Bank' | 'Crypto'>('M-Pesa');
  const [wdMsg, setWdMsg] = useState('');
  const [wdError, setWdError] = useState('');

  // History tabs
  const [histTab, setHistTab] = useState<'trades' | 'deposits' | 'withdrawals' | 'bonuses'>('trades');

  // Referrals state
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);
  const [refClaimMsg, setRefClaimMsg] = useState('');

  // Support form
  const [ticketCat, setTicketCat] = useState('Deposits');
  const [ticketSubj, setTicketSubj] = useState('');
  const [ticketBody, setTicketBody] = useState('');
  const [ticketSaved, setTicketSaved] = useState(false);

  // Promo code
  const [promoCode, setPromoCode] = useState('');
  const [promoMsg, setPromoMsg] = useState('');

  const referralUrl = `${window.location.origin}/?ref=${user.referral_code}`;

  // The typed amount is in the account currency; the ledger stores KES.
  const parsedDepKes = Math.round(toLedgerKes(Math.max(0, Number.parseFloat(depAmount) || 0)));
  const depBonusPct = !user.has_deposited
    ? parsedDepKes >= 5000
      ? 200
      : parsedDepKes >= 1000
        ? 100
        : parsedDepKes >= 300
          ? 50
          : 0
    : settings.deposit_bonus_enabled
      ? settings.deposit_bonus_percent
      : 0;
  const previewDepBonus = Math.round((parsedDepKes * depBonusPct) / 100);

  const realTrades = trades.length;
  const wonTrades = trades.filter((t) => t.outcome === 'win').length;
  const winRate = realTrades > 0 ? Math.round((wonTrades / realTrades) * 100) : 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col md:flex-row bg-gray-50 dark:bg-[#0a0f1c] text-gray-900 dark:text-white overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-52 shrink-0 flex-col bg-white dark:bg-[#0d1322] border-r border-gray-200 dark:border-slate-800">
        {/* Profile Header Block */}
        <div className="px-3.5 py-3 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#111827] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#22c55e] text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold truncate">{user.username}</div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#22c55e] truncate">
              <img
                src={accountFlagUrl}
                alt={currency}
                className="w-3.5 h-3.5 rounded-full object-cover shrink-0 border border-black/15 dark:border-white/15"
              />
              <span className="truncate">{fmtMoney(user.balance_kes)}</span>
            </div>
          </div>
        </div>

        {/* Back to Terminal */}
        <div className="p-2.5 border-b border-gray-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 text-xs font-black transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Trading
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-emerald-50 dark:bg-[#14202d] text-[#10b981] font-bold border-l-2 border-[#22c55e]'
                    : 'text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-[#141d31]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? 'text-[#22c55e]' : 'text-gray-400 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] font-mono font-extrabold px-1 py-0.5 rounded bg-amber-400 text-black leading-none">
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

          <button
            type="button"
            onClick={onHowToTradeClick}
            className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-[#141d31] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400 shrink-0" />
              <span>How to trade</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 shrink-0" />
          </button>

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
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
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
        </nav>

        {/* Logout Footer */}
        <div className="px-3 py-2 border-t border-gray-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg text-xs font-semibold text-[#ef4444] hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Back Bar */}
      <div className="flex md:hidden items-center justify-between px-4 py-2.5 bg-white dark:bg-[#111827] border-b border-gray-200 dark:border-[#1f2937] shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-1.5 text-xs font-bold text-[var(--theme-accent)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Trading
        </button>
        <span className="font-mono text-xs font-bold text-[#22c55e]">
          {fmtMoney(user.balance_kes)}
        </span>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-8">
        <div className="max-w-3xl lg:max-w-4xl 2xl:max-w-5xl mx-auto space-y-5 sm:space-y-6">
          {route === '/dashboard/profile' && (
            <div className="space-y-5">
              {/* Stats Summary Card */}
              <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#22c55e] text-slate-950 font-black text-xl flex items-center justify-center shrink-0">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h1 className="text-lg sm:text-xl font-bold">{maskUsername(user.username)}</h1>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Joined {new Date(user.created_at).toLocaleDateString()} · {maskPhone(user.phone)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{maskEmail(user.email)}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-[#142622] text-[#10b981] text-xs font-bold border border-[#10b981]/40">
                    Verified Trader
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                    <div className="text-gray-500">Main Balance</div>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-sm text-[#22c55e] mt-1">
                      <img
                        src={accountFlagUrl}
                        alt={currency}
                        className="w-4 h-4 rounded-full object-cover shrink-0 border border-black/15 dark:border-white/15"
                      />
                      <span>{fmtMoney(user.balance_kes)}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                    <div className="text-gray-500">Bonus Balance</div>
                    <div className="font-mono font-bold text-sm text-amber-400 mt-1">
                      {fmtMoney(user.bonus_balance_kes)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                    <div className="text-gray-500">Total Trades</div>
                    <div className="font-mono font-bold text-sm mt-1">{realTrades}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                    <div className="text-gray-500">Win Rate</div>
                    <div className="font-mono font-bold text-sm text-[#22c55e] mt-1">
                      {winRate}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Account & Bank Details */}
              <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-4">
                <h2 className="text-base font-bold">Account &amp; Payout Details</h2>

                {/* Saved details are privacy-masked; edit below to change them */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {[
                    { label: 'Username', value: maskUsername(user.username) },
                    { label: 'Email', value: maskEmail(user.email) },
                    { label: 'Phone', value: maskPhone(user.phone) },
                    {
                      label: 'Bank Account',
                      value: user.bank_account
                        ? `${user.bank_name ? `${user.bank_name} · ` : ''}${maskAccountNumber(user.bank_account)}`
                        : 'Not added',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-2.5 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] min-w-0"
                    >
                      <div className="text-gray-500">{item.label}</div>
                      <div className="font-mono font-bold truncate" title="Partially hidden for privacy">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 block mb-1">
                      Username
                    </label>
                    <input
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 block mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 block mb-1">
                      Bank Name (Optional)
                    </label>
                    <input
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. KCB, Equity, Cooperative"
                      className="w-full h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 block mb-1">
                      Bank Account Number
                    </label>
                    <input
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                      placeholder="Account number"
                      className="w-full h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={profileBusy}
                    onClick={async () => {
                      const patch = {
                        username: editUsername.trim() || user.username,
                        email: editEmail.trim() || user.email,
                        bank_name: bankName.trim(),
                        bank_account: bankAccount.trim(),
                      };
                      setProfileBusy(true);
                      setProfileMsg(null);
                      const res = await saveTraderProfile(user.id, patch);
                      setProfileBusy(false);
                      if (res.ok && res.user) {
                        onUpdateUser(res.user);
                        setProfileMsg({ ok: true, text: 'Profile saved.' });
                        setTimeout(() => setProfileMsg(null), 2500);
                      } else {
                        setProfileMsg({ ok: false, text: res.error || 'Save failed.' });
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-60 text-slate-950 font-bold text-xs transition-colors"
                  >
                    {profileBusy ? 'Saving…' : 'Save Profile'}
                  </button>
                  {profileMsg && (
                    <span
                      className={`text-xs font-semibold ${
                        profileMsg.ok ? 'text-[#22c55e]' : 'text-red-500'
                      }`}
                    >
                      {profileMsg.text}
                    </span>
                  )}
                </div>
              </div>

              {/* Password Security */}
              <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#22c55e]" />
                  <h2 className="text-base font-bold">Security</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    placeholder="Current password"
                    className="h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                  />
                  <input
                    type="password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={passBusy}
                    onClick={async () => {
                      if (newPass.length < 6) {
                        setPassMsg({ ok: false, text: 'New password must be at least 6 characters.' });
                        return;
                      }
                      setPassBusy(true);
                      setPassMsg(null);
                      const res = await changeTraderPassword(user.id, curPass, newPass);
                      setPassBusy(false);
                      if (res.ok) {
                        setCurPass('');
                        setNewPass('');
                        setPassMsg({ ok: true, text: 'Password updated.' });
                        setTimeout(() => setPassMsg(null), 3000);
                      } else {
                        setPassMsg({ ok: false, text: res.error || 'Update failed.' });
                      }
                    }}
                    className="px-4 py-2 rounded-lg border border-gray-300 dark:border-[#374151] hover:border-[#22c55e] disabled:opacity-60 text-xs font-bold transition-colors"
                  >
                    {passBusy ? 'Updating…' : 'Update Password'}
                  </button>
                  {passMsg && (
                    <span
                      className={`text-xs font-semibold ${
                        passMsg.ok ? 'text-[#22c55e]' : 'text-red-500'
                      }`}
                    >
                      {passMsg.text}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {route === '/dashboard/deposit' && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-lg sm:text-xl font-bold">Deposit Funds</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {isKenyanAccount(user)
                      ? 'Instant funding via M-Pesa, mobile money, or crypto'
                      : 'Instant funding via bank transfer or crypto'}
                  </p>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-gray-500">Available Balance</div>
                  <div className="font-mono font-bold text-base sm:text-lg text-[#22c55e]">
                    {fmtMoney(user.balance_kes)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {depMethodsAvailable.map(({ id: m }) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDepMethod(m)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold border transition-colors ${
                      depMethod === m
                        ? 'border-[#22c55e] bg-emerald-50 dark:bg-[#142823] text-[#10b981]'
                        : 'border-gray-200 dark:border-[#374151] bg-gray-50 dark:bg-[#0a0f1c] text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {depMethod === 'M-Pesa' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
                      M-Pesa Phone Number
                    </label>
                    <div className="relative">
                      <Smartphone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={depPhone}
                        onChange={(e) => setDepPhone(e.target.value)}
                        placeholder="0712 345 678"
                        className="w-full h-11 pl-9 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] font-mono text-sm font-semibold"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(depMethod === 'Tigo Pesa' || depMethod === 'Airtel') && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] text-xs space-y-1">
                  <div className="font-bold">
                    {depMethod === 'Tigo Pesa' ? settings.tigopesa_name : settings.airtel_name} Paybill
                  </div>
                  <div className="font-mono text-[#22c55e] font-bold">
                    Paybill:{' '}
                    {depMethod === 'Tigo Pesa' ? settings.tigopesa_paybill : settings.airtel_paybill}
                  </div>
                  <div className="text-gray-500">Account Ref: {maskPhone(user.phone)}</div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex flex-wrap justify-between gap-1 text-xs">
                  <span className="font-semibold">Amount ({isUsd ? 'USD' : 'KES'})</span>
                  <span className="font-mono text-[11px] sm:text-xs text-gray-500">
                    Min: {fmtCompact(settings.min_deposit_kes)} · Max: {fmtCompact(settings.max_deposit_kes)}
                  </span>
                </div>
                <input
                  type="number"
                  value={depAmount}
                  onChange={(e) => setDepAmount(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] font-mono text-base font-bold"
                />
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {quickDeposit.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDepAmount(String(v))}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                        Math.round(toLedgerKes(Number.parseFloat(depAmount) || 0)) ===
                        Math.round(toLedgerKes(v))
                          ? 'border-[#22c55e] bg-[#22c55e] text-slate-950 font-bold'
                          : 'border-gray-200 dark:border-[#374151] hover:border-[#22c55e]'
                      }`}
                    >
                      {v.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {depBonusPct > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-[#1b170e] border border-amber-400/60 dark:border-[#6e541b] flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-800 dark:text-[#e5bd5c]">
                    {!user.has_deposited ? 'First Deposit Bonus' : 'Deposit Bonus'} ({depBonusPct}%)
                  </span>
                  <span className="font-mono font-black text-amber-600 dark:text-[#facc15]">
                    + {fmtCompact(previewDepBonus)}
                  </span>
                </div>
              )}

              {depMsg && <p className="text-xs font-semibold text-[#22c55e]">{depMsg}</p>}
              {depError && <p className="text-xs font-semibold text-[#ef4444]">{depError}</p>}

              {depMethod === 'Crypto' ? (
                <CryptoDepositPanel
                  amountKes={Math.max(0, Number.parseFloat(depAmount) || 0)}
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
                    onDeposit(
                      parsedDepKes,
                      previewDepBonus,
                      `Crypto · ${coin.symbol} (${cryptoAmountStr} ${coin.symbol})`,
                      {
                        status: 'pending',
                        reference: txHash || 'Pending Approval',
                      }
                    );
                    setDepError('');
                    setDepMsg(
                      `Submitted ${cryptoAmountStr} ${coin.symbol} deposit for approval${
                        txHash ? ` (TxHash: ${txHash})` : ''
                      }. Check History for status.`
                    );
                  }}
                />
              ) : (
                <button
                  type="button"
                  disabled={depBusy}
                  onClick={async () => {
                    const typed = Number.parseFloat(depAmount) || 0;
                    const amt = Math.round(toLedgerKes(typed));
                    setDepMsg('');
                    setDepError('');
                    if (amt < settings.min_deposit_kes || amt > settings.max_deposit_kes) {
                      setDepError(
                        `Amount must be between ${fmtCompact(settings.min_deposit_kes)} and ${fmtCompact(settings.max_deposit_kes)}.`
                      );
                      return;
                    }

                    if (depMethod === 'M-Pesa') {
                      const controller = new AbortController();
                      depAbortRef.current?.abort();
                      depAbortRef.current = controller;
                      setDepBusy(true);
                      setDepMsg(`Sending Safaricom MPESA STK Push to ${depPhone}…`);
                      try {
                        const initRes = await initiateMpesaStk({
                          phone: depPhone,
                          amountKes: amt,
                          tillType: 'buygoods',
                          accountReference: user.username || 'EliteFX',
                        });
                        setDepMsg(`${initRes.customerMessage} Waiting for PIN confirmation…`);
                        const confirmed = await waitForMpesaStkConfirmation({
                          checkoutRequestId: initRes.checkoutRequestId,
                          signal: controller.signal,
                        });
                        const label = confirmed.mpesaReceiptNumber
                          ? `MPESA · ${confirmed.mpesaReceiptNumber}`
                          : 'MPESA STK';
                        onDeposit(amt, previewDepBonus, label);
                        setDepMsg(
                          `Confirmed! ${fmtMoney(amt)} credited${
                            confirmed.mpesaReceiptNumber
                              ? ` (Receipt ${confirmed.mpesaReceiptNumber})`
                              : ''
                          }.`
                        );
                      } catch (err) {
                        if (!controller.signal.aborted) {
                          setDepMsg('');
                          setDepError(
                            err instanceof Error ? err.message : 'M-Pesa STK Push failed.'
                          );
                        }
                      } finally {
                        setDepBusy(false);
                      }
                      return;
                    }

                    onDeposit(amt, previewDepBonus, depMethod);
                    setDepMsg(
                      `Deposited ${fmtMoney(amt)} via ${depMethod} (+${fmtCompact(previewDepBonus)} bonus).`
                    );
                  }}
                  className="w-full h-12 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-60 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  {depBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {depBusy
                      ? 'Waiting for M-Pesa PIN…'
                      : `Deposit ${fmtMoney(parsedDepKes)} via ${depMethod}`}
                  </span>
                </button>
              )}
            </div>
          )}

          {route === '/dashboard/withdraw' && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-lg sm:text-xl font-bold">Withdraw Funds</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {isKenyanAccount(user)
                      ? 'Withdraw directly to M-Pesa, your linked bank account, or a crypto wallet'
                      : 'Withdraw to your linked bank account or a crypto wallet'}
                  </p>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-gray-500">Available for Withdrawal</div>
                  <div className="font-mono font-bold text-base sm:text-lg text-[#22c55e]">
                    {fmtMoney(user.balance_kes)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {wdMethods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setWdMethod(m);
                      setWdMsg('');
                      setWdError('');
                    }}
                    className={`py-2.5 rounded-lg text-xs font-bold border transition-colors ${
                      wdMethod === m
                        ? 'border-[#22c55e] bg-emerald-50 dark:bg-[#142823] text-[#10b981]'
                        : 'border-gray-200 dark:border-[#374151] bg-gray-50 dark:bg-[#0a0f1c] text-gray-500 dark:text-gray-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {wdMethod !== 'Crypto' && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] text-xs space-y-1">
                  <div className="text-gray-500">
                    {wdMethod === 'M-Pesa' ? 'M-Pesa Phone Number' : 'Linked Bank Account'}
                  </div>
                  <div className="font-mono font-bold">
                    {wdMethod === 'M-Pesa'
                      ? maskPhone(user.phone)
                      : user.bank_name && user.bank_account
                        ? `${user.bank_name} · ${maskAccountNumber(user.bank_account)}`
                        : 'Add bank details in Profile first'}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex flex-wrap justify-between gap-1 text-xs">
                  <span className="font-semibold">Amount ({isUsd ? 'USD' : 'KES'})</span>
                  <span className="font-mono text-[11px] sm:text-xs text-gray-500">
                    Min: {fmtCompact(settings.min_withdrawal_kes)} · Max:{' '}
                    {fmtCompact(settings.max_withdrawal_kes)}
                  </span>
                </div>
                <input
                  type="number"
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] font-mono text-base font-bold"
                />
                <div className="grid grid-cols-4 gap-2">
                  {quickWithdraw.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setWdAmount(String(v))}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                        Math.round(toLedgerKes(Number.parseFloat(wdAmount) || 0)) ===
                        Math.round(toLedgerKes(v))
                          ? 'border-[#22c55e] bg-[#22c55e] text-slate-950 font-bold'
                          : 'border-gray-200 dark:border-[#374151] hover:border-[#22c55e]'
                      }`}
                    >
                      {v.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {wdMsg && <p className="text-xs font-semibold text-[#22c55e]">{wdMsg}</p>}
              {wdError && <p className="text-xs font-semibold text-[#ef4444]">{wdError}</p>}

              {wdMethod === 'Crypto' ? (
                <CryptoWithdrawPanel
                  amountKes={Math.max(0, Number.parseFloat(wdAmount) || 0)}
                  currency={currency}
                  conversionRate={settings.conversion_rate}
                  minWithdrawalKes={settings.min_withdrawal_kes}
                  maxWithdrawalKes={settings.max_withdrawal_kes}
                  availableBalanceKes={user.balance_kes}
                  onRequestWithdrawal={({ coin, cryptoAmountStr, walletAddress }) => {
                    const amt = Math.round(toLedgerKes(Math.max(0, Number.parseFloat(wdAmount) || 0)));
                    const ok = onWithdraw(
                      amt,
                      `Crypto · ${coin.symbol} (${cryptoAmountStr} ${coin.symbol})`,
                      { reference: walletAddress }
                    );
                    if (ok) {
                      setWdError('');
                      setWdMsg(
                        'Payout is being processed and will be disbursed shortly.'
                      );
                    }
                    return ok;
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const amt = Math.round(toLedgerKes(Number.parseFloat(wdAmount) || 0));
                    setWdMsg('');
                    setWdError('');
                    if (amt < settings.min_withdrawal_kes || amt > settings.max_withdrawal_kes) {
                      setWdError(
                        `Withdrawal must be between ${fmtCompact(settings.min_withdrawal_kes)} and ${fmtCompact(settings.max_withdrawal_kes)}.`
                      );
                      return;
                    }
                    if (wdMethod === 'Bank' && (!user.bank_name || !user.bank_account)) {
                      setWdError('Please add your bank account details in Profile first.');
                      return;
                    }
                    const ok = onWithdraw(amt, wdMethod);
                    if (ok) {
                      setWdMsg('Payout is being processed and will be disbursed shortly.');
                    } else {
                      setWdError('Insufficient withdrawable balance.');
                    }
                  }}
                  className="w-full h-12 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-sm transition-colors"
                >
                  Request Withdrawal
                </button>
              )}
            </div>
          )}

          {route === '/dashboard/history' && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-lg sm:text-xl font-bold">Transaction History</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Your trades, deposits, withdrawals, and bonuses
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-gray-500">
                    Trades: <strong className="text-gray-900 dark:text-white">{realTrades}</strong>
                  </span>
                  <span className="text-gray-500">
                    Wins: <strong className="text-[#22c55e]">{wonTrades}</strong>
                  </span>
                </div>
              </div>

              <div className="flex gap-2 border-b border-gray-200 dark:border-[#1f2937] pb-2 overflow-x-auto scrollbar-none">
                {(['trades', 'deposits', 'withdrawals', 'bonuses'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setHistTab(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize whitespace-nowrap transition-colors ${
                      histTab === t
                        ? 'bg-[#22c55e] text-slate-950'
                        : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {histTab === 'trades' ? (
                trades.length === 0 ? (
                  <p className="text-sm text-gray-500 py-8 text-center">No trades placed yet.</p>
                ) : (
                  <div className="overflow-x-auto -mx-1 px-1">
                    <table className="w-full min-w-[460px] text-xs">
                      <thead className="text-gray-500 border-b border-gray-200 dark:border-[#1f2937]">
                        <tr>
                          <th className="text-left py-2 pr-2 whitespace-nowrap">Date</th>
                          <th className="text-left py-2 pr-2 whitespace-nowrap">Pair</th>
                          <th className="text-left py-2 pr-2 whitespace-nowrap">Dir</th>
                          <th className="text-right py-2 pr-2 whitespace-nowrap">Stake</th>
                          <th className="text-right py-2 pr-2 whitespace-nowrap">Payout</th>
                          <th className="text-right py-2 whitespace-nowrap">Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-[#1f2937]">
                        {trades.map((tr) => (
                          <tr key={tr.id}>
                            <td className="py-2.5 pr-2 font-mono text-gray-500 whitespace-nowrap">
                              {new Date(tr.createdAt).toLocaleTimeString()}
                            </td>
                            <td className="py-2.5 pr-2 font-semibold whitespace-nowrap">{tr.pairName}</td>
                            <td
                              className={`py-2.5 pr-2 font-bold uppercase whitespace-nowrap ${
                                tr.direction === 'buy' ? 'text-[#22c55e]' : 'text-[#ef4444]'
                              }`}
                            >
                              {tr.direction}
                            </td>
                            <td className="py-2.5 pr-2 text-right font-mono whitespace-nowrap">
                              {fmtMoney(tr.stakeKes)}
                            </td>
                            <td className="py-2.5 pr-2 text-right font-mono whitespace-nowrap">
                              {fmtMoney(tr.payoutKes)}
                            </td>
                            <td
                              className={`py-2.5 text-right font-bold uppercase whitespace-nowrap ${
                                tr.outcome === 'win'
                                  ? 'text-[#22c55e]'
                                  : tr.outcome === 'loss'
                                    ? 'text-[#ef4444]'
                                    : 'text-amber-400'
                              }`}
                            >
                              {tr.outcome}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                (() => {
                  const targetType =
                    histTab === 'deposits'
                      ? 'deposit'
                      : histTab === 'withdrawals'
                        ? 'withdrawal'
                        : 'bonus';
                  const filtered = transactions.filter((tx) => tx.type === targetType);
                  if (filtered.length === 0) {
                    return (
                      <p className="text-sm text-gray-500 py-8 text-center">
                        No {histTab} recorded yet.
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2">
                      {filtered.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold break-words">
                              {tx.method} ·{' '}
                              <span className="font-mono text-gray-500 break-all">
                                {tx.reference}
                              </span>
                            </div>
                            <div className="text-gray-500 font-mono">
                              {new Date(tx.createdAt).toLocaleString()}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono font-bold">{fmtMoney(tx.amountKes)}</div>
                            <div
                              className={`text-[10px] font-bold uppercase ${
                                tx.status === 'completed' ? 'text-[#22c55e]' : 'text-amber-400'
                              }`}
                            >
                              {tx.status}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {route === '/dashboard/referrals' && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-5">
              <div>
                <h1 className="text-lg sm:text-xl font-bold">Referrals</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Invite traders and earn multi-tier commissions on {settings.site_name}
                </p>
              </div>

              {/* Referral Earnings Wallet */}
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-[#11201b] border border-[#22c55e]/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-300">Referral Earnings</div>
                  <div className="text-xl font-mono font-black text-[#22c55e]">
                    {fmtMoney(user.referral_balance_kes)}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Min claim: {fmtCompact(settings.min_referral_withdrawal_kes)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const msg = onClaimReferral();
                    setRefClaimMsg(msg);
                    setTimeout(() => setRefClaimMsg(''), 3500);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-xs transition-colors"
                >
                  Claim to Balance
                </button>
              </div>
              {refClaimMsg && <p className="text-xs font-semibold text-[#22c55e]">{refClaimMsg}</p>}

              {/* Referral Link & Code */}
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500">Your Referral Link</div>
                    <div className="text-xs font-mono truncate mt-0.5">{referralUrl}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(referralUrl).catch(() => {});
                      setCopied('link');
                      setTimeout(() => setCopied(null), 2000);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#22c55e] text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0"
                  >
                    {copied === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied === 'link' ? 'Copied' : 'Copy Link'}
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-gray-500">Your Invite Code</div>
                    <div className="text-sm font-mono font-bold text-[#22c55e] mt-0.5">
                      {user.referral_code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(user.referral_code).catch(() => {});
                      setCopied('code');
                      setTimeout(() => setCopied(null), 2000);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#374151] text-xs font-bold flex items-center gap-1.5"
                  >
                    {copied === 'code' ? <Check className="w-3.5 h-3.5 text-[#22c55e]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied === 'code' ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                  <div className="text-xs text-gray-500">Level 1</div>
                  <div className="text-lg font-mono font-bold text-[#22c55e]">
                    {settings.referral_l1_percent}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                  <div className="text-xs text-gray-500">Level 2</div>
                  <div className="text-lg font-mono font-bold text-[#22c55e]">
                    {settings.referral_l2_percent}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
                  <div className="text-xs text-gray-500">Level 3</div>
                  <div className="text-lg font-mono font-bold text-[#22c55e]">
                    {settings.referral_l3_percent}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {route === '/dashboard/support' && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-5">
              <div>
                <h1 className="text-lg sm:text-xl font-bold">Support Center</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Need help? Open a ticket and our team will respond promptly
                </p>
              </div>

              <div className="space-y-3">
                <select
                  value={ticketCat}
                  onChange={(e) => setTicketCat(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                >
                  <option value="Deposits">Deposits</option>
                  <option value="Withdrawals">Withdrawals</option>
                  <option value="Trades">Trades</option>
                  <option value="Account">Account</option>
                  <option value="Other">Other</option>
                </select>

                <input
                  value={ticketSubj}
                  onChange={(e) => setTicketSubj(e.target.value)}
                  placeholder="Subject"
                  className="w-full h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                />

                <div>
                  <textarea
                    rows={4}
                    maxLength={2000}
                    value={ticketBody}
                    onChange={(e) => setTicketBody(e.target.value)}
                    placeholder="Describe your issue…"
                    className="w-full p-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm"
                  />
                  <div className="text-right text-[11px] font-mono text-gray-500">
                    {ticketBody.length} / 2000
                  </div>
                </div>

                {ticketSaved && (
                  <p className="text-xs text-[#22c55e] font-semibold">
                    Support ticket submitted! Our support desk will follow up shortly.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!ticketSubj.trim() || !ticketBody.trim()) return;
                    onCreateTicket(ticketCat, ticketSubj.trim(), ticketBody.trim());
                    setTicketSubj('');
                    setTicketBody('');
                    setTicketSaved(true);
                    setTimeout(() => setTicketSaved(false), 3000);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-xs transition-colors"
                >
                  Submit Ticket
                </button>
              </div>

              {tickets.length > 0 && (
                <div className="pt-4 border-t border-gray-200 dark:border-[#1f2937] space-y-2">
                  <h2 className="text-sm font-bold">My Support Tickets</h2>
                  {tickets.map((tk) => (
                    <div
                      key={tk.id}
                      className="p-3 rounded-xl bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937] text-xs flex justify-between items-start gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-bold">
                          [{tk.category}] {tk.subject}
                        </div>
                        <div className="text-gray-500 mt-0.5 break-words">{tk.message}</div>
                        <div className="text-[10px] font-mono text-gray-400 mt-1">
                          {new Date(tk.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-[#142622] text-[10px] font-bold uppercase text-[#22c55e] shrink-0">
                        {tk.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {route === '/dashboard/bonus' && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-lg sm:text-xl font-bold">Bonus Center</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Redeem promo codes and claim deposit match bonuses
                  </p>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-gray-500">Current Bonus Balance</div>
                  <div className="font-mono font-bold text-base sm:text-lg text-amber-400">
                    {fmtMoney(user.bonus_balance_kes)}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Enter promo code (e.g. WELCOME50, ELITE100)"
                  className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm uppercase font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = onRedeemPromo(promoCode.trim().toUpperCase());
                    setPromoMsg(res);
                  }}
                  className="px-4 h-10 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-xs shrink-0 transition-colors"
                >
                  Apply Code
                </button>
              </div>
              {promoMsg && <p className="text-xs font-semibold text-[#22c55e]">{promoMsg}</p>}

              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { pct: '50%', min: `${fmtCompact(300)}+`, desc: 'Starter deposit match' },
                  { pct: '100%', min: `${fmtCompact(1000)}+`, desc: 'Double your trading power' },
                  { pct: '200%', min: `${fmtCompact(5000)}+`, desc: 'Maximum VIP first-deposit boost' },
                ].map((tier) => (
                  <div
                    key={tier.pct}
                    className="p-4 rounded-xl bg-amber-50 dark:bg-[#1b170e] border border-amber-400/60 dark:border-[#6e541b] space-y-1"
                  >
                    <div className="text-lg font-black text-amber-600 dark:text-[#facc15]">
                      +{tier.pct}
                    </div>
                    <div className="text-xs font-bold">{tier.min}</div>
                    <p className="text-[11px] text-gray-600 dark:text-gray-400">{tier.desc}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/dashboard/deposit')}
                className="w-full h-11 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-slate-950 font-black text-sm transition-colors"
              >
                Claim Bonus via Deposit
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <div className="flex md:hidden h-13 shrink-0 border-t border-gray-200 dark:border-[#1f2937] bg-white dark:bg-[#111827] overflow-x-auto scrollbar-none pb-[env(safe-area-inset-bottom)]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`min-w-[68px] flex-1 flex flex-col items-center justify-center gap-0.5 px-2 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                active
                  ? 'text-[#22c55e] border-t-2 border-[#22c55e]'
                  : 'text-gray-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
