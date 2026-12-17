import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Eye, EyeOff, Lock, Mail, Phone, Search, User, Users, X } from 'lucide-react';
import { COUNTRIES, CountryOption, getCountryByCode } from '../data/countries';
import { UserAccount } from '../types/market';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  siteName: string;
  onClose: () => void;
  onSuccess: (user: UserAccount, mode: 'login' | 'register') => void;
}

const CountryFlag: React.FC<{ country: CountryOption; size?: 'sm' | 'md' }> = ({
  country,
  size = 'md',
}) => {
  const [broken, setBroken] = useState(false);
  const dim = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';

  if (broken) {
    return (
      <span
        className={`${dim} rounded-full shrink-0 bg-slate-700 text-white font-bold text-[10px] flex items-center justify-center border border-black/15 dark:border-white/15`}
      >
        {country.code}
      </span>
    );
  }

  return (
    <img
      src={country.flagUrl}
      alt={country.name}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className={`${dim} rounded-full shrink-0 object-cover border border-black/15 dark:border-white/15 bg-slate-100 dark:bg-slate-800`}
    />
  );
};

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode,
  siteName,
  onClose,
  onSuccess,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>(initialMode);
  const [screen, setScreen] = useState<'auth' | 'forgot'>('auth');
  const [showPass, setShowPass] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState<string>('KE');
  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [refCode, setRefCode] = useState('');
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const countryRef = useRef<HTMLDivElement | null>(null);
  const selectedCountry = useMemo(() => getCountryByCode(countryCode), [countryCode]);
  const isKenya = selectedCountry.code === 'KE';

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q)
    );
  }, [countrySearch]);

  useEffect(() => {
    setTab(initialMode);
    setScreen('auth');
    setError('');
    setResetSent(false);
    setCountryOpen(false);
    setCountrySearch('');
  }, [initialMode, open]);

  useEffect(() => {
    if (!countryOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (countryRef.current && !countryRef.current.contains(e.target as Node)) {
        setCountryOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [countryOpen]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\s+/g, '');
    if (tab === 'register') {
      if (cleanPhone.length < (isKenya ? 9 : 7)) {
        setError(
          isKenya
            ? 'Enter a valid M-Pesa phone number (e.g. 0712345678).'
            : `Enter a valid phone number for ${selectedCountry.name}.`
        );
        return;
      }
    } else if (cleanPhone.length < 7) {
      setError('Enter a valid phone number.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (tab === 'register') {
      if (!username.trim()) {
        setError('Please choose a username.');
        return;
      }
      if (!email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        username: username.trim(),
        email: email.trim(),
        phone: cleanPhone,
        country_code: selectedCountry.code,
        country_name: selectedCountry.name,
        balance_kes: 0,
        bonus_balance_kes: 0,
        demo_balance_usd: 1000,
        referral_balance_kes: 0,
        referral_code: `MP${Math.floor(1000 + Math.random() * 9000)}`,
        has_deposited: false,
        password,
        created_at: new Date().toISOString(),
      };
      onSuccess(newUser, 'register');
      return;
    }

    // Login: derive friendly trader profile for immediate login experience
    const loggedIn: UserAccount = {
      id: `usr-${cleanPhone.slice(-4)}`,
      username: username.trim() || `Trader_${cleanPhone.slice(-4)}`,
      email: email.trim() || `trader${cleanPhone.slice(-4)}@elitefx.com`,
      phone: cleanPhone,
      balance_kes: 2500,
      bonus_balance_kes: 1250,
      demo_balance_usd: 1000,
      referral_balance_kes: 450,
      referral_code: `MP${cleanPhone.slice(-4)}`,
      has_deposited: true,
      // Carries the typed password so the server can verify it against the
      // stored hash when this account has one.
      password,
      created_at: new Date().toISOString(),
    };
    onSuccess(loggedIn, 'login');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[420px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#1f2937] text-gray-900 dark:text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 p-1 text-gray-400 hover:text-gray-900 dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative px-7 pt-7 pb-4 text-center">
          <div className="text-xl font-black uppercase tracking-tight mb-2 text-[var(--theme-accent)]">
            {siteName}
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            {screen === 'forgot'
              ? 'Reset your password'
              : tab === 'login'
                ? 'Welcome back'
                : 'Create your account'}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {screen === 'forgot'
              ? "We'll text a code to the phone number on your account"
              : tab === 'login'
                ? 'Sign in to access your trading dashboard'
                : `Start trading with ${siteName} in minutes`}
          </p>
        </div>

        {screen === 'auth' && (
          <div className="px-7">
            <div className="grid grid-cols-2 gap-1 rounded-xl p-1 bg-gray-100 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#1f2937]">
              {(['login', 'register'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t);
                    setError('');
                  }}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                    tab === t
                      ? 'bg-[var(--theme-accent)] text-black shadow-xs font-bold'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {t === 'login' ? 'Login' : 'Register'}
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === 'forgot' ? (
          <div className="px-7 pt-5 pb-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0712 345 678"
                  className="w-full h-11 pl-10 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm focus:outline-none focus:border-[var(--theme-accent)]"
                />
              </div>
            </div>
            {resetSent && (
              <p className="text-xs text-[#10b981] font-medium">
                If that number has an account, a reset code is on its way.
              </p>
            )}
            <button
              type="button"
              onClick={() => setResetSent(true)}
              className="w-full h-11 rounded-lg bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] text-black font-bold text-sm transition-colors"
            >
              Send code
            </button>
            <button
              type="button"
              onClick={() => setScreen('auth')}
              className="w-full text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white"
            >
              Back to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-7 pt-4 pb-6 space-y-3.5">
            {tab === 'register' && (
              <>
                <div>
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Choose a username"
                      className="w-full h-11 pl-10 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm focus:outline-none focus:border-[var(--theme-accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 pl-10 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm focus:outline-none focus:border-[var(--theme-accent)]"
                    />
                  </div>
                </div>

                {/* Country select with circular TradingView flag */}
                <div className="relative" ref={countryRef}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      Country
                    </label>
                    <span className="text-[11px] font-mono font-bold text-[#10b981]">
                      Currency: {selectedCountry.defaultCurrency === 'USD' ? '$ USD' : 'KES (Kenya)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCountryOpen((o) => !o)}
                    aria-expanded={countryOpen}
                    aria-haspopup="listbox"
                    className="w-full h-11 px-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] hover:border-[var(--theme-accent)] flex items-center justify-between gap-2 text-sm transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag key={selectedCountry.code} country={selectedCountry} size="md" />
                      <span className="font-medium text-gray-900 dark:text-white truncate">
                        {selectedCountry.name}
                      </span>
                      <span className="text-xs font-mono text-gray-500 dark:text-gray-400 shrink-0">
                        {selectedCountry.dialCode}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${
                        countryOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {countryOpen && (
                    <div
                      role="listbox"
                      className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-[#374151] shadow-2xl z-30 overflow-hidden"
                    >
                      <div className="p-2 border-b border-gray-200 dark:border-[#1f2937]">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={countrySearch}
                            onChange={(e) => setCountrySearch(e.target.value)}
                            placeholder="Search country..."
                            autoFocus
                            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-200 dark:border-[#374151] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[var(--theme-accent)]"
                          />
                        </div>
                      </div>

                      <div className="max-h-52 overflow-y-auto divide-y divide-gray-100 dark:divide-[#1f2937]">
                        {filteredCountries.length === 0 ? (
                          <div className="py-4 text-center text-xs text-gray-500">
                            No countries found
                          </div>
                        ) : (
                          filteredCountries.map((c) => {
                            const active = c.code === selectedCountry.code;
                            return (
                              <button
                                key={c.code}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => {
                                  setCountryCode(c.code);
                                  setCountryOpen(false);
                                  setCountrySearch('');
                                }}
                                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                                  active
                                    ? 'bg-emerald-50 dark:bg-[#162235]'
                                    : 'hover:bg-gray-50 dark:hover:bg-[#1a2234]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <CountryFlag country={c} size="sm" />
                                  <span className="font-semibold text-gray-900 dark:text-white truncate">
                                    {c.name}
                                  </span>
                                  <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                                    {c.dialCode}
                                  </span>
                                </span>
                                <span className="flex items-center gap-2 shrink-0">
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-100 dark:bg-[#1f2937] text-gray-700 dark:text-gray-300">
                                    {c.defaultCurrency === 'USD' ? '$ USD' : 'KES'}
                                  </span>
                                  {active && <Check className="w-3.5 h-3.5 text-[#10b981]" />}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
                {tab === 'register'
                  ? isKenya
                    ? 'Phone Number (M-Pesa)'
                    : `Phone Number (${selectedCountry.dialCode})`
                  : 'Phone Number'}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={
                    tab === 'register' && !isKenya
                      ? `${selectedCountry.dialCode} phone number`
                      : '0712 345 678'
                  }
                  className="w-full h-11 pl-10 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm focus:outline-none focus:border-[var(--theme-accent)]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Password
                </label>
                {tab === 'login' && (
                  <button
                    type="button"
                    onClick={() => setScreen('forgot')}
                    className="text-xs text-[var(--theme-accent)] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-11 pl-10 pr-10 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm focus:outline-none focus:border-[var(--theme-accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {tab === 'register' && (
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 block mb-1">
                  Referral Code (Optional)
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value)}
                    placeholder="Enter referral code"
                    className="w-full h-11 pl-10 pr-3 rounded-lg bg-gray-50 dark:bg-[#0a0f1c] border border-gray-300 dark:border-[#374151] text-sm focus:outline-none focus:border-[var(--theme-accent)]"
                  />
                </div>
              </div>
            )}

            {error && <p className="text-xs text-[#ef4444] font-medium">{error}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] text-black font-black text-sm transition-colors mt-1"
            >
              {tab === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
