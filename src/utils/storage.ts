// Trader app state — all in memory, durably persisted on the server
// (zfx_appstate via /api/appstate). There is deliberately NO localStorage:
// the signed-in user, their trades, tickets, subscriptions and prefs all live
// on the server, keyed to the httpOnly session cookie. Logged-out visitors get
// in-memory demo state that resets on refresh.
import {
  AccountMode,
  CopyTrader,
  CurrencyCode,
  SupportTicket,
  TradeRecord,
  TransactionRecord,
  UserAccount,
} from '../types/market';

interface AppMemory {
  user: UserAccount | null;
  demoBalanceUsd: number;
  currency: CurrencyCode;
  mode: AccountMode;
  theme: 'dark' | 'light';
  trades: TradeRecord[];
  txns: TransactionRecord[];
  tickets: SupportTicket[];
  joinedTours: string[];
  copyTraders: CopyTrader[];
  scannerSeen: Record<string, boolean>;
}

const memory: AppMemory = {
  user: null,
  demoBalanceUsd: 1000,
  currency: 'KES',
  mode: 'demo',
  theme: 'dark',
  trades: [],
  txns: [],
  tickets: [],
  joinedTours: [],
  copyTraders: [],
  scannerSeen: {},
};

// ---- Server sync (debounced; only while signed in) ----
let syncUserId: string | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pushInFlight = false;
let pushPending = false;

function schedulePush(): void {
  if (!syncUserId) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void pushAppStateNow(), 1200);
}

/** Push the whole in-memory blob to the server. Safe to call concurrently. */
export async function pushAppStateNow(): Promise<void> {
  if (!syncUserId || pushInFlight) {
    if (pushInFlight) pushPending = true;
    return;
  }
  pushInFlight = true;
  try {
    await fetch('/api/appstate', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(collectAppState()),
    });
  } catch {
    // Offline — memory still holds everything; next save retries.
  } finally {
    pushInFlight = false;
    if (pushPending) {
      pushPending = false;
      schedulePush();
    }
  }
}

/** Load the blob saved on the server and swap it into memory. */
export async function pullAppState(): Promise<boolean> {
  if (!syncUserId) return false;
  try {
    const res = await fetch('/api/appstate');
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean; state?: Record<string, unknown> };
    if (!data?.ok || !data.state) return false;
    hydrateAppState(data.state);
    return true;
  } catch {
    return false;
  }
}

/** Attach persistence to a signed-in account and pull their saved state. */
export function enableAppStateSync(userId: string): void {
  syncUserId = userId;
}

/** Stop persisting (signed out) and reset memory to defaults. */
export function disableAppStateSync(): void {
  syncUserId = null;
}

export function collectAppState(): Record<string, unknown> {
  return {
    trades: memory.trades.slice(0, 100),
    txns: memory.txns.slice(0, 100),
    tickets: memory.tickets.slice(0, 50),
    joinedTours: memory.joinedTours,
    copyTraders: memory.copyTraders.slice(0, 40),
    prefs: {
      theme: memory.theme,
      currency: memory.currency,
      mode: memory.mode,
      demoBalanceUsd: memory.demoBalanceUsd,
    },
    scannerSeen: memory.scannerSeen,
  };
}

export function hydrateAppState(blob: Record<string, unknown> | null): void {
  if (!blob) return;
  if (Array.isArray(blob.trades)) memory.trades = blob.trades as TradeRecord[];
  if (Array.isArray(blob.txns)) memory.txns = blob.txns as TransactionRecord[];
  if (Array.isArray(blob.tickets)) memory.tickets = blob.tickets as SupportTicket[];
  if (Array.isArray(blob.joinedTours)) memory.joinedTours = blob.joinedTours as string[];
  if (Array.isArray(blob.copyTraders)) {
    // Subscriptions saved before success rates / verification existed get defaults
    memory.copyTraders = (blob.copyTraders as CopyTrader[]).map((t) => ({
      ...t,
      successRate: typeof t.successRate === 'number' ? t.successRate : 0,
      verified: Boolean(t.verified),
      copiers: typeof t.copiers === 'number' ? t.copiers : 0,
    }));
  }
  const prefs = (blob.prefs || {}) as Record<string, unknown>;
  if (prefs.theme === 'dark' || prefs.theme === 'light') memory.theme = prefs.theme;
  if (prefs.currency === 'USD' || prefs.currency === 'KES') memory.currency = prefs.currency;
  if (prefs.mode === 'real' || prefs.mode === 'demo') memory.mode = prefs.mode;
  if (typeof prefs.demoBalanceUsd === 'number' && Number.isFinite(prefs.demoBalanceUsd)) {
    memory.demoBalanceUsd = prefs.demoBalanceUsd;
  }
  if (blob.scannerSeen && typeof blob.scannerSeen === 'object') {
    memory.scannerSeen = blob.scannerSeen as Record<string, boolean>;
  }
}

/** Wipe in-memory state (logout). Server data stays for the next login. */
export function clearAppState(): void {
  memory.trades = [];
  memory.txns = [];
  memory.tickets = [];
  memory.joinedTours = [];
  memory.copyTraders = [];
  memory.scannerSeen = {};
  memory.user = null;
  memory.mode = 'demo';
  memory.demoBalanceUsd = 1000;
}

// ---- Same API surface as before, backed by memory (+ server sync on writes) ----

export function loadUser(): UserAccount | null {
  return memory.user;
}

export function saveUser(user: UserAccount | null): void {
  memory.user = user;
}

export function loadDemoBalance(fallback = 1000): number {
  return Number.isFinite(memory.demoBalanceUsd) ? memory.demoBalanceUsd : fallback;
}

export function saveDemoBalance(val: number): void {
  memory.demoBalanceUsd = val;
  schedulePush();
}

export function loadCurrency(fallback: CurrencyCode = 'KES'): CurrencyCode {
  return memory.currency || fallback;
}

export function saveCurrency(c: CurrencyCode): void {
  memory.currency = c;
  schedulePush();
}

export function loadMode(): AccountMode {
  return memory.mode === 'real' ? 'real' : 'demo';
}

export function saveMode(m: AccountMode): void {
  memory.mode = m;
  schedulePush();
}

export function loadTheme(): 'dark' | 'light' {
  return memory.theme;
}

export function saveTheme(t: 'dark' | 'light'): void {
  memory.theme = t;
  schedulePush();
}

export function loadTrades(): TradeRecord[] {
  return memory.trades;
}

export function saveTrades(trades: TradeRecord[]): void {
  memory.trades = trades.slice(0, 100);
  schedulePush();
}

export function loadTransactions(): TransactionRecord[] {
  return memory.txns;
}

export function saveTransactions(txns: TransactionRecord[]): void {
  memory.txns = txns.slice(0, 100);
  schedulePush();
}

export function loadTickets(): SupportTicket[] {
  return memory.tickets;
}

export function saveTickets(tickets: SupportTicket[]): void {
  memory.tickets = tickets.slice(0, 50);
  schedulePush();
}

export function loadJoinedTours(): string[] {
  return memory.joinedTours;
}

export function saveJoinedTours(ids: string[]): void {
  memory.joinedTours = ids;
  schedulePush();
}

export function loadCopyTraders(): CopyTrader[] {
  return memory.copyTraders;
}

export function saveCopyTraders(traders: CopyTrader[]): void {
  memory.copyTraders = traders.slice(0, 40);
  schedulePush();
}

// ---- AI scanner "don't show again" markers (per account, server-backed) ----

export function loadScannerSeen(): Record<string, boolean> {
  return memory.scannerSeen;
}

export function saveScannerSeen(map: Record<string, boolean>): void {
  memory.scannerSeen = map;
  schedulePush();
}
