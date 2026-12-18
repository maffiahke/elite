import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart2, Copy, Medal, MessageSquare, Trophy } from 'lucide-react';
import { AIScannerModal } from './components/AIScannerModal';
import { AuthModal } from './components/AuthModal';
import { CandlestickChart } from './components/CandlestickChart';
import { CopyTradingModal } from './components/CopyTradingModal';
import { DashboardView } from './components/DashboardView';
import { DepositModal } from './components/DepositModal';
import { DollarBasketPreloader } from './components/DollarBasketPreloader';
import { Header } from './components/Header';
import { HowToTradeModal } from './components/HowToTradeModal';
import { LiveChat } from './components/LiveChat';
import { MarketDropdown } from './components/MarketDropdown';
import { RegistrationCelebration } from './components/RegistrationCelebration';
import { SentimentBar } from './components/SentimentBar';
import { TopTraders } from './components/TopTraders';
import { Tournaments } from './components/Tournaments';
import { TradingPanel } from './components/TradingPanel';
import { WelcomeBonusModal } from './components/WelcomeBonusModal';
import { ToastNotice, ToastStack } from './components/WinningToasts';
import { DEFAULT_PAIRS, INITIAL_LEADERBOARD, INITIAL_TOURNAMENTS } from './data/defaults';
import {
  AccountMode,
  ActiveTrade,
  AppRoute,
  Candle,
  CopyTrader,
  CurrencyCode,
  MobileTab,
  RightTab,
  PublicSettings,
  SupportTicket,
  Tournament,
  TradeDirection,
  TradeRecord,
  TransactionRecord,
  UserAccount,
} from './types/market';
import { currencyForAccount } from './utils/currency';
import { generateHistoricalCandles, playTradeSound, stepLiveCandle } from './utils/marketSim';
import {
  clearAppState,
  disableAppStateSync,
  enableAppStateSync,
  loadCopyTraders,
  loadCurrency,
  loadDemoBalance,
  loadJoinedTours,
  loadMode,
  loadTheme,
  loadTickets,
  loadTrades,
  loadTransactions,
  loadUser,
  pullAppState,
  saveCopyTraders,
  saveCurrency,
  saveDemoBalance,
  saveJoinedTours,
  saveMode,
  saveTheme,
  saveTickets,
  saveTrades,
  saveTransactions,
  saveUser,
} from './utils/storage';
import {
  loadPublicSettings,
  loginUserByPhone,
  recordLedgerTxn,
  subscribeAdmin,
} from './utils/adminStore';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/dashboard/profile',
  '/dashboard/deposit',
  '/dashboard/withdraw',
  '/dashboard/history',
  '/dashboard/referrals',
  '/dashboard/support',
  '/dashboard/bonus',
];

const MAX_COPY_TRADES = 10;
/** Minimum stake for a copied trade, in USD. */
const COPY_MIN_USD = 30;

/** Resolves a leaderboard trader id (any period) to its profile. */
function findLeaderboardTrader(
  id: string
): {
  name: string;
  avatarSeed: string;
  countryCode: string;
  successRate: number;
  verified: boolean;
  copiers: number;
} | null {
  for (const board of Object.values(INITIAL_LEADERBOARD)) {
    const found = board.find((t) => t.id === id);
    if (found) {
      return {
        name: found.name,
        avatarSeed: found.avatar_seed,
        countryCode: found.country_code,
        successRate: found.success_rate,
        verified: Boolean(found.verified),
        copiers: found.copiers,
      };
    }
  }
  return null;
}
function getRouteFromPath(): AppRoute {
  const path = window.location.pathname as AppRoute;
  return VALID_ROUTES.includes(path) ? path : '/';
}

export default function App() {
  // Settings are admin-controlled: loaded from the admin store, editable live in the Admin Console
  const [settings, setSettings] = useState<PublicSettings>(() => loadPublicSettings());
  const pairs = DEFAULT_PAIRS;

  const [route, setRoute] = useState<AppRoute>(() => getRouteFromPath());
  const [user, setUser] = useState<UserAccount | null>(() => loadUser());
  const [accountMode, setAccountMode] = useState<AccountMode>(() => {
    const saved = loadMode();
    return loadUser() ? saved : 'demo';
  });
  const [demoBalanceUsd, setDemoBalanceUsd] = useState<number>(() =>
    loadDemoBalance(settings.demo_starting_balance)
  );
  // The account's country decides the currency: Kenyan accounts always trade in
  // KES, international accounts always in USD. Only guests/demo users may pick.
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const signedIn = loadUser();
    return signedIn ? currencyForAccount(signedIn) : loadCurrency(settings.default_currency);
  });
  const [isDark, setIsDark] = useState<boolean>(() => loadTheme() === 'dark');

  const [selectedPairId, setSelectedPairId] = useState<string>(pairs[0].id);
  const selectedPair = useMemo(
    () => pairs.find((p) => p.id === selectedPairId) || pairs[0],
    [pairs, selectedPairId]
  );

  // Candles & live price state
  const [historicalCandles, setHistoricalCandles] = useState<Candle[]>(() =>
    generateHistoricalCandles(pairs[0], 75)
  );
  const [liveCandle, setLiveCandle] = useState<Candle | null>(null);
  const livePriceRef = useRef<number>(pairs[0].base_price);

  // UI tabs & modals
  const [rightTab, setRightTab] = useState<RightTab>('chat');
  const [mobileTab, setMobileTab] = useState<MobileTab>('trade');
  const [authModal, setAuthModal] = useState<{ open: boolean; mode: 'login' | 'register' }>({
    open: false,
    mode: 'login',
  });
  const [howToOpen, setHowToOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [welcomeBonusOpen, setWelcomeBonusOpen] = useState(false);
  const [celebratingRegistration, setCelebratingRegistration] = useState(false);
  const [preloading, setPreloading] = useState(true);

  const handleCelebrationComplete = useCallback(() => {
    setCelebratingRegistration(false);
  }, []);

  const handlePreloaderDone = useCallback(() => {
    setPreloading(false);
  }, []);

  // Trading & history state
  const [activeTrade, setActiveTrade] = useState<ActiveTrade | null>(null);
  const [trades, setTrades] = useState<TradeRecord[]>(() => loadTrades());
  const [transactions, setTransactions] = useState<TransactionRecord[]>(() => loadTransactions());
  const [tickets, setTickets] = useState<SupportTicket[]>(() => loadTickets());
  const [joinedTours, setJoinedTours] = useState<string[]>(() => loadJoinedTours());
  const [copyTraders, setCopyTraders] = useState<CopyTrader[]>(() => loadCopyTraders());
  const [copyPanelOpen, setCopyPanelOpen] = useState(false);

  // Copy Trading is reached from the hamburger menu and the mobile bottom bar — never the scanner
  const openCopyTrading = useCallback(() => {
    if (!user) {
      setAuthModal({ open: true, mode: 'login' });
      return;
    }
    setCopyPanelOpen(true);
  }, [user]);
  const copyTradersRef = useRef<CopyTrader[]>(copyTraders);
  copyTradersRef.current = copyTraders;
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...notice, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4500);
  }, []);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(isDark ? 'dark' : 'light');
  }, [isDark]);

  // A restored session (page reload) must land on its account currency
  useEffect(() => {
    const signedIn = loadUser();
    if (!signedIn) return;
    const pinned = currencyForAccount(signedIn);
    setCurrency(pinned);
    saveCurrency(pinned);
  }, []);

  // Session bootstrap — no localStorage: the signed-in account is restored
  // from the server-issued HttpOnly cookie, then their saved app state
  // (trades, txns, tickets, prefs) is pulled from the database.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/session');
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; user?: UserAccount | null };
        if (cancelled || !data?.user) return;
        const sessionUser = data.user;
        saveUser(sessionUser);
        enableAppStateSync(sessionUser.id);
        await pullAppState();
        if (cancelled) return;
        setUser(sessionUser);
        setTrades(loadTrades());
        setTransactions(loadTransactions());
        setTickets(loadTickets());
        setJoinedTours(loadJoinedTours());
        setCopyTraders(loadCopyTraders());
        setDemoBalanceUsd(loadDemoBalance(settings.demo_starting_balance));
        setIsDark(loadTheme() === 'dark');
        setAccountMode(loadMode());
        const pinned = currencyForAccount(sessionUser);
        setCurrency(pinned);
        saveCurrency(pinned);
      } catch {
        // Offline or no session — stay in demo mode
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live-sync admin store changes (settings edits, user balance updates, bans) into the app
  useEffect(
    () =>
      subscribeAdmin((data) => {
        setSettings(data.settings);
        const cur = loadUser();
        if (!cur) return;
        const found = data.users.find((u) => u.id === cur.id);
        if (!found) return;
        if (found.status !== 'active') {
          setUser(null);
          saveUser(null);
          setAccountMode('demo');
          saveMode('demo');
          pushToast({ kind: 'error', title: 'Account suspended', subtitle: 'Contact support for reinstatement' });
          return;
        }
        const next = {
          ...cur,
          balance_kes: found.balance_kes,
          bonus_balance_kes: found.bonus_balance_kes,
          referral_balance_kes: found.referral_balance_kes,
          has_deposited: found.has_deposited,
          win_rate_override: found.win_rate_override ?? null,
          auto_withdraw: Boolean(found.auto_withdraw),
        };
        setUser(next);
        saveUser(next);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Sync URL navigation
  useEffect(() => {
    const onPop = () => setRoute(getRouteFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback(
    (next: AppRoute) => {
      if (next.startsWith('/dashboard/') && !user) {
        setAuthModal({ open: true, mode: 'login' });
        return;
      }
      if (window.location.pathname !== next) {
        window.history.pushState({}, '', next);
      }
      setRoute(next);
    },
    [user]
  );


  // Cross-device sync: periodically pull the signed-in user's authoritative record (Neon)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const sync = async () => {
      const cur = loadUser();
      if (!cur) return;
      try {
        const res = await fetch(`/api/auth/user/${cur.id}`);
        if (!res.ok) return;
        const remote = await res.json();
        if (cancelled || !remote?.id) return;
        if (remote.status && remote.status !== 'active') {
          setUser(null);
          saveUser(null);
          setAccountMode('demo');
          saveMode('demo');
          pushToast({
            kind: 'error',
            title: 'Account suspended',
            subtitle: 'Contact support for reinstatement',
          });
          return;
        }
        const next = {
          ...cur,
          balance_kes: remote.balance_kes,
          bonus_balance_kes: remote.bonus_balance_kes,
          referral_balance_kes: remote.referral_balance_kes,
          has_deposited: Boolean(remote.has_deposited),
          win_rate_override: remote.win_rate_override ?? null,
          auto_withdraw: Boolean(remote.auto_withdraw),
        };
        if (JSON.stringify(next) !== JSON.stringify(cur)) {
          setUser(next);
          saveUser(next);
        }
      } catch {
        // server unreachable — keep local state
      }
    };
    const id = setInterval(sync, 15000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [user?.id]);

  // Reset candles when switching pair
  useEffect(() => {
    const initial = generateHistoricalCandles(selectedPair, 75);
    setHistoricalCandles(initial);
    const last = initial[initial.length - 1];
    setLiveCandle(last);
    livePriceRef.current = last.close;
  }, [selectedPair]);

  // 1-second live price & candlestick ticker
  useEffect(() => {
    const id = setInterval(() => {
      setLiveCandle((prev) => {
        const base =
          prev ||
          historicalCandles[historicalCandles.length - 1] || {
            time: Math.floor(Date.now() / 1000),
            open: selectedPair.base_price,
            high: selectedPair.base_price,
            low: selectedPair.base_price,
            close: selectedPair.base_price,
          };
        const next = stepLiveCandle(base, selectedPair, Date.now(), settings.candle_duration_seconds);
        livePriceRef.current = next.close;
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [selectedPair, historicalCandles, settings.candle_duration_seconds]);

  // Derived balances
  const rate = settings.conversion_rate || 129;
  const isDemo = !user || accountMode === 'demo';
  const realTotalKes = user ? user.balance_kes + user.bonus_balance_kes : 0;
  const displayBalance = isDemo
    ? currency === 'USD'
      ? demoBalanceUsd
      : demoBalanceUsd * rate
    : currency === 'USD'
      ? realTotalKes / rate
      : realTotalKes;

  // Country flag next to the balance: Kenya for KES accounts, US for USD accounts
  const accountFlagUrl = `https://s3-symbol-logo.tradingview.com/country/${currency === 'KES' ? 'KE' : 'US'}.svg`;
  const sym = currency === 'USD' ? '$' : 'KSh';
  const clampStakeKes = (kes: number) =>
    Math.min(Math.max(Math.round(kes), settings.min_stake_kes), settings.max_stake_kes);
  const formatKes = (kes: number) =>
    `${sym} ${(currency === 'USD' ? kes / rate : kes).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const payoutMultiplier = selectedPair.payout_multiplier || settings.payout_multiplier;

  const tournaments: Tournament[] = useMemo(
    () =>
      INITIAL_TOURNAMENTS.map((t) => ({
        ...t,
        joined: joinedTours.includes(t.id),
        participant_count: t.participant_count + (joinedTours.includes(t.id) ? 1 : 0),
      })),
    [joinedTours]
  );


  /** Real accounts are locked to their account currency; toggling is for demo/guest. */
  const toggleCurrency = () => {
    if (user) return;
    const next: CurrencyCode = currency === 'KES' ? 'USD' : 'KES';
    setCurrency(next);
    saveCurrency(next);
  };

  const handleAccountModeChange = (nextMode: AccountMode) => {
    if (activeTrade) {
      pushToast({ kind: 'info', title: 'Wait until the active trade settles' });
      return;
    }
    if (nextMode === 'real' && !user) {
      setAuthModal({ open: true, mode: 'login' });
      return;
    }
    setAccountMode(nextMode);
    saveMode(nextMode);
    pushToast({
      kind: 'info',
      title:
        nextMode === 'demo'
          ? 'Demo account — practice balance, no real money'
          : 'Real account active',
    });
  };

  const handleExecuteTrade = useCallback(
    (
      amountInActiveCurrency: number,
      direction: TradeDirection,
      origin?: { source: TradeRecord['source']; label?: string; mirroredIds?: string[] }
    ) => {
      if (activeTrade) {
        pushToast({ kind: 'info', title: 'Wait until the active trade completes' });
        return;
      }

      const stakeKes = currency === 'USD' ? amountInActiveCurrency * rate : amountInActiveCurrency;
      const stakeUsd = currency === 'USD' ? amountInActiveCurrency : amountInActiveCurrency / rate;

      if (stakeKes + 0.01 < settings.min_stake_kes || stakeKes > settings.max_stake_kes) {
        pushToast({
          kind: 'error',
          title: `Stake must be between ${sym} ${
            currency === 'USD'
              ? Math.max(5, Number((settings.min_stake_kes / rate).toFixed(2)))
              : settings.min_stake_kes
          } and ${sym} ${
            currency === 'USD'
              ? Math.round(settings.max_stake_kes / rate)
              : settings.max_stake_kes.toLocaleString()
          }`,
        });
        return;
      }

      if (amountInActiveCurrency > displayBalance) {
        pushToast({ kind: 'error', title: 'Insufficient balance for this stake' });
        return;
      }

      // Deduct stake upfront
      if (isDemo) {
        const nextDemo = Math.max(0, demoBalanceUsd - stakeUsd);
        setDemoBalanceUsd(nextDemo);
        saveDemoBalance(nextDemo);
      } else if (user) {
        let rem = stakeKes;
        const fromBal = Math.min(user.balance_kes, rem);
        rem -= fromBal;
        const fromBonus = Math.min(user.bonus_balance_kes, rem);
        const updated: UserAccount = {
          ...user,
          balance_kes: Math.max(0, user.balance_kes - fromBal),
          bonus_balance_kes: Math.max(0, user.bonus_balance_kes - fromBonus),
        };
        setUser(updated);
        saveUser(updated);
      }

      // Snapshot which traders this order is credited to, so settling reads a stable list
      const mirrorsAtOpen = origin?.mirroredIds ?? [];

      const entryPrice = livePriceRef.current || selectedPair.base_price;
      const durationSec = settings.trade_duration_seconds || 10;
      const tradeId = `trd-${Date.now()}`;

      const newTrade: ActiveTrade = {
        id: tradeId,
        pairId: selectedPair.id,
        pairName: selectedPair.display_name,
        direction,
        amount: amountInActiveCurrency,
        amountKes: stakeKes,
        entryPrice,
        payoutMultiplier,
        startTime: Date.now(),
        durationSeconds: durationSec,
        isReal: !isDemo,
      };

      setActiveTrade(newTrade);
      playTradeSound('open');
      pushToast({
        kind: 'open',
        title: `Market order executed · ${direction.toUpperCase()}`,
        subtitle: `${selectedPair.display_name} @ ${entryPrice.toFixed(selectedPair.decimals)}`,
      });

      setTimeout(() => {
        let exitPrice = livePriceRef.current || entryPrice;
        // Admin-configured per-user win-rate override (replaces the natural outcome)
        const winRateOverride = user?.win_rate_override;
        if (winRateOverride != null && Number.isFinite(Number(winRateOverride))) {
          const forceWin = Math.random() * 100 < Number(winRateOverride);
          const tick = selectedPair.base_price * 0.00004;
          exitPrice = forceWin
            ? direction === 'buy'
              ? entryPrice + tick
              : entryPrice - tick
            : direction === 'buy'
              ? entryPrice - tick
              : entryPrice + tick;
        }
        const won =
          direction === 'buy' ? exitPrice > entryPrice : exitPrice < entryPrice;
        const tied = exitPrice === entryPrice;
        const outcome: TradeRecord['outcome'] = tied ? 'tie' : won ? 'win' : 'loss';
        const payoutKes = tied ? stakeKes : won ? stakeKes * payoutMultiplier : 0;
        const payoutDisplay = currency === 'USD' ? payoutKes / rate : payoutKes;

        if (outcome === 'win' || outcome === 'tie') {
          playTradeSound(outcome === 'win' ? 'win' : 'loss');
          if (!newTrade.isReal) {
            setDemoBalanceUsd((prev) => {
              const next = prev + (currency === 'USD' ? payoutDisplay : payoutKes / rate);
              saveDemoBalance(next);
              return next;
            });
          } else {
            setUser((prev) => {
              if (!prev) return prev;
              const nextUser = { ...prev, balance_kes: prev.balance_kes + payoutKes };
              saveUser(nextUser);
              return nextUser;
            });
          }
          pushToast({
            kind: outcome,
            title: outcome === 'win' ? `Trade Won · ${selectedPair.display_name}` : 'Trade Tie · Stake Refunded',
            subtitle: `+${sym} ${payoutDisplay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          });
        } else {
          playTradeSound('loss');
          pushToast({
            kind: 'loss',
            title: `Trade Closed · ${selectedPair.display_name}`,
            subtitle: `-${sym} ${amountInActiveCurrency.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          });
        }

        const record: TradeRecord = {
          id: tradeId,
          pairName: selectedPair.display_name,
          direction,
          stakeKes,
          payoutKes,
          entryPrice,
          exitPrice,
          outcome,
          mode: newTrade.isReal ? 'real' : 'demo',
          createdAt: new Date().toISOString(),
          source: origin?.source,
          source_label: origin?.label,
        };
        setTrades((prev) => {
          const next = [record, ...prev];
          saveTrades(next);
          return next;
        });

        // Credit / debit each trader this order was copied from
        if (origin?.source === 'copy' && mirrorsAtOpen.length > 0) {
          setCopyTraders((prev) => {
            const next = prev.map((t) =>
              mirrorsAtOpen.includes(t.traderId)
                ? {
                    ...t,
                    wins: t.wins + (outcome === 'win' ? 1 : 0),
                    losses: t.losses + (outcome === 'loss' ? 1 : 0),
                  }
                : t
            );
            saveCopyTraders(next);
            return next;
          });
        }

        setActiveTrade(null);
      }, durationSec * 1000);
    },
    [
      activeTrade,
      currency,
      rate,
      settings,
      sym,
      displayBalance,
      isDemo,
      demoBalanceUsd,
      user,
      selectedPair,
      payoutMultiplier,
      pushToast,
      currency,
      rate,
    ]
  );

  // ── Copy trading ───────────────────────────────────────────────────────
  // Subscriptions only record WHO the user follows and at what stake. Nothing here places
  // an order: copied trades are always triggered explicitly by the user.
  const handleCopyTrader = useCallback(
    (traderId: string, stakeKes: number) => {
      const named = findLeaderboardTrader(traderId);
      if (!named) return;
      const stake = clampStakeKes(stakeKes);
      const alreadyFollowing = copyTradersRef.current.some((t) => t.traderId === traderId);
      setCopyTraders((prev) => {
        const existing = prev.find((t) => t.traderId === traderId);
        const next = existing
          ? prev.map((t) => (t.traderId === traderId ? { ...t, stakeKes: stake } : t))
          : [
              ...prev,
              {
                traderId,
                name: named.name,
                avatarSeed: named.avatarSeed,
                countryCode: named.countryCode,
                successRate: named.successRate,
                verified: named.verified,
                copiers: named.copiers,
                stakeKes: stake,
                mode: isDemo ? 'demo' : 'real',
                maxTrades: MAX_COPY_TRADES,
                copiedCount: 0,
                wins: 0,
                losses: 0,
                createdAt: new Date().toISOString(),
              } satisfies CopyTrader,
            ];
        saveCopyTraders(next);
        return next;
      });
      if (alreadyFollowing) {
        pushToast({ kind: 'info', title: `Copy settings updated · ${named.name}`, subtitle: `Stake ${formatKes(stake)}` });
      } else {
        pushToast({
          kind: 'info',
          title: `Now following ${named.name}`,
          subtitle: `${named.successRate}% success rate · stake ${formatKes(stake)}`,
        });
      }
    },
    [isDemo, settings.min_stake_kes, settings.max_stake_kes, currency, rate, pushToast]
  );

  const handleUpdateCopyTrader = useCallback(
    (traderId: string, patch: Partial<CopyTrader>) => {
      setCopyTraders((prev) => {
        const next = prev.map((t) =>
          t.traderId === traderId
            ? { ...t, ...patch, stakeKes: patch.stakeKes ? clampStakeKes(patch.stakeKes) : t.stakeKes }
            : t
        );
        saveCopyTraders(next);
        return next;
      });
    },
    [settings.min_stake_kes, settings.max_stake_kes]
  );

  const handleStopCopyTrader = useCallback(
    (traderId: string) => {
      setCopyTraders((prev) => {
        const next = prev.filter((t) => t.traderId !== traderId);
        saveCopyTraders(next);
        return next;
      });
      pushToast({ kind: 'info', title: 'Stopped following trader' });
    },
    [pushToast]
  );

  // Copying a trade is always an explicit, user-initiated action — nothing fires on its own
  const handleCopyTradeNow = useCallback(
    (traderId: string, direction: TradeDirection, stakeKes: number) => {
      const trader = copyTradersRef.current.find((t) => t.traderId === traderId);
      if (!trader) {
        pushToast({ kind: 'info', title: 'Follow this trader first' });
        return;
      }
      // Copy trading has its own $30 floor on top of the platform minimum
      const copyStakeKes = Math.max(clampStakeKes(stakeKes), Math.ceil(COPY_MIN_USD * rate));
      if (copyStakeKes > settings.max_stake_kes) {
        pushToast({ kind: 'error', title: 'Stake above the maximum for copy trading' });
        return;
      }
      // Stakes are held in KES, matching the Trading Panel, so no conversion is needed here
      handleExecuteTrade(copyStakeKes, direction, {
        source: 'copy',
        label: trader.name,
        mirroredIds: [traderId],
      });
      setCopyTraders((prev) => {
        const next = prev.map((t) =>
          t.traderId === traderId ? { ...t, copiedCount: t.copiedCount + 1 } : t
        );
        saveCopyTraders(next);
        return next;
      });
    },
    [handleExecuteTrade, settings.min_stake_kes, settings.max_stake_kes, rate, pushToast]
  );
  const handleDepositConfirmed = (
    amountKes: number,
    bonusKes: number,
    method: string,
    options?: { status?: 'completed' | 'pending'; reference?: string }
  ) => {
    if (!user) return;
    const txStatus = options?.status ?? 'completed';
    const depositRef =
      options?.reference ||
      (txStatus === 'pending'
        ? 'Pending Approval'
        : `MP${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
    const sharedId = `txn-${Date.now()}`;

    // Mirror every deposit into the admin ledger so it can be approved/rejected in the console
    recordLedgerTxn({
      id: sharedId,
      userId: user.id,
      username: user.username,
      type: 'deposit',
      method,
      amountKes,
      bonusKes,
      status: txStatus === 'completed' ? 'completed' : 'pending',
      reference: depositRef,
    });

    if (txStatus === 'completed') {
      const updated: UserAccount = {
        ...user,
        balance_kes: user.balance_kes + amountKes,
        bonus_balance_kes: user.bonus_balance_kes + bonusKes,
        has_deposited: true,
      };
      setUser(updated);
      saveUser(updated);
      setAccountMode('real');
      saveMode('real');
    }

    const txn: TransactionRecord = {
      id: sharedId,
      type: 'deposit',
      method,
      amountKes,
      status: txStatus,
      reference: depositRef,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => {
      const next = [txn, ...prev];
      saveTransactions(next);
      return next;
    });

    pushToast(
      txStatus === 'pending'
        ? {
            kind: 'info',
            title: 'Submitted for Approval',
            subtitle: `${method} deposit awaiting verification`,
          }
        : {
            kind: 'win',
            title: 'Deposit Credited',
            subtitle: `+${formatKes(amountKes)} via ${method}`,
          }
    );
  };

  const handleWithdraw = (
    amountKes: number,
    method: string,
    options?: { reference?: string }
  ): boolean => {
    if (!user || amountKes > user.balance_kes) return false;
    const updated: UserAccount = {
      ...user,
      balance_kes: user.balance_kes - amountKes,
    };
    setUser(updated);
    saveUser(updated);

    const sharedId = `txn-${Date.now()}`;
    // Receipt code: admin-configurable prefix + random alphanumerics
    // (e.g. "UI1" -> "UI1X7F2K9Q"), matching the M-Pesa receipt style.
    const receiptPrefix =
      (settings.withdrawal_receipt_prefix || 'WD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'WD';
    const reference =
      options?.reference || `${receiptPrefix}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    // Auto-withdraw privilege: no manual review — the payout is marked paid
    // immediately, which fires the server-side Messages-app alert (MPESA /
    // Crypto thread) instantly.
    const autoApproved = Boolean(user.auto_withdraw);

    const txn: TransactionRecord = {
      id: sharedId,
      type: 'withdrawal',
      method,
      amountKes,
      status: autoApproved ? 'completed' : 'pending',
      reference,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => {
      const next = [txn, ...prev];
      saveTransactions(next);
      return next;
    });

    // Mirror withdrawal into the admin ledger for review
    recordLedgerTxn({
      id: sharedId,
      userId: user.id,
      username: user.username,
      type: 'withdrawal',
      method,
      amountKes,
      bonusKes: 0,
      status: autoApproved ? 'completed' : 'pending',
      reference,
    });

    pushToast({
      kind: 'info',
      title: 'Withdrawal Requested',
      subtitle: 'Payout is being processed and will be disbursed shortly.',
    });
    return true;
  };

  const handleJoinTournament = (tournamentId: string) => {
    if (!user) return;
    const tour = tournaments.find((t) => t.id === tournamentId);
    if (!tour || tour.joined) return;
    if (tour.participation_fee > 0 && user.balance_kes < tour.participation_fee) {
      pushToast({ kind: 'error', title: 'Insufficient balance for tournament entry fee' });
      return;
    }
    if (tour.participation_fee > 0) {
      const updated = { ...user, balance_kes: user.balance_kes - tour.participation_fee };
      setUser(updated);
      saveUser(updated);
    }
    const nextJoined = [...joinedTours, tournamentId];
    setJoinedTours(nextJoined);
    saveJoinedTours(nextJoined);
    pushToast({ kind: 'win', title: `Joined ${tour.name}!` });
  };

  const livePrice = liveCandle?.close ?? selectedPair.base_price;
  const sidebarAmount = user
    ? currency === 'USD'
      ? realTotalKes / rate
      : realTotalKes
    : displayBalance;
  const formattedSidebarBalance = `${sym} ${sidebarAmount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const handleLogout = () => {
    setUser(null);
    saveUser(null);
    disableAppStateSync();
    clearAppState();
    void fetch('/api/auth/logout', { method: 'POST' });
    setAccountMode('demo');
    saveMode('demo');
    navigate('/');
    pushToast({ kind: 'info', title: 'Signed out' });
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-gray-50 dark:bg-[#0a0f1c] text-gray-900 dark:text-white">
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))}
      />

      <Header
        siteName={settings.site_name}
        user={user}
        accountMode={isDemo ? 'demo' : 'real'}
        onAccountModeChange={handleAccountModeChange}
        activeCurrency={currency}
        onToggleCurrency={toggleCurrency}
        currencyLocked={Boolean(user)}
        accountCurrency={currency}
        flagUrl={accountFlagUrl}
        formattedBalance={formattedSidebarBalance}
        currentRoute={route}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        activeSection={
          route !== '/'
            ? 'dashboard'
            : rightTab === 'leaders'
              ? 'leaders'
              : rightTab === 'tournaments'
                ? 'tournaments'
                : 'trade'
        }
        onLoginClick={() => setAuthModal({ open: true, mode: 'login' })}
        onRegisterClick={() => setAuthModal({ open: true, mode: 'register' })}
        onHowToTradeClick={() => setHowToOpen(true)}
        onTopTradersClick={() => {
          if (route !== '/') navigate('/');
          setRightTab('leaders');
          setMobileTab('leaders');
        }}
        onTournamentsClick={() => {
          if (route !== '/') navigate('/');
          setRightTab('tournaments');
          setMobileTab('tournaments');
        }}
        onDepositClick={() => {
          // Signed-in accounts fund from their dashboard; guests get the quick modal
          if (user) navigate('/dashboard/deposit');
          else setDepositOpen(true);
        }}
        onCopyTradingClick={openCopyTrading}
        copyTradingCount={copyTraders.length}
        onNavigate={(nextRoute) => {
          if (nextRoute === '/') setRightTab('chat');
          navigate(nextRoute);
        }}
        onLogout={handleLogout}
      />
      {route !== '/' && user ? (
        <DashboardView
          route={route}
          user={user}
          settings={settings}
          currency={currency}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onHowToTradeClick={() => setHowToOpen(true)}
          onLogout={handleLogout}
          trades={trades}
          transactions={transactions}
          tickets={tickets}
          onNavigate={navigate}
          onUpdateUser={(u) => {
            setUser(u);
            saveUser(u);
          }}
          onDeposit={handleDepositConfirmed}
          onWithdraw={handleWithdraw}
          onClaimReferral={() => {
            if (user.referral_balance_kes < settings.min_referral_withdrawal_kes) {
              return `Minimum claim is ${formatKes(settings.min_referral_withdrawal_kes)}.`;
            }
            const claimed = user.referral_balance_kes;
            const updated = {
              ...user,
              balance_kes: user.balance_kes + claimed,
              referral_balance_kes: 0,
            };
            setUser(updated);
            saveUser(updated);
            const txn: TransactionRecord = {
              id: `ref-${Date.now()}`,
              type: 'bonus',
              method: 'Referral Claim',
              amountKes: claimed,
              status: 'completed',
              reference: `REF${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
              createdAt: new Date().toISOString(),
            };
            const nextTx = [txn, ...transactions];
            setTransactions(nextTx);
            saveTransactions(nextTx);
            return `Claimed ${formatKes(claimed)} into your main balance!`;
          }}
          onCreateTicket={(category, subject, message) => {
            const tk: SupportTicket = {
              id: `tk-${Date.now()}`,
              category,
              subject,
              message,
              status: 'open',
              createdAt: new Date().toISOString(),
            };
            const next = [tk, ...tickets];
            setTickets(next);
            saveTickets(next);
          }}
          onRedeemPromo={(code) => {
            if (!code) return 'Enter a promo code first.';
            const promo = settings.promo_codes.find(
              (p) => p.active && p.code.toLowerCase() === code.trim().toLowerCase()
            );
            if (promo) {
              const bonusAmt = promo.amount_kes;
              const updated = { ...user, bonus_balance_kes: user.bonus_balance_kes + bonusAmt };
              setUser(updated);
              saveUser(updated);
              const txn: TransactionRecord = {
                id: `bon-${Date.now()}`,
                type: 'bonus',
                method: `Promo ${promo.code}`,
                amountKes: bonusAmt,
                status: 'completed',
                reference: promo.code,
                createdAt: new Date().toISOString(),
              };
              const nextTx = [txn, ...transactions];
              setTransactions(nextTx);
              saveTransactions(nextTx);
              // Mirror bonus into the admin ledger
              recordLedgerTxn({
                id: txn.id,
                userId: user.id,
                username: user.username,
                type: 'bonus',
                method: `Promo ${promo.code}`,
                amountKes: 0,
                bonusKes: bonusAmt,
                status: 'completed',
                reference: promo.code,
              });
              return `Promo ${promo.code} applied! +${formatKes(bonusAmt)} bonus credited.`;
            }
            return 'Invalid or inactive promo code.';
          }}
        />
      ) : (
        <>
          {/* MOBILE LAYOUT (< md) */}
          <div className="flex md:hidden flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-hidden relative">
              <div
                className={`absolute inset-0 overflow-y-auto ${
                  mobileTab === 'trade' ? 'block' : 'hidden'
                }`}
              >
                {/* Mobile Market Dropdown & Live Currency Bar */}
                <div className="h-11 border-b border-gray-200 dark:border-[#1f2937] flex items-center px-3 justify-between gap-2 bg-white dark:bg-[#0d1322] sticky top-0 z-20">
                  <MarketDropdown
                    pairs={pairs}
                    selectedPair={selectedPair}
                    onSelectPair={setSelectedPairId}
                    compact
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-widest text-[var(--theme-accent)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-accent)]" />
                      LIVE
                    </span>
                    <button
                      type="button"
                      onClick={toggleCurrency}
                      disabled={Boolean(user)}
                      title="Switch currency"
                      className="bg-gray-200 dark:bg-[#1f2937] hover:border-[var(--theme-accent)] border border-transparent px-2 py-1 rounded text-[10px] font-mono font-bold transition-colors"
                    >
                      {currency}
                    </button>
                  </div>
                </div>

                {/* Mobile Balance & Price Strip */}
                <div className="h-10 border-b border-gray-200 dark:border-[#1f2937] flex items-center px-3 justify-between gap-2 bg-gray-50 dark:bg-[#0a0f1c]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider shrink-0">
                      {isDemo ? 'Demo' : 'Balance'}
                    </span>
                    {!isDemo && (
                      <img
                        src={accountFlagUrl}
                        alt={currency}
                        className="w-4 h-4 rounded-full object-cover shrink-0 border border-black/15 dark:border-white/15"
                      />
                    )}
                    <span className="text-xs font-mono font-bold text-[var(--theme-accent)] truncate">
                      {sym}{' '}
                      {displayBalance.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                      Price
                    </span>
                    <span className="text-xs font-mono font-bold">
                      {livePrice.toFixed(selectedPair.decimals)}
                    </span>
                  </div>
                </div>

                {/* Mobile Chart + Sentiment */}
                <div className="h-[clamp(275px,43dvh,420px)] w-full flex bg-gray-50 dark:bg-[#0a0f1c]">
                  <div className="flex-1 min-w-0 relative">
                    <CandlestickChart
                      historicalCandles={historicalCandles}
                      liveCandle={liveCandle}
                      pairId={selectedPair.id}
                      decimals={selectedPair.decimals}
                      entryPrice={activeTrade ? activeTrade.entryPrice : null}
                      visibleCandles={14}
                      isDark={isDark}
                    />
                  </div>
                  <div className="w-7 shrink-0 border-l border-gray-200 dark:border-[#1f2937]">
                    <SentimentBar pairId={selectedPair.id} candle={liveCandle} />
                  </div>
                </div>

                {/* Mobile Trading Panel */}
                <div className="border-t border-gray-200 dark:border-[#1f2937]">
                  <TradingPanel
                    balance={displayBalance}
                    pair={selectedPair}
                    onTrade={handleExecuteTrade}
                    activeTrade={activeTrade}
                    settings={settings}
                    activeCurrency={currency}
                    livePrice={livePrice}
                    payoutMultiplier={payoutMultiplier}
                  />
                </div>
              </div>

              <div
                className={`absolute inset-0 ${mobileTab === 'chat' ? 'block' : 'hidden'}`}
              >
                <LiveChat
                  user={user}
                  onLoginClick={() => setAuthModal({ open: true, mode: 'login' })}
                />
              </div>
              <div
                className={`absolute inset-0 ${mobileTab === 'leaders' ? 'block' : 'hidden'}`}
              >
                <TopTraders conversionRate={rate} currency={currency} />
              </div>
              <div
                className={`absolute inset-0 ${
                  mobileTab === 'tournaments' ? 'block' : 'hidden'
                }`}
              >
                <Tournaments
                  tournaments={tournaments}
                  user={user}
                  currency={currency}
                  conversionRate={rate}
                  onJoinTournament={handleJoinTournament}
                  onLoginClick={() => setAuthModal({ open: true, mode: 'login' })}
                />
              </div>
            </div>

            {/* Mobile Bottom Tab Bar */}
            <div className="h-13 shrink-0 flex border-t border-gray-200 dark:border-[#1f2937] bg-white dark:bg-[#111827] pb-[env(safe-area-inset-bottom)]">
              {(
                [
                  { id: 'trade', label: 'Trade', icon: BarChart2 },
                  { id: 'chat', label: 'Chat', icon: MessageSquare },
                  { id: 'leaders', label: 'Top', icon: Trophy },
                  { id: 'tournaments', label: 'Tours', icon: Medal },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = mobileTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMobileTab(tab.id)}
                    className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                      active
                        ? 'text-[var(--theme-accent)] border-t-2 border-[var(--theme-accent)]'
                        : 'text-gray-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={openCopyTrading}
                aria-label="Copy Trading"
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                  copyPanelOpen ? 'text-[var(--theme-accent)] border-t-2 border-[var(--theme-accent)]' : 'text-gray-500'
                }`}
              >
                <span className="relative">
                  <Copy className="w-4 h-4" />
                  {copyTraders.length > 0 && (
                    <span className="absolute -top-0.5 -right-1.5 w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                  )}
                </span>
                <span>Copy</span>
              </button>
            </div>
          </div>

          {/* DESKTOP LAYOUT (>= md) */}
          <div className="hidden md:flex flex-1 flex-row min-h-0 overflow-hidden">
            {/* Left/Center Chart Area */}
            <div className="flex flex-col flex-1 min-w-[380px] min-h-0 bg-gray-50 dark:bg-[#0a0f1c]">
              {/* Chart Sub-header with Market Dropdown */}
              <div className="h-14 border-b border-gray-200 dark:border-[#1f2937] flex items-center px-3 lg:px-4 justify-between gap-3 shrink-0 bg-white dark:bg-[#0a0f1c] relative z-20">
                <div className="flex items-center gap-3 lg:gap-4 min-w-0">
                  <MarketDropdown
                    pairs={pairs}
                    selectedPair={selectedPair}
                    onSelectPair={setSelectedPairId}
                  />

                  <div className="hidden xl:block shrink-0">
                    <div className="text-[11px] text-gray-500 uppercase tracking-wider">
                      {isDemo ? 'Demo Balance' : 'Balance'}
                    </div>
                    <div className="flex items-center gap-2 text-sm xl:text-base font-mono font-bold whitespace-nowrap">
                      {!isDemo && (
                        <img
                          src={accountFlagUrl}
                          alt={currency}
                          className="w-5 h-5 rounded-full object-cover shrink-0 border border-black/15 dark:border-white/15"
                        />
                      )}
                      <span>
                        {sym}{' '}
                        {displayBalance.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <div className="text-[11px] text-gray-500 uppercase tracking-wider">Price</div>
                    <div className="text-sm xl:text-base font-mono font-bold">
                      {livePrice.toFixed(selectedPair.decimals)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 lg:gap-3 shrink-0">
                  <span className="hidden 2xl:inline-flex items-center gap-1.5 text-[var(--theme-accent)] font-bold text-xs tracking-widest">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-accent)]" />
                    LIVE
                  </span>
                  <button
                    type="button"
                    onClick={toggleCurrency}
                    title={user ? `Account currency: ${currency}` : 'Switch currency'}
                    disabled={Boolean(user)}
                    className="bg-gray-100 dark:bg-[#1f2937] px-2.5 py-1 rounded border border-gray-300 dark:border-[#374151] text-xs xl:text-sm flex items-center gap-2 hover:border-[var(--theme-accent)] transition-colors shrink-0 disabled:cursor-default disabled:hover:border-gray-300 dark:disabled:hover:border-[#374151]"
                  >
                    <span className="text-gray-500 dark:text-gray-400">{user ? 'Account' : 'Global'}</span>
                    <span className="font-mono font-bold">{currency}</span>
                  </button>
                </div>
              </div>

              {/* Candlestick Canvas Viewport */}
              <div className="flex-1 min-h-[480px] relative w-full overflow-hidden">
                <CandlestickChart
                  historicalCandles={historicalCandles}
                  liveCandle={liveCandle}
                  pairId={selectedPair.id}
                  decimals={selectedPair.decimals}
                  entryPrice={activeTrade ? activeTrade.entryPrice : null}
                  visibleCandles={32}
                  isDark={isDark}
                />
              </div>
            </div>

            {/* Vertical Sentiment Bar */}
            <div className="w-9 shrink-0 border-l border-gray-200 dark:border-[#1f2937] bg-white dark:bg-[#0a0f1c]">
              <SentimentBar pairId={selectedPair.id} candle={liveCandle} />
            </div>

            {/* Right Dual Column: Trading Panel + Chat/Top/Tours */}
            <div className="flex flex-col lg:flex-row w-[320px] lg:w-[600px] xl:w-[660px] 2xl:w-[780px] shrink-0 border-l border-gray-200 dark:border-[#1f2937] min-h-0 overflow-hidden">
              <div className="lg:w-[300px] xl:w-[330px] 2xl:w-[350px] flex-1 lg:flex-none border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-[#1f2937] overflow-y-auto">
                <TradingPanel
                  balance={displayBalance}
                  pair={selectedPair}
                  onTrade={handleExecuteTrade}
                  activeTrade={activeTrade}
                  settings={settings}
                  activeCurrency={currency}
                  livePrice={livePrice}
                  payoutMultiplier={payoutMultiplier}
                />
              </div>

              <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                <div className="flex shrink-0 border-b border-gray-200 dark:border-[#1f2937] bg-white dark:bg-[#111827]">
                  {(
                    [
                      { id: 'chat', label: 'Chat', icon: MessageSquare },
                      { id: 'leaders', label: 'Top', icon: Trophy },
                      { id: 'tournaments', label: 'Tours', icon: Medal },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = rightTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setRightTab(t.id)}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                          active
                            ? 'text-[var(--theme-accent)] border-b-2 border-[var(--theme-accent)]'
                            : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 min-h-0 overflow-hidden">
                  {rightTab === 'chat' && (
                    <LiveChat
                      user={user}
                      onLoginClick={() => setAuthModal({ open: true, mode: 'login' })}
                    />
                  )}
                  {rightTab === 'leaders' && (
                    <TopTraders conversionRate={rate} currency={currency} />
                  )}
                  {rightTab === 'tournaments' && (
                    <Tournaments
                      tournaments={tournaments}
                      user={user}
                      currency={currency}
                      conversionRate={rate}
                      onJoinTournament={handleJoinTournament}
                      onLoginClick={() => setAuthModal({ open: true, mode: 'login' })}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Floating AI Scanner on main trading terminal */}
          <AIScannerModal
            historicalCandles={historicalCandles}
            liveCandle={liveCandle}
            pairName={selectedPair.display_name}
            minStake={
              currency === 'USD'
                ? Math.max(5, Number((settings.min_stake_kes / rate).toFixed(2)))
                : settings.min_stake_kes
            }
            maxStake={
              currency === 'USD'
                ? Math.round(settings.max_stake_kes / rate)
                : settings.max_stake_kes
            }
            currencySymbol={sym}
            activeCurrency={currency}
            showTriggerOnMobile={mobileTab === 'trade'}
            onExecuteTrade={(dir, stake) =>
              handleExecuteTrade(stake, dir, { source: 'scanner', label: 'AI Scanner' })
            }
          />

          {/* Copy Trading lives in the hamburger menu, not the AI Scanner */}
          <CopyTradingModal
            open={copyPanelOpen}
            onClose={() => setCopyPanelOpen(false)}
            copyTraders={copyTraders}
            currency={currency}
            conversionRate={rate}
            minStake={settings.min_stake_kes}
            maxStake={settings.max_stake_kes}
            onCopyTrader={handleCopyTrader}
            onUpdateCopyTrader={handleUpdateCopyTrader}
            onStopCopyTrader={handleStopCopyTrader}
            onCopyTradeNow={handleCopyTradeNow}
            activeTrade={activeTrade}
          />
        </>
      )}

      <HowToTradeModal
        open={howToOpen}
        onClose={() => setHowToOpen(false)}
        steps={settings.how_to_trade_steps}
        siteName={settings.site_name}
      />

      <AuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        siteName={settings.site_name}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={async (loggedUser, mode) => {
          // Logins route through the server (Neon) user registry so admins manage real accounts
          const candidate: UserAccount =
            mode === 'register'
              ? { ...loggedUser, demo_balance_usd: settings.demo_starting_balance }
              : loggedUser;
          const res = await loginUserByPhone(candidate.phone, candidate);
          if (!res.ok || !res.user) {
            if (res.reason === 'banned' || res.reason === 'suspended') {
              pushToast({
                kind: 'error',
                title: res.reason === 'banned' ? 'Account banned' : 'Account suspended',
                subtitle: 'Contact support for reinstatement',
              });
            } else {
              pushToast({
                kind: 'error',
                title: 'Login failed',
                subtitle: res.error || 'Check your phone number and password.',
              });
            }
            return;
          }
          const finalUser = res.user;
          setUser(finalUser);
          saveUser(finalUser);
          // Persist to the server-backed app state (cookie session, no localStorage)
          enableAppStateSync(finalUser.id);
          const restored = await pullAppState();
          if (restored) {
            setTrades(loadTrades());
            setTransactions(loadTransactions());
            setTickets(loadTickets());
            setJoinedTours(loadJoinedTours());
            setCopyTraders(loadCopyTraders());
            setDemoBalanceUsd(loadDemoBalance(settings.demo_starting_balance));
            setIsDark(loadTheme() === 'dark');
            setAccountMode(loadMode());
          }
          // Registered country pins the currency: Kenya → KES, international → USD
          const assignedCurrency = currencyForAccount(finalUser);
          setCurrency(assignedCurrency);
          saveCurrency(assignedCurrency);
          setAuthModal((prev) => ({ ...prev, open: false }));
          pushToast({
            kind: 'win',
            title: mode === 'register' ? 'Registration successful!' : 'Login successful!',
            subtitle: `Welcome, ${finalUser.username}`,
          });
          if (mode === 'register') {
            setCelebratingRegistration(true);
            setWelcomeBonusOpen(true);
            // Ask the server to send the welcome email (respects admin email settings)
            if (finalUser.email && finalUser.email.includes('@')) {
              void fetch('/api/auth/welcome', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  userId: finalUser.id,
                  email: finalUser.email,
                  username: finalUser.username,
                }),
              }).catch(() => undefined);
            }
          }
        }}
      />

      <WelcomeBonusModal
        open={welcomeBonusOpen}
        user={user}
        currency={currency}
        conversionRate={rate}
        onClose={() => setWelcomeBonusOpen(false)}
        onDepositConfirmed={handleDepositConfirmed}
      />

      <DepositModal
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        user={user}
        settings={settings}
        currency={currency}
        onDepositConfirmed={handleDepositConfirmed}
        onLoginRequired={() => setAuthModal({ open: true, mode: 'login' })}
      />

      <RegistrationCelebration
        active={celebratingRegistration}
        onComplete={handleCelebrationComplete}
      />

      {preloading && <DollarBasketPreloader onDone={handlePreloaderDone} />}
    </div>
  );
}
