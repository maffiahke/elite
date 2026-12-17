// Trader account APIs — profile and password persistence against the server
// (Neon). The local mirror (storage.saveUser) remains the instant cache; these
// calls are what make edits survive re-login and show up in the admin console.
import { UserAccount } from '../types/market';

export type ProfilePatch = Partial<
  Pick<UserAccount, 'username' | 'email' | 'bank_name' | 'bank_account'>
>;

export interface AccountResult {
  ok: boolean;
  user?: UserAccount;
  error?: string;
}

/** Persist profile fields (username, email, bank details) to the server. */
export async function saveTraderProfile(
  id: string,
  patch: ProfilePatch
): Promise<AccountResult> {
  try {
    const res = await fetch(`/api/auth/profile/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: UserAccount;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || `Save failed (HTTP ${res.status}).` };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Network error — check your connection and retry.' };
  }
}

/** Change the account password (verifies the current one when one is set). */
export async function changeTraderPassword(
  id: string,
  currentPassword: string,
  newPassword: string
): Promise<AccountResult> {
  try {
    const res = await fetch(`/api/auth/password/${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: UserAccount;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.user) {
      return { ok: false, error: data.error || `Update failed (HTTP ${res.status}).` };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Network error — check your connection and retry.' };
  }
}
