import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Ban,
  BarChart3,
  Check,
  CreditCard,
  Gift,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  TrendingUp,
  Users as UsersIcon,
  UsersRound,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { AdminData, AdminLedgerTxn, AdminUserAccount } from '../types/admin';
import { PromoCode, PublicSettings } from '../types/market';
import {
  deleteAdminUser,
  fetchEmailConfigStatus,
  fetchFcmConfigStatus,
  fetchPaymentCredsStatus,
  getAdminData,
  loginAdmin,
  logoutAdmin,
  setAdminData,
  recordLedgerTxn,
  savePaymentCreds,
  saveFcmConfig,
  saveEmailConfig,
  sendTestEmail,
  setLedgerTxnStatus,
  subscribeAdmin,
  testFcmConfig,
  updateAdminCredentials,
  updateAdminUser,
  fetchMpesaReceiptBalance,
  resetMpesaReceiptBalance,
  EmailConfigStatus,
  FcmConfigStatus,
  PaymentCredsStatus,
} from '../utils/adminStore';

export type AdminTab =
  | 'overview'
  | 'users'
  | 'txns'
  | 'referrals'
  | 'payments'
  | 'email'
  | 'settings'
  | 'account';

const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: UsersIcon },
  { id: 'txns', label: 'Transactions', icon: ArrowDownToLine },
  { id: 'referrals', label: 'Referrals', icon: UsersRound },
  { id: 'payments', label: 'Payment Methods', icon: CreditCard },
  { id: 'email', label: 'Email Notifications', icon: Mail },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'account', label: 'Admin Account', icon: KeyRound },
];

const fmt = (n: number) =>
  `KSh ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, string> = {
    completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
    active: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    banned: 'bg-red-500/15 text-red-400 border-red-500/30',
    suspended: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
        map[status] || 'bg-slate-500/15 text-slate-300 border-slate-500/30'
      }`}
    >
      {status}
    </span>
  );
};

const StatCard: React.FC<{
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
}> = ({ label, value, sub, icon: Icon, accent }) => (
  <div
    className={`rounded-xl border p-4 ${
      accent
        ? 'border-[#10b981]/40 bg-[#10b981]/[0.07]'
        : 'border-slate-800 bg-[#0d1526]'
    }`}
  >
    <div className="flex items-center justify-between gap-2 mb-2">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </span>
      <Icon className={`w-4 h-4 ${accent ? 'text-[#10b981]' : 'text-slate-500'}`} />
    </div>
    <div className="text-lg font-black font-mono text-white leading-none">{value}</div>
    {sub && <div className="text-[11px] text-slate-500 mt-1.5">{sub}</div>}
  </div>
);

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label?: string }> = ({
  checked,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
      checked ? 'bg-[#10b981]' : 'bg-slate-600'
    }`}
  >
    <span
      className={`inline-block h-4.5 w-4.5 h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
      }`}
    />
  </button>
);

const NumField: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  min?: number;
}> = ({ label, value, onChange, hint, min }) => (
  <label className="block">
    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">{label}</span>
    <input
      type="number"
      min={min ?? 0}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm font-mono font-bold text-white focus:outline-none focus:border-[#10b981]"
    />
    {hint && <span className="block mt-1 text-[10px] text-slate-500">{hint}</span>}
  </label>
);

const TextField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  placeholder?: string;
}> = ({ label, value, onChange, hint, placeholder }) => (
  <label className="block">
    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">{label}</span>
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#10b981]"
    />
    {hint && <span className="block mt-1 text-[10px] text-slate-500">{hint}</span>}
  </label>
);

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-5">
    <h3 className="text-sm font-black uppercase tracking-widest text-[#10b981] mb-4">{title}</h3>
    {children}
  </div>
);

interface AdminPanelProps {
  onCreditDeposit: (txn: AdminLedgerTxn) => void;
  onRejectWithdrawal: (txn: AdminLedgerTxn) => void;
  onExit: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onCreditDeposit,
  onRejectWithdrawal,
  onExit,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminData>(() => getAdminData());
  const [navOpen, setNavOpen] = useState(false);
  const [authed, setAuthed] = useState(() => {
    try {
      return sessionStorage.getItem('mp254_admin_session') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => subscribeAdmin((d) => setData(d)), []);

  // Keep the URL in sync with auth state: /admin/login on the login screen,
  // /admin once unlocked. Plain history API — the SPA rewrites serve the same
  // admin.html for both paths, so reloads work.
  useEffect(() => {
    const desired = authed ? '/admin' : '/admin/login';
    if (window.location.pathname.replace(/\/+$/, '') !== desired) {
      window.history.replaceState(null, '', desired);
    }
  }, [authed]);

  const patchSettings = (p: Partial<PublicSettings>) => {
    setAdminData((d) => ({ ...d, settings: { ...d.settings, ...p } }));
  };

  const lockConsole = () => {
    logoutAdmin();
    setAuthed(false);
  };

  const pendingTxns = data.txns.filter((x) => x.status === 'pending').length;

  // Shared sidebar nav content (desktop rail + mobile drawer)
  const renderNav = (onSelect?: () => void) => (
    <>
      <div className="relative px-4 py-4 border-b border-slate-800">
        <div className="flex items-center gap-2 text-[#10b981]">
          <ShieldCheck className="w-[18px] h-[18px]" />
          <span className="text-xs font-black uppercase tracking-widest">Admin Console</span>
        </div>
        <div className="text-[10px] text-slate-500 mt-1 font-mono">
          {data.users.length} users · {pendingTxns} pending
        </div>
        {onSelect && (
          <button
            type="button"
            onClick={onSelect}
            aria-label="Close menu"
            className="absolute right-2 top-2 p-1.5 rounded-md text-slate-500 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const pendingCount =
            t.id === 'txns' ? data.txns.filter((x) => x.status === 'pending').length : 0;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                onSelect?.();
              }}
              className={`w-full px-4 py-2.5 flex items-center gap-2.5 text-left text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#10b981]/10 text-[#10b981] border-r-2 border-[#10b981]'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{t.label}</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-black text-[9px] font-black leading-none">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-slate-800 space-y-1.5">
        <button
          type="button"
          onClick={onExit}
          className="w-full flex items-center justify-center gap-2 h-9 rounded-lg border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800 transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          View Terminal
        </button>
        <button
          type="button"
          onClick={lockConsole}
          className="w-full flex items-center justify-center gap-2 h-9 rounded-lg border border-red-500/40 text-red-400 text-xs font-bold hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Lock console
        </button>
      </div>
    </>
  );

  if (!authed) {
    return (
      <AdminLogin
        onSuccess={() => setAuthed(true)}
        adminUsername={data.admin.username}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden bg-[#0a0f1c] text-white relative">
      {/* Permanent sidebar (desktop) — all management lives here */}
      <aside className="w-52 shrink-0 border-r border-slate-800 bg-[#0c1220] flex-col hidden lg:flex">
        {renderNav()}
      </aside>

      {/* Mobile drawer sidebar */}
      {navOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setNavOpen(false)}>
          <aside
            className="absolute left-0 top-0 bottom-0 w-60 bg-[#0c1220] border-r border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNav(() => setNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {/* Mobile top bar with sidebar trigger */}
        <div className="lg:hidden sticky top-0 z-20 bg-[#0c1220] border-b border-slate-800 px-3 h-12 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open admin menu"
            className="p-2 -ml-1 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-[18px] h-[18px]" />
          </button>
          <span className="text-xs font-black uppercase tracking-widest text-[#10b981] flex-1">
            Admin Console
            {pendingTxns > 0 && (
              <span className="ml-2 px-1.5 py-0.5 rounded-full bg-amber-400 text-black text-[9px] font-black align-middle">
                {pendingTxns} pending
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to terminal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Globe className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 md:p-6 max-w-6xl mx-auto">
          {tab === 'overview' && <OverviewTab data={data} />}
          {tab === 'users' && <UsersTab />}
          {tab === 'txns' && (
            <TransactionsTab
              data={data}
              onCreditDeposit={onCreditDeposit}
              onRejectWithdrawal={onRejectWithdrawal}
            />
          )}
          {tab === 'referrals' && <ReferralsTab settings={data.settings} patch={patchSettings} />}
          {tab === 'payments' && <PaymentsTab settings={data.settings} patch={patchSettings} />}
          {tab === 'email' && <EmailTab />}
          {tab === 'settings' && <SettingsTab settings={data.settings} patch={patchSettings} />}
          {tab === 'account' && (
            <AccountTab
              admin={data.admin}
              onSave={(c) => updateAdminCredentials(c)}
            />
          )}
        </div>
      </main>
    </div>
  );
};

/* ──────────────────── Login gate ──────────────────── */
const AdminLogin: React.FC<{ onSuccess: () => void; adminUsername: string; onExit: () => void }> = ({
  onSuccess,
  adminUsername,
  onExit,
}) => {
  const [username, setUsername] = useState(adminUsername);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  return (
    <div className="flex-1 min-h-0 flex items-center justify-center bg-[#0a0f1c] p-4 text-white">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-[#0d1526] p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#10b981]/15 border border-[#10b981]/40 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-[#10b981]" />
          </div>
          <h1 className="text-xl font-black tracking-tight">Admin Console</h1>
          <p className="text-xs text-slate-500 mt-1">
            Restricted area — authenticate to manage the platform
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError('');
            if (await loginAdmin(username, password)) {
              onSuccess();
            } else {
              setError('Invalid admin credentials.');
            }
          }}
          className="space-y-3.5"
        >
          <label className="block">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              Username
            </span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full h-11 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm focus:outline-none focus:border-[#10b981]"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              Password
            </span>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full h-11 pl-9 pr-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm focus:outline-none focus:border-[#10b981]"
              />
            </div>
          </label>

          {error && <p className="text-xs text-red-400 font-semibold">{error}</p>}

          <button
            type="submit"
            className="w-full h-11 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-black text-sm transition-colors"
          >
            Unlock Console
          </button>
          <p className="text-center text-[10px] text-slate-600 font-mono">
            Default: admin / admin123 (change in Admin Account tab)
          </p>
          <button
            type="button"
            onClick={onExit}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-white transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            Back to trading terminal
          </button>
        </form>
      </div>
    </div>
  );
};

/* ──────────────────── Overview ──────────────────── */
const OverviewTab: React.FC<{ data: AdminData }> = ({ data }) => {
  const stats = useMemo(() => {
    const users = data.users;
    const txns = data.txns;
    const sum = (t: AdminLedgerTxn[]) => t.reduce((a, x) => a + x.amountKes, 0);
    const deposits = txns.filter((t) => t.type === 'deposit' && t.status === 'completed');
    const withdrawals = txns.filter((t) => t.type === 'withdrawal' && t.status === 'completed');
    const pendingDeposits = txns.filter((t) => t.type === 'deposit' && t.status === 'pending');
    const pendingWithdrawals = txns.filter((t) => t.type === 'withdrawal' && t.status === 'pending');
    return {
      users: users.length,
      banned: users.filter((u) => u.status === 'banned').length,
      suspended: users.filter((u) => u.status === 'suspended').length,
      balance: users.reduce((a, u) => a + u.balance_kes + u.bonus_balance_kes, 0),
      totalDeposits: sum(deposits),
      totalWithdrawals: sum(withdrawals),
      pendingDeposits,
      pendingWithdrawals,
      bonusPaid: txns
        .filter((t) => t.status === 'completed')
        .reduce((a, t) => a + t.bonusKes, 0),
      recent: txns.slice(0, 8),
    };
  }, [data]);

  const payout = data.settings;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">Platform Overview</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Live snapshot of {payout.site_name} operations
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Users"
          value={String(stats.users)}
          sub={`${stats.banned} banned${stats.suspended ? ` · ${stats.suspended} suspended` : ''}`}
          icon={UsersIcon}
          accent
        />
        <StatCard label="Real Balance Held" value={fmt(stats.balance)} sub="All user wallets" icon={Wallet} />
        <StatCard
          label="Pending Deposits"
          value={String(stats.pendingDeposits.length)}
          sub={fmt(stats.pendingDeposits.reduce((a, t) => a + t.amountKes, 0))}
          icon={ArrowDownToLine}
        />
        <StatCard
          label="Pending Withdrawals"
          value={String(stats.pendingWithdrawals.length)}
          sub={fmt(stats.pendingWithdrawals.reduce((a, t) => a + t.amountKes, 0))}
          icon={ArrowUpFromLine}
        />
        <StatCard label="Completed Deposits" value={fmt(stats.totalDeposits)} icon={ArrowDownToLine} />
        <StatCard label="Completed Withdrawals" value={fmt(stats.totalWithdrawals)} icon={ArrowUpFromLine} />
        <StatCard label="Bonus Credited" value={fmt(stats.bonusPaid)} icon={Gift} />
        <StatCard
          label="Deposit Bonus"
          value={payout.deposit_bonus_enabled ? `${payout.deposit_bonus_percent}%` : 'Disabled'}
          sub={`Welcome: ${payout.welcome_bonus_enabled ? `${payout.welcome_bonus_percent}%` : 'off'}`}
          icon={TrendingUp}
        />
      </div>

      <SectionCard title="Recent Activity">
        <div className="divide-y divide-slate-800/70">
          {stats.recent.map((t) => (
            <div key={t.id} className="flex items-center gap-3 py-2.5">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  t.type === 'deposit'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : t.type === 'withdrawal'
                      ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-violet-500/10 text-violet-400'
                }`}
              >
                {t.type === 'deposit' ? (
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                ) : t.type === 'withdrawal' ? (
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                ) : (
                  <Gift className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">
                  {t.username} · <span className="text-slate-400 font-medium">{t.method}</span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono">{fmtDate(t.createdAt)}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-mono font-bold">{fmt(t.amountKes)}</div>
                <StatusBadge status={t.status} />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

/* ──────────────────── Users ──────────────────── */
interface EditUserState {
  user: AdminUserAccount;
  balance: string;
  bonus: string;
  referral: string;
  demo: string;
  winrate: string;
  autoWithdraw: boolean;
}

interface AdjustState {
  user: AdminUserAccount;
  wallet: 'balance_kes' | 'bonus_balance_kes' | 'referral_balance_kes' | 'demo_balance_usd';
  mode: 'add' | 'deduct';
  amount: string;
  reason: string;
}

const WALLETS: { key: AdjustState['wallet']; label: string }[] = [
  { key: 'balance_kes', label: 'Main (KSh)' },
  { key: 'bonus_balance_kes', label: 'Bonus (KSh)' },
  { key: 'referral_balance_kes', label: 'Referral (KSh)' },
  { key: 'demo_balance_usd', label: 'Demo (USD)' },
];

const UsersTab: React.FC = () => {
  const [data, setData] = useState<AdminData>(() => getAdminData());
  useEffect(() => subscribeAdmin((d) => setData(d)), []);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<EditUserState | null>(null);
  const [adjusting, setAdjusting] = useState<AdjustState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUserAccount | null>(null);
  // Receipt-only "New M-PESA balance" (does not touch any account balance)
  const [receiptBalance, setReceiptBalance] = useState<number | null>(null);
  const [receiptStart, setReceiptStart] = useState('0');
  const [receiptMsg, setReceiptMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [receiptBusy, setReceiptBusy] = useState(false);

  const users = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        u.referral_code.toLowerCase().includes(q)
    );
  }, [data.users, query]);

  /** Load the receipt figure whenever a different user is opened for editing. */
  useEffect(() => {
    const id = editing?.user.id;
    setReceiptMsg(null);
    setReceiptStart('0');
    setReceiptBalance(null);
    if (!id) return;
    let cancelled = false;
    void fetchMpesaReceiptBalance(id).then((v) => {
      if (!cancelled) setReceiptBalance(typeof v === 'number' ? v : null);
    });
    return () => {
      cancelled = true;
    };
  }, [editing?.user.id]);

  const resetReceiptBalance = async () => {
    if (!editing) return;
    const start = Math.max(0, Number(receiptStart) || 0);
    setReceiptBusy(true);
    setReceiptMsg(null);
    const next = await resetMpesaReceiptBalance(editing.user.id, Math.round(start));
    setReceiptBusy(false);
    if (next === null) {
      setReceiptMsg({ ok: false, text: 'Reset failed — check the server connection and retry.' });
      return;
    }
    setReceiptBalance(next);
    setEditing({ ...editing, user: { ...editing.user, mpesa_balance_kes: next } });
    setReceiptMsg({
      ok: true,
      text: `Receipt balance reset. The next payout receipt will read "New M-PESA balance is Ksh${next.toLocaleString()}".`,
    });
  };

  const saveEdit = () => {
    if (!editing) return;
    const wr = editing.winrate.trim();
    updateAdminUser(editing.user.id, {
      balance_kes: Math.max(0, Number(editing.balance) || 0),
      bonus_balance_kes: Math.max(0, Number(editing.bonus) || 0),
      referral_balance_kes: Math.max(0, Number(editing.referral) || 0),
      demo_balance_usd: Math.max(0, Number(editing.demo) || 0),
      win_rate_override:
        wr === '' ? null : Math.max(0, Math.min(100, Number(wr) || 0)),
      auto_withdraw: editing.autoWithdraw,
    });
    setEditing(null);
  };

  const applyAdjustment = () => {
    if (!adjusting) return;
    const amt = Math.abs(Number(adjusting.amount) || 0);
    if (!amt || !Number.isFinite(amt)) return;
    const field = adjusting.wallet;
    const delta = adjusting.mode === 'deduct' ? -amt : amt;
    const current = adjusting.user[field] as number;
    updateAdminUser(adjusting.user.id, {
      [field]: Math.max(0, current + delta),
    } as Partial<AdminUserAccount>);
    const walletLabel = WALLETS.find((w) => w.key === adjusting.wallet)?.label || field;
    recordLedgerTxn({
      id: `adj-${Date.now()}`,
      userId: adjusting.user.id,
      username: adjusting.user.username,
      type: 'adjustment',
      method: `Admin ${adjusting.mode === 'add' ? 'Credit' : 'Debit'} · ${walletLabel}`,
      amountKes: delta,
      bonusKes: 0,
      status: 'completed',
      reference: adjusting.reason.trim()
        ? `NOTE:${adjusting.reason.trim().slice(0, 14).toUpperCase()}`
        : adjusting.mode === 'add'
          ? 'CREDIT'
          : 'DEBIT',
    });
    setAdjusting(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-black tracking-tight">User Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">{data.users.length} registered accounts</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, phone, code…"
            className="h-10 w-64 pl-9 pr-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-xs text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0d1526] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase tracking-widest text-slate-500 bg-[#0a0f1c]">
                <th className="px-4 py-3 font-bold">User</th>
                <th className="px-3 py-3 font-bold">Main</th>
                <th className="px-3 py-3 font-bold">Bonus</th>
                <th className="px-3 py-3 font-bold">Referral</th>
                <th className="px-3 py-3 font-bold">Status</th>
                <th className="px-3 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#22c55e] text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate max-w-[140px]">{u.username}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[170px]">
                          {u.phone} · {u.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs font-mono font-bold text-white">
                    {fmt(u.balance_kes)}
                  </td>
                  <td className="px-3 py-3 text-xs font-mono text-violet-300">
                    {fmt(u.bonus_balance_kes)}
                  </td>
                  <td className="px-3 py-3 text-xs font-mono text-sky-300">
                    {fmt(u.referral_balance_kes)}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={u.status} />
                      {u.auto_withdraw && (
                        <span
                          title="Auto-withdraw privilege: payouts send instantly and alert the Messages app"
                          className="px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[9px] font-black tracking-wider"
                        >
                          AUTO WD
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        title="Edit balances & win rate"
                        onClick={() =>
                          setEditing({
                            user: u,
                            balance: String(u.balance_kes),
                            bonus: String(u.bonus_balance_kes),
                            referral: String(u.referral_balance_kes),
                            demo: String(u.demo_balance_usd),
                            winrate:
                              u.win_rate_override === null || u.win_rate_override === undefined
                                ? ''
                                : String(u.win_rate_override),
                            autoWithdraw: Boolean(u.auto_withdraw),
                          })
                        }
                        className="p-1.5 rounded-md text-slate-400 hover:text-[#10b981] hover:bg-[#10b981]/10 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Add / deduct balance"
                        onClick={() =>
                          setAdjusting({
                            user: u,
                            wallet: 'balance_kes',
                            mode: 'add',
                            amount: '',
                            reason: '',
                          })
                        }
                        className="p-1.5 rounded-md text-slate-400 hover:text-violet-300 hover:bg-violet-500/10 transition-colors"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                      </button>
                      {u.status === 'banned' ? (
                        <button
                          type="button"
                          title="Reactivate user"
                          onClick={() => updateAdminUser(u.id, { status: 'active' })}
                          className="p-1.5 rounded-md text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title={u.status === 'suspended' ? 'Reactivate user' : 'Suspend user'}
                          onClick={() =>
                            updateAdminUser(u.id, {
                              status: u.status === 'suspended' ? 'active' : 'suspended',
                            })
                          }
                          className={`p-1.5 rounded-md transition-colors ${
                            u.status === 'suspended'
                              ? 'text-emerald-400 hover:bg-emerald-500/10'
                              : 'text-amber-400 hover:bg-amber-500/10'
                          }`}
                        >
                          {u.status === 'suspended' ? (
                            <UserCheck className="w-3.5 h-3.5" />
                          ) : (
                            <UserX className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        title={u.status === 'active' ? 'Ban user' : 'Unban user'}
                        onClick={() =>
                          updateAdminUser(u.id, {
                            status: u.status === 'banned' ? 'active' : 'banned',
                          })
                        }
                        className={`p-1.5 rounded-md transition-colors ${
                          u.status === 'banned'
                            ? 'text-emerald-400 hover:bg-emerald-500/10'
                            : 'text-red-400 hover:bg-red-500/10'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title={
                          u.auto_withdraw
                            ? 'Revoke auto-withdraw privilege'
                            : 'Grant auto-withdraw privilege (instant payouts + Messages-app alerts)'
                        }
                        onClick={() => updateAdminUser(u.id, { auto_withdraw: !u.auto_withdraw })}
                        className={`p-1.5 rounded-md transition-colors ${
                          u.auto_withdraw
                            ? 'text-amber-300 bg-amber-400/15 hover:bg-amber-400/25'
                            : 'text-slate-400 hover:text-amber-300 hover:bg-amber-400/10'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete user"
                        onClick={() => setConfirmDelete(u)}
                        className="p-1.5 rounded-md text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    No users match “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <Modal title={`Edit · ${editing.user.username}`} onClose={() => setEditing(null)}>
          <div className="grid grid-cols-2 gap-3">
            <NumField
              label="Main balance (KSh)"
              value={Number(editing.balance)}
              onChange={(v) => setEditing({ ...editing, balance: String(v) })}
            />
            <NumField
              label="Bonus balance (KSh)"
              value={Number(editing.bonus)}
              onChange={(v) => setEditing({ ...editing, bonus: String(v) })}
            />
            <NumField
              label="Referral balance (KSh)"
              value={Number(editing.referral)}
              onChange={(v) => setEditing({ ...editing, referral: String(v) })}
            />
            <NumField
              label="Demo balance (USD)"
              value={Number(editing.demo)}
              onChange={(v) => setEditing({ ...editing, demo: String(v) })}
            />
          </div>
          <label className="block mt-3">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              Win rate override (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={editing.winrate}
              onChange={(e) => setEditing({ ...editing, winrate: e.target.value })}
              placeholder="Fair — no override"
              className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm font-mono font-bold text-white focus:outline-none focus:border-[#10b981]"
            />
            <span className="block mt-1 text-[10px] text-slate-500">
              0–100. Forces the share of trades this user wins; leave blank for fair random
              outcomes.
            </span>
          </label>
          <label className="flex items-center justify-between gap-3 mt-3 rounded-lg bg-[#0a0f1c] border border-slate-700 px-3 py-2.5 cursor-pointer">
            <span>
              <span className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Auto-withdraw privilege
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                Payouts send instantly (no review) and alert the Messages app — MPESA / Crypto
                threads.
              </span>
            </span>
            <input
              type="checkbox"
              checked={Boolean(editing.autoWithdraw)}
              onChange={(e) => setEditing({ ...editing, autoWithdraw: e.target.checked })}
              className="w-4 h-4 accent-[#10b981] shrink-0"
            />
          </label>
          {/* Receipt-only control: the "New M-PESA balance" line on payout SMS.
              It never touches the trader's wallet, bonus or referral balances. */}
          <div className="mt-3 rounded-lg border border-slate-700 bg-[#0a0f1c] p-3 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  M-PESA receipt balance
                </span>
                <span className="block text-[10px] text-slate-500 mt-0.5">
                  The “New M-PESA balance” printed on payout SMS receipts. It grows with every
                  payout. Resetting restarts it — account balances are untouched.
                </span>
              </div>
              <span className="shrink-0 text-xs font-mono font-bold text-[#10b981] mt-0.5">
                {receiptBalance === null ? '—' : `Ksh ${receiptBalance.toLocaleString()}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={receiptStart}
                onChange={(e) => setReceiptStart(e.target.value)}
                placeholder="0"
                title="Starting figure for the next receipt"
                className="w-24 h-9 px-2 rounded-lg bg-[#111827] border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-[#10b981]"
              />
              <button
                type="button"
                disabled={receiptBusy}
                onClick={() => void resetReceiptBalance()}
                className="h-9 px-3 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-300 text-xs font-black transition-colors hover:bg-amber-500/20 disabled:opacity-50"
              >
                {receiptBusy ? 'Resetting…' : 'Reset receipt balance'}
              </button>
            </div>
            {receiptMsg && (
              <p
                className={`text-[11px] font-semibold ${
                  receiptMsg.ok ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {receiptMsg.text}
              </p>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={saveEdit}
              className="flex-1 h-10 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-black text-xs transition-colors"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 px-4 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {/* Add/deduct balance modal */}
      {adjusting && (
        <Modal
          title={`${adjusting.mode === 'add' ? 'Add' : 'Deduct'} balance · ${adjusting.user.username}`}
          onClose={() => setAdjusting(null)}
        >
          <div className="space-y-3">
            <div className="flex gap-2">
              {(['add', 'deduct'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAdjusting({ ...adjusting, mode: m })}
                  className={`flex-1 h-9 rounded-lg text-xs font-black transition-colors ${
                    adjusting.mode === m
                      ? m === 'add'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                        : 'bg-red-500/15 text-red-400 border border-red-500/40'
                      : 'border border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {m === 'add' ? '+ Add' : '− Deduct'}
                </button>
              ))}
            </div>

            <div>
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Wallet
              </span>
              <div className="grid grid-cols-2 gap-1.5 mt-1">
                {WALLETS.map((w) => (
                  <button
                    key={w.key}
                    type="button"
                    onClick={() => setAdjusting({ ...adjusting, wallet: w.key })}
                    className={`h-9 rounded-lg text-[11px] font-bold border transition-colors ${
                      adjusting.wallet === w.key
                        ? 'bg-[#10b981]/15 text-[#10b981] border-[#10b981]/50'
                        : 'border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 text-[10px] font-mono text-slate-500">
                Current:{' '}
                {adjusting.wallet === 'demo_balance_usd'
                  ? `$${(adjusting.user.demo_balance_usd || 0).toLocaleString()}`
                  : fmt(adjusting.user[adjusting.wallet] as number)}
              </div>
            </div>

            <NumField
              label={adjusting.wallet === 'demo_balance_usd' ? 'Amount (USD)' : 'Amount (KSh)'}
              value={Number(adjusting.amount) || 0}
              onChange={(v) => setAdjusting({ ...adjusting, amount: String(v) })}
            />
            <TextField
              label="Reason (optional)"
              value={adjusting.reason}
              onChange={(v) => setAdjusting({ ...adjusting, reason: v })}
              hint="Logged in the ledger reference"
            />
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={applyAdjustment}
              className={`flex-1 h-10 rounded-lg font-black text-xs transition-colors ${
                adjusting.mode === 'add'
                  ? 'bg-[#10b981] hover:bg-[#059669] text-black'
                  : 'bg-red-500 hover:bg-red-600 text-white'
              }`}
            >
              {adjusting.mode === 'add' ? 'Credit balance' : 'Deduct balance'}
            </button>
            <button
              type="button"
              onClick={() => setAdjusting(null)}
              className="h-10 px-4 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <Modal title="Delete user" onClose={() => setConfirmDelete(null)}>
          <p className="text-xs text-slate-300 leading-relaxed">
            Permanently delete <b>{confirmDelete.username}</b> and all of their ledger
            transactions? This cannot be undone.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                deleteAdminUser(confirmDelete.id);
                setConfirmDelete(null);
              }}
              className="flex-1 h-10 rounded-lg bg-red-500 hover:bg-red-600 text-white font-black text-xs transition-colors"
            >
              Delete permanently
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="h-10 px-4 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

/* ──────────────────── Transactions ──────────────────── */
const TransactionsTab: React.FC<{
  data: AdminData;
  onCreditDeposit: (txn: AdminLedgerTxn) => void;
  onRejectWithdrawal: (txn: AdminLedgerTxn) => void;
}> = ({ data, onCreditDeposit, onRejectWithdrawal }) => {
  const [typeFilter, setTypeFilter] = useState<'all' | AdminLedgerTxn['type']>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminLedgerTxn['status']>('all');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.txns.filter(
      (t) =>
        (typeFilter === 'all' || t.type === typeFilter) &&
        (statusFilter === 'all' || t.status === statusFilter) &&
        (!q ||
          t.username.toLowerCase().includes(q) ||
          t.reference.toLowerCase().includes(q) ||
          String(t.amountKes).includes(q))
    );
  }, [data.txns, typeFilter, statusFilter, query]);

  const approve = (t: AdminLedgerTxn) => {
    if (t.type === 'deposit') {
      onCreditDeposit(t); // credits wallet in the session/registry and marks ledger completed
    } else if (t.type === 'withdrawal') {
      setLedgerTxnStatus(t.id, 'completed', 'Paid out');
    } else {
      setLedgerTxnStatus(t.id, 'completed');
    }
  };

  const reject = (t: AdminLedgerTxn) => {
    if (t.type === 'withdrawal') {
      onRejectWithdrawal(t); // refunds balance + marks ledger rejected
    } else {
      setLedgerTxnStatus(t.id, 'rejected', 'Declined by admin');
    }
  };

  const FilterBtn: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
    active,
    onClick,
    children,
  }) => (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-colors whitespace-nowrap ${
        active
          ? 'bg-[#10b981] text-black border-[#10b981]'
          : 'border-slate-700 text-slate-300 hover:border-slate-500'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-black tracking-tight">Transactions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve deposits · process or decline withdrawals
          </p>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search user, ref, amount…"
            className="h-9 w-56 pl-8 pr-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-xs text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {(['all', 'deposit', 'withdrawal', 'bonus', 'adjustment'] as const).map((v) => (
          <FilterBtn key={v} active={typeFilter === v} onClick={() => setTypeFilter(v)}>
            {v === 'all' ? 'All types' : v}
          </FilterBtn>
        ))}
        <span className="w-px bg-slate-800 mx-1" />
        {(['all', 'pending', 'completed', 'rejected'] as const).map((v) => (
          <FilterBtn key={v} active={statusFilter === v} onClick={() => setStatusFilter(v)}>
            {v === 'all' ? 'All statuses' : v}
          </FilterBtn>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0d1526] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase tracking-widest text-slate-500 bg-[#0a0f1c]">
                <th className="px-4 py-3 font-bold">User</th>
                <th className="px-3 py-3 font-bold">Type</th>
                <th className="px-3 py-3 font-bold">Method</th>
                <th className="px-3 py-3 font-bold">Amount</th>
                <th className="px-3 py-3 font-bold">Reference</th>
                <th className="px-3 py-3 font-bold">Date</th>
                <th className="px-3 py-3 font-bold">Status</th>
                <th className="px-3 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((t) => (
                <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-xs font-bold">{t.username}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        t.type === 'deposit'
                          ? 'text-emerald-400'
                          : t.type === 'withdrawal'
                            ? 'text-amber-400'
                            : 'text-violet-300'
                      }`}
                    >
                      {t.type}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-300">{t.method}</td>
                  <td className="px-3 py-3 text-xs font-mono font-bold whitespace-nowrap">
                    {fmt(t.amountKes)}
                    {t.bonusKes > 0 && (
                      <span className="text-violet-300 text-[10px] ml-1">+{fmt(t.bonusKes)} bonus</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-[10px] font-mono text-slate-400">{t.reference}</td>
                  <td className="px-3 py-3 text-[10px] text-slate-500 font-mono whitespace-nowrap">
                    {fmtDate(t.createdAt)}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {t.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => approve(t)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold hover:bg-emerald-500/25 transition-colors"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reject(t)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-500/10 text-red-400 border border-red-500/30 text-[10px] font-bold hover:bg-red-500/20 transition-colors"
                          >
                            <X className="w-3 h-3" /> Reject
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-600">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                    No transactions match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ──────────────────── Referrals ──────────────────── */
const ReferralsTab: React.FC<{
  settings: PublicSettings;
  patch: (p: Partial<PublicSettings>) => void;
}> = ({ settings, patch }) => (
  <div className="space-y-5">
    <div>
      <h1 className="text-xl font-black tracking-tight">Referral Program</h1>
      <p className="text-xs text-slate-500 mt-0.5">
        Multi-level commission structure credited on referred deposits
      </p>
    </div>

    <SectionCard title="Program">
      <div className="flex items-center justify-between py-1">
        <div>
          <div className="text-sm font-bold">Enable referral program</div>
          <div className="text-[11px] text-slate-500">
            Shows the Referrals page & referral UI to traders
          </div>
        </div>
        <Toggle
          checked={settings.referral_enabled}
          onChange={(v) => patch({ referral_enabled: v })}
        />
      </div>
    </SectionCard>

    <SectionCard title="Commission Tiers (% of referred deposit)">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <NumField
          label="Level 1 %"
          value={settings.referral_l1_percent}
          onChange={(v) => patch({ referral_l1_percent: Math.max(0, Math.min(100, v)) })}
          hint="Direct referrals"
        />
        <NumField
          label="Level 2 %"
          value={settings.referral_l2_percent}
          onChange={(v) => patch({ referral_l2_percent: Math.max(0, Math.min(100, v)) })}
          hint="Second tier"
        />
        <NumField
          label="Level 3 %"
          value={settings.referral_l3_percent}
          onChange={(v) => patch({ referral_l3_percent: Math.max(0, Math.min(100, v)) })}
          hint="Third tier"
        />
      </div>
    </SectionCard>

    <SectionCard title="Payout Rules">
      <div className="max-w-xs">
        <NumField
          label="Min referral claim (KSh)"
          value={settings.min_referral_withdrawal_kes}
          onChange={(v) => patch({ min_referral_withdrawal_kes: Math.max(0, v) })}
          hint="Minimum balance a user must reach to claim referral earnings"
        />
      </div>
    </SectionCard>
  </div>
);

/* ──────────────────── Payment Methods ──────────────────── */
/* ──────────────────── Payment Methods ──────────────────── */

const SecretField: React.FC<{
  label: string;
  masked: string | null;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, masked, value, onChange, placeholder }) => (
  <label className="block">
    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">{label}</span>
    <input
      type="password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={masked ? `Configured (${masked}) — leave blank to keep` : placeholder || 'Not set'}
      autoComplete="off"
      className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-[#10b981]"
    />
  </label>
);

const FcmSection: React.FC = () => {
  const [status, setStatus] = useState<FcmConfigStatus | 'expired' | null>(null);
  const [json, setJson] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetchFcmConfigStatus().then((s) => {
      if (s === 'expired') setStatus('expired');
      else setStatus(s);
    });
  }, []);

  if (status === 'expired') {
    return (
      <SectionCard title="Messages App Push (Firebase FCM)">
        <p className="text-xs text-amber-400 font-semibold">
          Admin session expired (the server was restarted). Lock the console and unlock again to
          manage push credentials.
        </p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Messages App Push (Firebase FCM)">
      <p className="text-[11px] text-slate-500 mb-4">
        Upload your Firebase service-account key so withdrawal receipts push instantly to the
        Messages app (MPESA / Crypto threads) even when it is closed. The key is stored server-side
        and never sent back to the browser — leave the box empty and save to remove.
      </p>
      <div className="rounded-lg border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Service account key</span>
          {status ? (
            <StatusBadge status={status.configured ? 'active' : 'pending'} />
          ) : (
            <span className="text-[10px] text-slate-500">Loading…</span>
          )}
        </div>
        {status && typeof status === 'object' && status.configured && (
          <p className="text-[11px] text-slate-400 font-mono">
            Project: {status.projectId || '?'} · {status.clientEmail || 'service account loaded'}
          </p>
        )}
        <label className="block">
          <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
            Upload / replace key
          </span>
          <textarea
            value={json}
            onChange={(e) => setJson(e.target.value)}
            rows={5}
            placeholder="Paste the service-account JSON here (or its base64)…"
            className="mt-1 w-full p-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-[#10b981] resize-y"
          />
          <input
            type="file"
            accept="application/json,.json"
            className="mt-2 block text-[11px] text-slate-400 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#10b981] file:text-black file:font-bold file:text-[11px] cursor-pointer"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => setJson(String(reader.result || ''));
              reader.readAsText(file);
              e.target.value = '';
            }}
          />
        </label>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMsg(null);
              const r = await saveFcmConfig(json.trim() === '' ? null : json.trim());
              setBusy(false);
              if (r.ok) {
                setStatus(r.status || null);
                setJson('');
                setMsg({ ok: true, text: 'Saved — instant push is live.' });
              } else {
                setMsg({ ok: false, text: r.error || 'Save failed.' });
              }
            }}
            className="h-10 px-5 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-black text-xs transition-colors disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save key'}
          </button>
          <button
            type="button"
            disabled={busy || !status || (typeof status === 'object' && !status.configured)}
            onClick={async () => {
              setBusy(true);
              setMsg(null);
              const r = await testFcmConfig();
              setBusy(false);
              setMsg(
                r.ok
                  ? { ok: true, text: `Credentials verified for project ${r.projectId || '?'}.` }
                  : { ok: false, text: r.error || 'Verification failed.' }
              );
            }}
            className="h-10 px-5 rounded-lg border border-[#10b981] text-[#10b981] hover:bg-[#10b981]/10 font-black text-xs transition-colors disabled:opacity-50"
          >
            Test credentials
          </button>
          {status && typeof status === 'object' && status.configured && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setMsg(null);
                const r = await saveFcmConfig(null);
                setBusy(false);
                if (r.ok) {
                  setStatus(r.status || null);
                  setMsg({ ok: true, text: 'Key removed — falling back to polling delivery.' });
                } else {
                  setMsg({ ok: false, text: r.error || 'Remove failed.' });
                }
              }}
              className="h-10 px-4 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Remove key
            </button>
          )}
        </div>
        {msg && (
          <p className={`text-xs font-bold ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {msg.text}
          </p>
        )}
      </div>
    </SectionCard>
  );
};

const PaymentCredsSection: React.FC = () => {
  const [status, setStatus] = useState<PaymentCredsStatus | 'expired' | null>(null);
  const [mp, setMp] = useState({
    env: 'sandbox' as 'sandbox' | 'production',
    consumerKey: '',
    consumerSecret: '',
    passkey: '',
    shortcodePaybill: '',
    shortcodeBuygoods: '',
    callbackUrl: '',
  });
  const [np, setNp] = useState({ apiKey: '', baseUrl: '', ipnCallbackUrl: '' });
  const [sh, setSh] = useState({
    accountId: '',
    secretKey: '',
    webhookSecret: '',
    callbackUrl: '',
  });
  const [provider, setProvider] = useState<'auto' | 'daraja' | 'stackhero'>('auto');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchPaymentCredsStatus().then((s) => {
      if (s === 'expired') {
        setStatus('expired');
        return;
      }
      if (s) {
        setStatus(s);
        setMp((p) => ({
          ...p,
          env: s.daraja.env,
          shortcodePaybill: s.daraja.shortcodePaybill,
          shortcodeBuygoods: s.daraja.shortcodeBuygoods,
          callbackUrl: s.daraja.callbackUrl,
        }));
        setNp((p) => ({
          ...p,
          baseUrl: s.nowpayments.baseUrl,
          ipnCallbackUrl: s.nowpayments.ipnCallbackUrl,
        }));
        setSh((p) => ({
          ...p,
          accountId: s.stackhero.accountId,
          callbackUrl: s.stackhero.callbackUrl,
        }));
        setProvider(s.stkProvider || 'auto');
      }
    });
  }, []);

  if (status === 'expired') {
    return (
      <SectionCard title="Gateway Credentials (server-side)">
        <p className="text-xs text-amber-400 font-semibold">
          Admin session expired (the server was restarted). Lock the console and unlock again to
          manage credentials.
        </p>
      </SectionCard>
    );
  }

  if (!status) {
    return (
      <SectionCard title="Gateway Credentials (server-side)">
        <p className="text-xs text-slate-500">Loading credential status…</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Gateway Credentials (server-side)">
      <p className="text-[11px] text-slate-500 mb-4">
        Stored in the database and used by the payment server. Secrets are masked — leave a field
        blank to keep its current value. Environment variables are used as fallback for unset
        fields.
      </p>

      <div className="rounded-lg border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Active STK Push provider</span>
          <StatusBadge
            status={
              provider === 'daraja'
                ? status.daraja.configured
                  ? 'active'
                  : 'pending'
                : provider === 'stackhero'
                  ? status.stackhero.configured
                    ? 'active'
                    : 'pending'
                  : status.daraja.configured || status.stackhero.configured
                    ? 'active'
                    : 'pending'
            }
          />
        </div>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as 'auto' | 'daraja' | 'stackhero')}
          className="w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#10b981]"
        >
          <option value="auto">Auto — prefer StackHero when configured</option>
          <option value="daraja">Safaricom Daraja only</option>
          <option value="stackhero">StackHero only</option>
        </select>
        <p className="text-[11px] text-slate-500">
          Deposits always run through the same MPESA STK flow on the frontend — this only switches
          which gateway sends the push and receives the confirmation.
        </p>
      </div>

      <div className="rounded-lg border border-slate-800 p-4 space-y-3 mt-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">StackHero (M-Pesa STK Push)</span>
          <StatusBadge status={status.stackhero.configured ? 'active' : 'pending'} />
        </div>
        <p className="text-[11px] text-slate-500">
          Credentials of a linked till/paybill/bank from the StackHero merchant portal
          (stackhero.co.ke → Linked accounts).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Account ID"
            placeholder="SHKJZ4D3TJZS8"
            value={sh.accountId}
            onChange={(v) => setSh({ ...sh, accountId: v })}
          />
          <SecretField
            label="Secret key"
            placeholder="sk_…"
            masked={status.stackhero.secretKey}
            value={sh.secretKey}
            onChange={(v) => setSh({ ...sh, secretKey: v })}
          />
          <SecretField
            label="Webhook signing secret"
            placeholder="whsec_…"
            masked={status.stackhero.webhookSecret}
            value={sh.webhookSecret}
            onChange={(v) => setSh({ ...sh, webhookSecret: v })}
          />
          <TextField
            label="Webhook URL override (https)"
            placeholder="https://your-domain.com/api/stackhero-callback"
            value={sh.callbackUrl}
            onChange={(v) => setSh({ ...sh, callbackUrl: v })}
            hint="Leave blank to auto-derive https://<app>/api/stackhero-callback"
          />
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 p-4 space-y-3 mt-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">M-Pesa · Safaricom Daraja (STK Push)</span>
          <StatusBadge status={status.daraja.configured ? 'active' : 'pending'} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              Environment
            </span>
            <select
              value={mp.env}
              onChange={(e) => setMp({ ...mp, env: e.target.value as 'sandbox' | 'production' })}
              className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#10b981]"
            >
              <option value="sandbox">Sandbox</option>
              <option value="production">Production</option>
            </select>
          </label>
          <TextField
            label="Paybill shortcode (optional)"
            value={mp.shortcodePaybill}
            onChange={(v) => setMp({ ...mp, shortcodePaybill: v })}
          />
          <SecretField
            label="Consumer key"
            masked={status.daraja.consumerKey}
            value={mp.consumerKey}
            onChange={(v) => setMp({ ...mp, consumerKey: v })}
          />
          <SecretField
            label="Consumer secret"
            masked={status.daraja.consumerSecret}
            value={mp.consumerSecret}
            onChange={(v) => setMp({ ...mp, consumerSecret: v })}
          />
          <SecretField
            label="Passkey (Lipa Na M-Pesa Online)"
            masked={status.daraja.passkey}
            value={mp.passkey}
            onChange={(v) => setMp({ ...mp, passkey: v })}
          />
          <TextField
            label="Buy-goods till shortcode"
            value={mp.shortcodeBuygoods}
            onChange={(v) => setMp({ ...mp, shortcodeBuygoods: v })}
          />
          <div className="sm:col-span-2">
            <TextField
              label="STK callback URL (https)"
              value={mp.callbackUrl}
              onChange={(v) => setMp({ ...mp, callbackUrl: v })}
              hint="Safaricom posts payment confirmations here; leave blank to auto-derive from the app URL"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 p-4 space-y-3 mt-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">NowPayments (Crypto API)</span>
          <StatusBadge status={status.nowpayments.configured ? 'active' : 'pending'} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="API key"
            masked={status.nowpayments.apiKey}
            value={np.apiKey}
            onChange={(v) => setNp({ ...np, apiKey: v })}
          />
          <TextField
            label="API base URL"
            value={np.baseUrl}
            onChange={(v) => setNp({ ...np, baseUrl: v })}
          />
          <div className="sm:col-span-2">
            <TextField
              label="IPN callback URL"
              value={np.ipnCallbackUrl}
              onChange={(v) => setNp({ ...np, ipnCallbackUrl: v })}
            />
          </div>
        </div>
      </div>

      {msg && (
        <p className={`text-xs font-bold mt-3 ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
          {msg.text}
        </p>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          const next = await savePaymentCreds({
            stkProvider: provider,
            daraja: {
              env: mp.env,
              ...(mp.consumerKey.trim() ? { consumerKey: mp.consumerKey.trim() } : {}),
              ...(mp.consumerSecret.trim() ? { consumerSecret: mp.consumerSecret.trim() } : {}),
              ...(mp.passkey.trim() ? { passkey: mp.passkey.trim() } : {}),
              shortcodePaybill: mp.shortcodePaybill.trim(),
              shortcodeBuygoods: mp.shortcodeBuygoods.trim(),
              callbackUrl: mp.callbackUrl.trim(),
            },
            stackhero: {
              ...(sh.accountId.trim() ? { accountId: sh.accountId.trim() } : {}),
              ...(sh.secretKey.trim() ? { secretKey: sh.secretKey.trim() } : {}),
              ...(sh.webhookSecret.trim() ? { webhookSecret: sh.webhookSecret.trim() } : {}),
              callbackUrl: sh.callbackUrl.trim(),
            },
            nowpayments: {
              ...(np.apiKey.trim() ? { apiKey: np.apiKey.trim() } : {}),
              baseUrl: np.baseUrl.trim(),
              ipnCallbackUrl: np.ipnCallbackUrl.trim(),
            },
          });
          setSaving(false);
          if (next) {
            setStatus(next);
            setMp((p) => ({ ...p, consumerKey: '', consumerSecret: '', passkey: '' }));
            setNp((p) => ({ ...p, apiKey: '' }));
            setSh((p) => ({ ...p, secretKey: '', webhookSecret: '' }));
            setMsg({ ok: true, text: 'Credentials saved — live immediately on the payment server.' });
          } else {
            setMsg({ ok: false, text: 'Save failed — is the server reachable?' });
          }
        }}
        className="w-full h-10 mt-4 rounded-lg bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-black font-black text-xs transition-colors"
      >
        {saving ? 'Saving…' : 'Save gateway credentials'}
      </button>
    </SectionCard>
  );
};

/* ──────────────────── Email Notifications ──────────────────── */

const EmailTab: React.FC = () => {
  const [status, setStatus] = useState<EmailConfigStatus | 'expired' | null>(null);
  const [form, setForm] = useState({
    fromName: '',
    fromEmail: '',
    replyTo: '',
    resendApiKey: '',
    smtpHost: '',
    smtpPort: '587',
    smtpSecure: false,
    smtpUser: '',
    smtpPass: '',
  });
  const [testTo, setTestTo] = useState('');
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetchEmailConfigStatus().then((s) => {
      if (s === 'expired') {
        setStatus('expired');
        return;
      }
      if (s) {
        setStatus(s);
        setForm({
          fromName: s.fromName,
          fromEmail: s.fromEmail,
          replyTo: s.replyTo,
          resendApiKey: '',
          smtpHost: s.smtp.host,
          smtpPort: String(s.smtp.port || 587),
          smtpSecure: s.smtp.secure,
          smtpUser: s.smtp.user,
          smtpPass: '',
        });
        setTestTo(s.fromEmail || '');
      }
    });
  }, []);

  if (status === 'expired') {
    return (
      <SectionCard title="Email Notifications">
        <p className="text-xs text-amber-400 font-semibold">
          Admin session expired (the server was restarted). Lock the console and unlock again to
          manage email settings.
        </p>
      </SectionCard>
    );
  }

  if (!status) {
    return (
      <SectionCard title="Email Notifications">
        <p className="text-xs text-slate-500">Loading email settings…</p>
      </SectionCard>
    );
  }

  const save = async () => {
    setBusy(true);
    const next = await saveEmailConfig({
      enabled: status.enabled,
      provider: status.provider,
      events: status.events,
      fromName: form.fromName.trim(),
      fromEmail: form.fromEmail.trim(),
      replyTo: form.replyTo.trim(),
      ...(form.resendApiKey.trim() ? { resendApiKey: form.resendApiKey.trim() } : {}),
      smtp: {
        host: form.smtpHost.trim(),
        port: Number(form.smtpPort) || 587,
        secure: form.smtpSecure,
        user: form.smtpUser.trim(),
        ...(form.smtpPass.trim() ? { pass: form.smtpPass.trim() } : {}),
      },
    });
    setBusy(false);
    if (next) {
      setStatus(next);
      setForm((p) => ({ ...p, resendApiKey: '', smtpPass: '' }));
      setSaveMsg({ ok: true, text: 'Email settings saved.' });
    } else {
      setSaveMsg({ ok: false, text: 'Save failed — is the server reachable?' });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">Email Notifications</h1>
        <p className="text-xs text-slate-500 mt-0.5">
      Automatic emails to traders — welcome on signup, deposit and withdrawal outcomes
        </p>
      </div>

      <SectionCard title="Delivery">
        <div className="flex items-center justify-between py-1">
          <div>
            <div className="text-sm font-bold">Email notifications enabled</div>
            <div className="text-[11px] text-slate-500">
              Master switch — when off, no email is ever sent
            </div>
          </div>
          <Toggle
            checked={status.enabled}
            onChange={(v) => setStatus({ ...status, enabled: v })}
          />
        </div>

        <div className="mt-4 border-t border-slate-800 pt-4">
          <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
            Provider
          </span>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {(['none', 'resend', 'smtp'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setStatus({ ...status, provider: p })}
                className={`h-9 rounded-lg border text-xs font-bold transition-colors ${
                  status.provider === p
                    ? 'border-[#10b981] bg-[#10b981]/10 text-[#10b981]'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500'
                }`}
              >
                {p === 'none' ? 'Off' : p === 'resend' ? 'Resend API' : 'SMTP'}
              </button>
            ))}
          </div>
          <p className={`text-[11px] mt-2 font-semibold ${status.configured ? 'text-emerald-400' : 'text-amber-400'}`}>
            {status.configured
              ? 'Provider configured — emails are being sent.'
              : status.provider === 'none'
                ? 'No provider selected — notifications are skipped.'
                : 'Not fully configured — fill in the fields below and save.'}
          </p>
        </div>

        <div className="mt-4 border-t border-slate-800 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="From name (brand)"
            value={form.fromName}
            onChange={(v) => setForm({ ...form, fromName: v })}
          />
          <TextField
            label="From email address"
            value={form.fromEmail}
            onChange={(v) => setForm({ ...form, fromEmail: v })}
            hint="e.g. no-reply@yourdomain.com — must be a verified sender"
          />
          <TextField
            label="Reply-to (optional)"
            value={form.replyTo}
            onChange={(v) => setForm({ ...form, replyTo: v })}
          />
        </div>

        {status.provider === 'resend' && (
          <div className="mt-4 border-t border-slate-800 pt-4">
            <SecretField
              label="Resend API key"
              masked={status.resendApiKey}
              value={form.resendApiKey}
              onChange={(v) => setForm({ ...form, resendApiKey: v })}
            />
            <p className="text-[11px] text-slate-500 mt-2">
              Create a key at resend.com/api-keys. The sending domain must be verified in Resend.
            </p>
          </div>
        )}

        {status.provider === 'smtp' && (
          <div className="mt-4 border-t border-slate-800 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="SMTP host"
              value={form.smtpHost}
              onChange={(v) => setForm({ ...form, smtpHost: v })}
              hint="e.g. smtp.gmail.com or mail.yourdomain.com"
            />
            <TextField
              label="SMTP port"
              value={form.smtpPort}
              onChange={(v) => setForm({ ...form, smtpPort: v })}
              hint="587 (STARTTLS) or 465 (SSL)"
            />
            <TextField
              label="SMTP username"
              value={form.smtpUser}
              onChange={(v) => setForm({ ...form, smtpUser: v })}
            />
            <SecretField
              label="SMTP password"
              masked={status.smtp.pass}
              value={form.smtpPass}
              onChange={(v) => setForm({ ...form, smtpPass: v })}
            />
            <label className="flex items-center gap-2 text-xs text-slate-300 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.smtpSecure}
                onChange={(e) => setForm({ ...form, smtpSecure: e.target.checked })}
                className="accent-[#10b981]"
              />
              Use implicit SSL/TLS (port 465)
            </label>
          </div>
        )}

        {saveMsg && (
          <p className={`text-xs font-bold mt-3 ${saveMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {saveMsg.text}
          </p>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="w-full h-10 mt-4 rounded-lg bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-black font-black text-xs transition-colors"
        >
          {busy ? 'Saving…' : 'Save email settings'}
        </button>
      </SectionCard>

      <SectionCard title="Notifications sent">
        <div className="space-y-2">
          {(
            [
              { key: 'welcome', label: 'Welcome email', desc: 'Sent when a trader registers' },
              { key: 'deposit', label: 'Deposit outcome', desc: 'Approved or rejected deposits' },
              { key: 'withdrawal', label: 'Withdrawal outcome', desc: 'Approved or declined withdrawals' },
            ] as const
          ).map((e) => (
            <div key={e.key} className="flex items-center justify-between py-1">
              <div>
                <div className="text-sm font-bold">{e.label}</div>
                <div className="text-[11px] text-slate-500">{e.desc}</div>
              </div>
              <Toggle
                checked={status.events[e.key]}
                onChange={(v) => setStatus({ ...status, events: { ...status.events, [e.key]: v } })}
              />
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-3">
          Toggle changes apply after saving. Rejected deposits/withdrawals include the admin note as
          the reason when provided.
        </p>
      </SectionCard>

      <SectionCard title="Send test email">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
          <TextField
            label="Recipient"
            value={testTo}
            onChange={(v) => setTestTo(v)}
            hint="Defaults to the from-address"
          />
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setTestMsg(null);
              const r = await sendTestEmail(testTo.trim());
              setBusy(false);
              setTestMsg(
                r?.ok
                  ? { ok: true, text: `Test email sent to ${testTo.trim()} — check the inbox (and spam).` }
                  : { ok: false, text: r?.error || 'Send failed.' }
              );
            }}
            className="h-10 px-5 rounded-lg border border-[#10b981] text-[#10b981] hover:bg-[#10b981]/10 font-black text-xs transition-colors"
          >
            Send test
          </button>
        </div>
        {testMsg && (
          <p className={`text-xs font-bold mt-3 ${testMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {testMsg.text}
          </p>
        )}
      </SectionCard>
    </div>
  );
};

const PaymentsTab: React.FC<{
  settings: PublicSettings;
  patch: (p: Partial<PublicSettings>) => void;
}> = ({ settings, patch }) => (
  <div className="space-y-5">
    <div>
      <h1 className="text-xl font-black tracking-tight">Payment Methods</h1>
      <p className="text-xs text-slate-500 mt-0.5">
        Toggle rails, gateway credentials and wallet details used across deposit & withdrawal
        flows
      </p>
    </div>

    <PaymentCredsSection />

    <FcmSection />

    <SectionCard title="MPESA (Daraja STK Push)">
      <p className="text-[11px] text-slate-500 mb-3">
        Safaricom auto STK rails; credentials (consumer key/secret, passkey, shortcode, callback) are
        configured in the credentials card above and stored server-side.
      </p>
      <div className="flex items-center justify-between py-1">
        <div>
          <div className="text-sm font-bold">Enabled</div>
          <div className="text-[11px] text-slate-500">Show MPESA as a deposit method on the frontend</div>
        </div>
        <Toggle checked={settings.mpesa_enabled} onChange={(v) => patch({ mpesa_enabled: v })} />
      </div>
    </SectionCard>

    <SectionCard title="Tigo Pesa (Manual Paybill)">
      <div className="space-y-3">
        <div className="flex items-center justify-between py-1">
          <div className="text-sm font-bold">Enabled</div>
          <Toggle
            checked={settings.tigopesa_enabled}
            onChange={(v) => patch({ tigopesa_enabled: v })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Display name"
            value={settings.tigopesa_name}
            onChange={(v) => patch({ tigopesa_name: v })}
          />
          <TextField
            label="Paybill number"
            value={settings.tigopesa_paybill}
            onChange={(v) => patch({ tigopesa_paybill: v })}
          />
        </div>
      </div>
    </SectionCard>

    <SectionCard title="Airtel Money (Manual Paybill)">
      <div className="space-y-3">
        <div className="flex items-center justify-between py-1">
          <div className="text-sm font-bold">Enabled</div>
          <Toggle checked={settings.airtel_enabled} onChange={(v) => patch({ airtel_enabled: v })} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Display name"
            value={settings.airtel_name}
            onChange={(v) => patch({ airtel_name: v })}
          />
          <TextField
            label="Paybill number"
            value={settings.airtel_paybill}
            onChange={(v) => patch({ airtel_paybill: v })}
          />
        </div>
      </div>
    </SectionCard>

    <SectionCard title="Crypto (NowPayments)">
      <div className="flex items-center justify-between py-1">
        <div>
          <div className="text-sm font-bold">Enabled</div>
          <div className="text-[11px] text-slate-500">USDT / BTC / ETH / SOL / LTC deposits & withdrawals</div>
        </div>
        <Toggle
          checked={settings.nowpayments_enabled}
          onChange={(v) => patch({ nowpayments_enabled: v })}
        />
      </div>
      <div className="mt-4 border-t border-slate-800 pt-4">
        <div className="text-sm font-bold mb-1">Deposit wallet addresses</div>
        <p className="text-[11px] text-slate-500 mb-3">
          Shown to depositors on the crypto panels; wallets are public by nature. The NowPayments
          API key lives in the credentials card above.
        </p>
        <div className="grid grid-cols-1 gap-3">
          <TextField
            label="Bitcoin (BTC) — Bitcoin network"
            value={settings.crypto_wallet_btc}
            onChange={(v) => patch({ crypto_wallet_btc: v.trim() })}
          />
          <TextField
            label="Tether (USDT) — TRC20 (Tron)"
            value={settings.crypto_wallet_usdt}
            onChange={(v) => patch({ crypto_wallet_usdt: v.trim() })}
          />
          <TextField
            label="Ethereum (ETH) — ERC20"
            value={settings.crypto_wallet_eth}
            onChange={(v) => patch({ crypto_wallet_eth: v.trim() })}
          />
          <TextField
            label="Solana (SOL) — Solana network"
            value={settings.crypto_wallet_sol}
            onChange={(v) => patch({ crypto_wallet_sol: v.trim() })}
          />
          <TextField
            label="Litecoin (LTC) — Litecoin network"
            value={settings.crypto_wallet_ltc}
            onChange={(v) => patch({ crypto_wallet_ltc: v.trim() })}
          />
        </div>
      </div>
    </SectionCard>
  </div>
);

/* ──────────────────── Settings ──────────────────── */
const SettingsTab: React.FC<{
  settings: PublicSettings;
  patch: (p: Partial<PublicSettings>) => void;
}> = ({ settings, patch }) => {
  const [newCode, setNewCode] = useState('');
  const [newAmount, setNewAmount] = useState('500');
  const rate = settings.conversion_rate || 129;

  // Limits are defined in USD; KES values re-derive automatically on every edit
  const patchLimits = (
    u: Partial<Pick<PublicSettings, 'min_deposit_usd' | 'max_deposit_usd' | 'min_withdrawal_usd' | 'max_withdrawal_usd'>>
  ) => {
    patch({
      ...u,
      ...(u.min_deposit_usd !== undefined ? { min_deposit_kes: Math.round(u.min_deposit_usd * rate) } : {}),
      ...(u.max_deposit_usd !== undefined ? { max_deposit_kes: Math.round(u.max_deposit_usd * rate) } : {}),
      ...(u.min_withdrawal_usd !== undefined ? { min_withdrawal_kes: Math.round(u.min_withdrawal_usd * rate) } : {}),
      ...(u.max_withdrawal_usd !== undefined ? { max_withdrawal_kes: Math.round(u.max_withdrawal_usd * rate) } : {}),
    });
  };

  const addPromo = () => {
    const code = newCode.trim().toUpperCase();
    if (!code) return;
    const list: PromoCode[] = [
      ...settings.promo_codes.filter((p) => p.code !== code),
      { code, amount_kes: Math.max(1, Number(newAmount) || 0), active: true },
    ];
    patch({ promo_codes: list });
    setNewCode('');
    setNewAmount('500');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">Platform Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Changes apply instantly across the entire frontend
        </p>
      </div>

      <SectionCard title="Deposit & Withdrawal Limits (USD base)">
        <p className="text-[11px] text-slate-500 -mt-2 mb-3">
          Set limits in USD — all other currencies (KES etc.) are auto-converted using the
          KES↔USD rate below. Current rate: ×{rate}.
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <NumField
            label="Min deposit (USD)"
            value={settings.min_deposit_usd}
            onChange={(v) => patchLimits({ min_deposit_usd: Math.max(0, v) })}
            hint={`= KSh ${Math.round(settings.min_deposit_usd * rate).toLocaleString()}`}
          />
          <NumField
            label="Max deposit (USD)"
            value={settings.max_deposit_usd}
            onChange={(v) => patchLimits({ max_deposit_usd: Math.max(0, v) })}
            hint={`= KSh ${Math.round(settings.max_deposit_usd * rate).toLocaleString()}`}
          />
          <NumField
            label="Min withdrawal (USD)"
            value={settings.min_withdrawal_usd}
            onChange={(v) => patchLimits({ min_withdrawal_usd: Math.max(0, v) })}
            hint={`= KSh ${Math.round(settings.min_withdrawal_usd * rate).toLocaleString()}`}
          />
          <NumField
            label="Max withdrawal (USD)"
            value={settings.max_withdrawal_usd}
            onChange={(v) => patchLimits({ max_withdrawal_usd: Math.max(0, v) })}
            hint={`= KSh ${Math.round(settings.max_withdrawal_usd * rate).toLocaleString()}`}
          />
        </div>
      </SectionCard>

      <SectionCard title="Trading Limits & Payouts">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <NumField
            label="Min stake (KSh)"
            value={settings.min_stake_kes}
            onChange={(v) => patch({ min_stake_kes: Math.max(1, v) })}
          />
          <NumField
            label="Max stake (KSh)"
            value={settings.max_stake_kes}
            onChange={(v) => patch({ max_stake_kes: Math.max(1, v) })}
          />
          <NumField
            label="Real payout ×"
            value={settings.payout_multiplier}
            onChange={(v) => patch({ payout_multiplier: Math.max(1.01, v) })}
            hint="Shown as +N% on buttons"
          />
          <NumField
            label="Demo payout ×"
            value={settings.demo_payout_multiplier}
            onChange={(v) => patch({ demo_payout_multiplier: Math.max(1.01, v) })}
          />
          <NumField
            label="Trade duration (s)"
            value={settings.trade_duration_seconds}
            onChange={(v) => patch({ trade_duration_seconds: Math.max(1, Math.round(v)) })}
          />
          <NumField
            label="Candle period (s)"
            value={settings.candle_duration_seconds}
            onChange={(v) => patch({ candle_duration_seconds: Math.max(1, Math.round(v)) })}
          />
          <NumField
            label="Initial demo balance (USD)"
            value={settings.demo_starting_balance}
            onChange={(v) => patch({ demo_starting_balance: Math.max(0, v) })}
            hint="Starting demo balance for new accounts"
          />
        </div>
      </SectionCard>

      <SectionCard title="Deposit & Welcome Bonuses">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold">Deposit bonus</div>
            <Toggle
              checked={settings.deposit_bonus_enabled}
              onChange={(v) => patch({ deposit_bonus_enabled: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumField
              label="Deposit bonus %"
              value={settings.deposit_bonus_percent}
              onChange={(v) => patch({ deposit_bonus_percent: Math.max(0, v) })}
            />
          </div>
          <div className="border-t border-slate-800 pt-4" />
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold">Welcome bonus (new registrations)</div>
            <Toggle
              checked={settings.welcome_bonus_enabled}
              onChange={(v) => patch({ welcome_bonus_enabled: v })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NumField
              label="Welcome bonus %"
              value={settings.welcome_bonus_percent}
              onChange={(v) => patch({ welcome_bonus_percent: Math.max(0, v) })}
            />
            <NumField
              label="Wel. bonus min deposit (KSh)"
              value={settings.welcome_bonus_min_deposit_kes}
              onChange={(v) => patch({ welcome_bonus_min_deposit_kes: Math.max(0, v) })}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Promo Codes">
        <div className="space-y-2">
          {settings.promo_codes.map((p) => (
            <div
              key={p.code}
              className="flex items-center gap-2 py-1.5 border-b border-slate-800/70 last:border-0"
            >
              <span className="text-xs font-mono font-black text-[#10b981] w-32 truncate">
                {p.code}
              </span>
              <input
                type="number"
                value={p.amount_kes}
                onChange={(e) =>
                  patch({
                    promo_codes: settings.promo_codes.map((x) =>
                      x.code === p.code ? { ...x, amount_kes: Math.max(0, Number(e.target.value)) } : x
                    ),
                  })
                }
                className="h-8 w-28 px-2 rounded-lg bg-[#0a0f1c] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-[#10b981]"
              />
              <span className="text-[10px] text-slate-500">KSh</span>
              <div className="flex-1" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Active
              </span>
              <Toggle
                checked={p.active}
                onChange={(v) =>
                  patch({
                    promo_codes: settings.promo_codes.map((x) =>
                      x.code === p.code ? { ...x, active: v } : x
                    ),
                  })
                }
              />
              <button
                type="button"
                onClick={() =>
                  patch({ promo_codes: settings.promo_codes.filter((x) => x.code !== p.code) })
                }
                className="p-1.5 rounded-md text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="PROMO CODE"
              className="h-9 flex-1 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-xs font-mono uppercase text-white focus:outline-none focus:border-[#10b981]"
            />
            <input
              type="number"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              className="h-9 w-28 px-2 rounded-lg bg-[#0a0f1c] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-[#10b981]"
            />
            <button
              type="button"
              onClick={addPromo}
              className="h-9 px-3 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-black text-xs flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Branding & Misc">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Site name"
            value={settings.site_name}
            onChange={(v) => patch({ site_name: v })}
          />
          <NumField
            label="KES↔USD conversion rate"
            value={settings.conversion_rate}
            onChange={(v) => {
              // Re-derive KES limits from the USD base whenever the rate changes
              const nextRate = Math.max(1, v);
              patch({
                conversion_rate: nextRate,
                min_deposit_kes: Math.round(settings.min_deposit_usd * nextRate),
                max_deposit_kes: Math.round(settings.max_deposit_usd * nextRate),
                min_withdrawal_kes: Math.round(settings.min_withdrawal_usd * nextRate),
                max_withdrawal_kes: Math.round(settings.max_withdrawal_usd * nextRate),
              });
            }}
            hint="Deposit/withdraw limits auto-reconvert on rate change"
          />
        </div>
        <div className="mt-3">
          <TextField
            label="Withdrawal processing message"
            value={settings.withdrawal_processing_message}
            onChange={(v) => patch({ withdrawal_processing_message: v })}
          />
        </div>
        <div className="mt-3">
          <TextField
            label="Withdrawal receipt prefix"
            value={settings.withdrawal_receipt_prefix}
            onChange={(v) => patch({ withdrawal_receipt_prefix: v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) })}
            hint="First characters of auto-generated receipt codes (e.g. UI1 → UI1X7F2K9Q). Max 4 chars."
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold">Currency switcher (KES/USD)</div>
            <div className="text-[11px] text-slate-500">Hide to lock everyone to the default</div>
          </div>
          <Toggle
            checked={settings.show_currency_switcher}
            onChange={(v) => patch({ show_currency_switcher: v })}
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold">Winning toasts</div>
            <div className="text-[11px] text-slate-500">Simulated win notifications in chat area</div>
          </div>
          <Toggle
            checked={settings.winning_toast_enabled}
            onChange={(v) => patch({ winning_toast_enabled: v })}
          />
        </div>
      </SectionCard>
    </div>
  );
};

/* ──────────────────── Admin account ──────────────────── */
const AccountTab: React.FC<{
  admin: { username: string; password: string };
  onSave: (input: { username?: string; currentPassword?: string; password?: string }) => Promise<{
    ok: boolean;
    error?: string;
  }>;
}> = ({ admin, onSave }) => {
  const [username, setUsername] = useState(admin.username);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [userMsg, setUserMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const saveUsername = async () => {
    const clean = username.trim();
    if (!clean) {
      setUserMsg({ ok: false, text: 'Username is required.' });
      return;
    }
    if (clean === admin.username) {
      setUserMsg({ ok: false, text: 'That is already your username.' });
      return;
    }
    setSavingUser(true);
    const res = await onSave({ username: clean });
    setSavingUser(false);
    setUserMsg(
      res.ok
        ? { ok: true, text: 'Username updated.' }
        : { ok: false, text: res.error || 'Could not update username.' }
    );
  };

  const savePassword = async () => {
    if (!current) {
      setPwdMsg({ ok: false, text: 'Enter your current password.' });
      return;
    }
    if (next.length < 6) {
      setPwdMsg({ ok: false, text: 'New password must be at least 6 characters.' });
      return;
    }
    if (next !== confirm) {
      setPwdMsg({ ok: false, text: 'New passwords do not match.' });
      return;
    }
    if (next === current) {
      setPwdMsg({ ok: false, text: 'New password must differ from the current one.' });
      return;
    }
    setSavingPwd(true);
    const res = await onSave({ username: admin.username, currentPassword: current, password: next });
    setSavingPwd(false);
    if (res.ok) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setPwdMsg({ ok: true, text: 'Password updated.' });
    } else {
      // Keep the typed values so nothing has to be retyped on a typo.
      setPwdMsg({ ok: false, text: res.error || 'Could not update password.' });
    }
  };

  return (
    <div className="space-y-5 max-w-md">
      <div>
        <h1 className="text-xl font-black tracking-tight">Admin Account</h1>
        <p className="text-xs text-slate-500 mt-0.5">Console access credentials</p>
      </div>

      <SectionCard title="Username">
        <div className="space-y-3">
          <TextField label="Admin username" value={username} onChange={setUsername} />
          {userMsg && (
            <p className={`text-xs font-bold ${userMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {userMsg.text}
            </p>
          )}
          <button
            type="button"
            onClick={() => void saveUsername()}
            disabled={savingUser}
            className="w-full h-10 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-black text-xs transition-colors disabled:opacity-60"
          >
            {savingUser ? 'Saving…' : 'Save username'}
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Change password">
        <div className="space-y-3">
          <label className="block">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              Current password
            </span>
            <input
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#10b981]"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              New password
            </span>
            <input
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#10b981]"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              Confirm new password
            </span>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1 w-full h-10 px-3 rounded-lg bg-[#0a0f1c] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#10b981]"
            />
          </label>

          {pwdMsg && (
            <p className={`text-xs font-bold ${pwdMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {pwdMsg.text}
            </p>
          )}

          <button
            type="button"
            onClick={() => void savePassword()}
            disabled={savingPwd}
            className="w-full h-10 rounded-lg bg-[#10b981] hover:bg-[#059669] text-black font-black text-xs transition-colors disabled:opacity-60"
          >
            {savingPwd ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </SectionCard>
    </div>
  );
};

/* ──────────────────── Shared modal ──────────────────── */
const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  onClose,
  children,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={onClose}>
    <div
      className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0d1526] text-white shadow-2xl p-5"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-black uppercase tracking-widest text-[#10b981]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-500 hover:text-white"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);
