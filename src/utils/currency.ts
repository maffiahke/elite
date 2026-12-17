import { CurrencyCode, UserAccount } from '../types/market';

/** Kenya uses KES at home; every other market is priced in USD. */
export const KENYA_COUNTRY_CODE = 'KE';

/**
 * The currency an account is pinned to. Accounts registered in Kenya trade,
 * deposit and withdraw in KES; international accounts always see USD and
 * never a Kenyan reference (KSh, M-Pesa, Kenyan rate).
 */
export function currencyForAccount(
  user?: Pick<UserAccount, 'country_code' | 'phone'> | null
): CurrencyCode {
  if (!user) return 'USD';
  if (user.country_code) return user.country_code === KENYA_COUNTRY_CODE ? 'KES' : 'USD';
  // Legacy rows saved before country codes: a +254 line is a Kenyan account.
  return String(user.phone || '').replace(/[\s-]/g, '').startsWith('+254') ? 'KES' : 'USD';
}

export function isKenyanAccount(user?: Pick<UserAccount, 'country_code' | 'phone'> | null): boolean {
  return currencyForAccount(user) === 'KES';
}
