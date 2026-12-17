export type CurrencyCode = 'KES' | 'USD';
export type AccountMode = 'real' | 'demo';
export type TradeDirection = 'buy' | 'sell';
export type RightTab = 'chat' | 'leaders' | 'tournaments';
export type MobileTab = 'trade' | 'chat' | 'leaders' | 'tournaments';
export type AppRoute =
  | '/'
  | '/dashboard/profile'
  | '/dashboard/deposit'
  | '/dashboard/withdraw'
  | '/dashboard/history'
  | '/dashboard/referrals'
  | '/dashboard/support'
  | '/dashboard/bonus'
  | '/admin';

export interface PromoCode {
  code: string;
  amount_kes: number;
  active: boolean;
}

export interface HowToTradeStep {
  step: number;
  title: string;
  body: string;
}

export interface PublicSettings {
  site_name: string;
  conversion_rate: number;
  default_currency: CurrencyCode;
  // USD is the base currency for admin-configured limits; KES values derive from it
  min_deposit_usd: number;
  max_deposit_usd: number;
  min_withdrawal_usd: number;
  max_withdrawal_usd: number;
  min_deposit_kes: number;
  max_deposit_kes: number;
  min_withdrawal_kes: number;
  max_withdrawal_kes: number;
  min_stake_kes: number;
  max_stake_kes: number;
  payout_multiplier: number;
  demo_payout_multiplier: number;
  trade_duration_seconds: number;
  candle_duration_seconds: number;
  demo_starting_balance: number;
  show_currency_switcher: boolean;
  referral_enabled: boolean;
  referral_l1_percent: number;
  referral_l2_percent: number;
  referral_l3_percent: number;
  min_referral_withdrawal_kes: number;
  deposit_bonus_enabled: boolean;
  deposit_bonus_percent: number;
  welcome_bonus_enabled: boolean;
  welcome_bonus_percent: number;
  welcome_bonus_min_deposit_kes: number;
  winning_toast_enabled: boolean;
  mpesa_enabled: boolean;
  tigopesa_enabled: boolean;
  tigopesa_paybill: string;
  tigopesa_name: string;
  airtel_enabled: boolean;
  airtel_paybill: string;
  airtel_name: string;
  nowpayments_enabled: boolean;
  crypto_wallet_btc: string;
  crypto_wallet_usdt: string;
  crypto_wallet_eth: string;
  crypto_wallet_sol: string;
  crypto_wallet_ltc: string;
  withdrawal_processing_message: string;
  /** Prefix for auto-generated withdrawal receipt references (admin-configurable). */
  withdrawal_receipt_prefix: string;
  how_to_trade_steps: HowToTradeStep[];
  buy_button_label: string;
  sell_button_label: string;
  promo_codes: PromoCode[];
}

export type MarketCategory = 'forex' | 'crypto' | 'commodities' | 'indices';

export interface TradingPair {
  id: string;
  symbol: string;
  display_name: string;
  category?: MarketCategory;
  flags?: string[];
  base_price: number;
  volatility: number;
  drift: number;
  spread: number;
  payout_multiplier: number;
  decimals: number;
}

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  phone: string;
  country_code?: string;
  country_name?: string;
  balance_kes: number;
  bonus_balance_kes: number;
  demo_balance_usd: number;
  referral_balance_kes: number;
  referral_code: string;
  has_deposited: boolean;
  bank_name?: string;
  bank_account?: string;
  /**
   * Server-side scrypt hash ("s1$salt$hash") — never returned to clients.
   * Accounts without one log in with their phone number only.
   */
  password?: string;
  created_at: string;
  /** Admin-managed per-user forced win rate (%). Null/undefined = fair random outcomes. */
  win_rate_override?: number | null;
  /** Admin-managed privilege: withdrawals are paid out instantly without manual review. */
  auto_withdraw?: boolean;
  /**
   * Simulated M-Pesa wallet balance quoted on payout SMS receipts
   * ("New M-PESA balance is Ksh…"). It only grows: every completed M-Pesa
   * withdrawal credits the payout amount on top of it.
   */
  mpesa_balance_kes?: number;
}

export interface ActiveTrade {
  id: string;
  pairId: string;
  pairName: string;
  direction: TradeDirection;
  amount: number; // in active currency
  amountKes: number;
  entryPrice: number;
  payoutMultiplier: number;
  startTime: number;
  durationSeconds: number;
  isReal: boolean;
}

export interface TradeRecord {
  id: string;
  pairName: string;
  direction: TradeDirection;
  stakeKes: number;
  payoutKes: number;
  entryPrice: number;
  exitPrice: number;
  outcome: 'win' | 'loss' | 'tie';
  mode: AccountMode;
  createdAt: string;
  /** Where the order originated: manual ticket, AI Scanner signal or a copy-trade mirror. */
  source?: 'manual' | 'scanner' | 'copy';
  /** Human label shown in history when the order was automated. */
  source_label?: string;
}

/** A trader the current user follows. Following never places trades on its own. */
export interface CopyTrader {
  /** Leaderboard trader id the subscription was created from. */
  traderId: string;
  name: string;
  avatarSeed: string;
  countryCode: string;
  /** Trader's historical success rate (0–100) captured when copying started. */
  successRate: number;
  /** Whether the copied trader carries the platform-verified badge. */
  verified: boolean;
  /** How many users copy this trader, captured when following started. */
  copiers: number;
  /** Default stake for copied orders, stored in KES. */
  stakeKes: number;
  mode: AccountMode;
  maxTrades: number;
  /** How many trades the user has copied from this trader. */
  copiedCount: number;
  wins: number;
  losses: number;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  type: 'deposit' | 'withdrawal' | 'bonus' | 'adjustment';
  method: string;
  amountKes: number;
  status: 'completed' | 'pending' | 'rejected';
  reference: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  user_id: string | null;
  username: string;
  message: string;
  type: 'user' | 'system_simulated' | 'tournament';
  created_at: string;
}

export interface LeaderboardTrader {
  id: string;
  name: string;
  avatar_seed: string;
  country_code: string;
  trades: number;
  profit_kes: number;
  /** Share of won trades, 0–100. */
  success_rate: number;
  /** Identity and track record checked by the platform. */
  verified?: boolean;
  /** How many users copy this trader's signals (500 – 5000). */
  copiers: number;
  likes: number;
  liked?: boolean;
  following?: boolean;
}

export interface TournamentEntry {
  username: string;
  country_code: string;
  balance_usd: number;
  trades: number;
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'upcoming' | 'ended';
  prize_fund: number;
  starting_balance: number;
  participation_fee: number;
  participant_count: number;
  joined: boolean;
  starts_at: string;
  ends_at: string;
  leaderboard: TournamentEntry[];
}

export interface SupportTicket {
  id: string;
  category: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}
