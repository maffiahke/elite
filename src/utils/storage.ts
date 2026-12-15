import {
  AccountMode,
  CopyTrader,
  CurrencyCode,
  SupportTicket,
  TradeRecord,
  TransactionRecord,
  UserAccount,
} from '../types/market';

const KEYS = {
  USER: 'mp254_user',
  DEMO_BALANCE: 'mp254_demo_usd',
  CURRENCY: 'mp254_currency',
  MODE: 'mp254_mode',
  THEME: 'mp254_theme',
  TRADES: 'mp254_trades',
  TXNS: 'mp254_txns',
  TICKETS: 'mp254_tickets',
  JOINED_TOURS: 'mp254_joined_tours',
  COPY_TRADERS: 'mp254_copy_traders',
};

export function loadUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(KEYS.USER);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

export function saveUser(user: UserAccount | null): void {
  try {
    if (user) localStorage.setItem(KEYS.USER, JSON.stringify(user));
    else localStorage.removeItem(KEYS.USER);
  } catch {}
}

export function loadDemoBalance(fallback = 1000): number {
  try {
    const val = localStorage.getItem(KEYS.DEMO_BALANCE);
    const num = val ? Number(val) : NaN;
    return Number.isFinite(num) ? num : fallback;
  } catch {
    return fallback;
  }
}

export function saveDemoBalance(val: number): void {
  try {
    localStorage.setItem(KEYS.DEMO_BALANCE, String(val));
  } catch {}
}

export function loadCurrency(fallback: CurrencyCode = 'KES'): CurrencyCode {
  try {
    const val = localStorage.getItem(KEYS.CURRENCY);
    return val === 'USD' || val === 'KES' ? val : fallback;
  } catch {
    return fallback;
  }
}

export function saveCurrency(c: CurrencyCode): void {
  try {
    localStorage.setItem(KEYS.CURRENCY, c);
  } catch {}
}

export function loadMode(): AccountMode {
  try {
    const val = localStorage.getItem(KEYS.MODE);
    return val === 'real' ? 'real' : 'demo';
  } catch {
    return 'demo';
  }
}

export function saveMode(m: AccountMode): void {
  try {
    localStorage.setItem(KEYS.MODE, m);
  } catch {}
}

export function loadTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem(KEYS.THEME) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(t: 'dark' | 'light'): void {
  try {
    localStorage.setItem(KEYS.THEME, t);
  } catch {}
}

export function loadTrades(): TradeRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.TRADES);
    return raw ? (JSON.parse(raw) as TradeRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveTrades(trades: TradeRecord[]): void {
  try {
    localStorage.setItem(KEYS.TRADES, JSON.stringify(trades.slice(0, 100)));
  } catch {}
}

export function loadTransactions(): TransactionRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.TXNS);
    return raw ? (JSON.parse(raw) as TransactionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveTransactions(txns: TransactionRecord[]): void {
  try {
    localStorage.setItem(KEYS.TXNS, JSON.stringify(txns.slice(0, 100)));
  } catch {}
}

export function loadTickets(): SupportTicket[] {
  try {
    const raw = localStorage.getItem(KEYS.TICKETS);
    return raw ? (JSON.parse(raw) as SupportTicket[]) : [];
  } catch {
    return [];
  }
}

export function saveTickets(tickets: SupportTicket[]): void {
  try {
    localStorage.setItem(KEYS.TICKETS, JSON.stringify(tickets.slice(0, 50)));
  } catch {}
}

export function loadJoinedTours(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.JOINED_TOURS);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveJoinedTours(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.JOINED_TOURS, JSON.stringify(ids));
  } catch {}
}

export function loadCopyTraders(): CopyTrader[] {
  try {
    const raw = localStorage.getItem(KEYS.COPY_TRADERS);
    const parsed = raw ? (JSON.parse(raw) as CopyTrader[]) : [];
    if (!Array.isArray(parsed)) return [];
    // Subscriptions saved before success rates / verification existed get sensible defaults
    return parsed.map((t) => ({
      ...t,
      successRate: typeof t.successRate === 'number' ? t.successRate : 0,
      verified: Boolean(t.verified),
      copiers: typeof t.copiers === 'number' ? t.copiers : 0,
    }));
  } catch {
    return [];
  }
}

export function saveCopyTraders(traders: CopyTrader[]): void {
  try {
    localStorage.setItem(KEYS.COPY_TRADERS, JSON.stringify(traders.slice(0, 40)));
  } catch {}
}
