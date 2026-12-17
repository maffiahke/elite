import { PublicSettings, TransactionRecord, UserAccount } from './market';

/** A user account plus admin-only management fields. */
export interface AdminUserAccount extends UserAccount {
  status: 'active' | 'banned' | 'suspended';
  note?: string;
}

/** Global ledger txn visible to admins (mirrors a user's TransactionRecord by id). */
export interface AdminLedgerTxn {
  id: string;
  userId: string;
  username: string;
  type: TransactionRecord['type'];
  method: string;
  amountKes: number;
  bonusKes: number;
  status: 'pending' | 'completed' | 'rejected';
  reference: string;
  createdAt: string;
  updatedAt: string;
  note?: string;
  /** True once the payout amount was taken out of the trader's wallet (request time). */
  wallet_debited?: boolean;
  /**
   * M-Pesa wallet balance quoted on the payout receipt. Persisted when the
   * withdrawal settles so repeated notifications reuse the same figure.
   */
  mpesa_balance_kes?: number;
}

export interface AdminCredentials {
  username: string;
  password: string;
}

/** Everything the admin console manages. */
export interface AdminData {
  users: AdminUserAccount[];
  txns: AdminLedgerTxn[];
  settings: PublicSettings;
  admin: AdminCredentials;
}
