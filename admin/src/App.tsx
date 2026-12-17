import { useCallback } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AdminLedgerTxn } from './types/admin';
import { getAdminData, setLedgerTxnStatus, updateAdminUser } from './utils/adminStore';

/**
 * Standalone admin console. Deployed as its own Vercel project (root
 * directory: admin/) — it is never bundled with the public trading site.
 * API calls go to /api/* on this origin and are proxied by vercel.json to
 * the main site's serverless function, so no CORS is involved.
 */
const MAIN_SITE_URL = 'https://zelion-fx.vercel.app';

export default function App() {
  const handleAction = useCallback((action: 'credit' | 'refund', txn: AdminLedgerTxn) => {
    const target = getAdminData().users.find((u) => u.id === txn.userId);
    if (target) {
      if (action === 'credit') {
        updateAdminUser(txn.userId, {
          balance_kes: target.balance_kes + txn.amountKes,
          bonus_balance_kes: target.bonus_balance_kes + txn.bonusKes,
          has_deposited: true,
        });
      } else if (txn.wallet_debited === true) {
        // Refund only what was actually held. Legacy payouts queued before
        // wallet holds existed were never debited, so refunding would inflate.
        updateAdminUser(txn.userId, {
          balance_kes: Math.max(0, target.balance_kes + txn.amountKes),
        });
      }
    }
    setLedgerTxnStatus(txn.id, action === 'credit' ? 'completed' : 'rejected');
  }, []);

  return (
    <AdminPanel
      onCreditDeposit={(txn) => handleAction('credit', txn)}
      onRejectWithdrawal={(txn) => handleAction('refund', txn)}
      onExit={() => (window.location.href = MAIN_SITE_URL)}
    />
  );
}
