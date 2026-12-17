import nodemailer from 'nodemailer';
import { getEmailConfig, EmailConfig } from './db';

type TemplateKind =
  | 'welcome'
  | 'deposit_approved'
  | 'deposit_rejected'
  | 'withdrawal_approved'
  | 'withdrawal_rejected';

const BRAND = {
  green: '#10b981',
  dark: '#0a0f1c',
  card: '#111827',
  border: '#1f2937',
  red: '#ef4444',
  amber: '#f59e0b',
};

function layout(title: string, bodyHtml: string): string {
  const cfg = getEmailConfig();
  const brand = cfg.fromName || 'EliteFX';
  return `<!DOCTYPE html>
<html><body style="margin:0;padding:24px;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:${BRAND.dark};padding:20px 28px;">
      <span style="font-size:20px;font-weight:900;color:#ffffff;">${escapeHtml(brand)}<span style="color:${BRAND.green};">FX</span></span>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 14px;font-size:19px;color:#111827;">${title}</h1>
      <div style="font-size:14px;line-height:1.65;color:#374151;">${bodyHtml}</div>
    </div>
    <div style="padding:16px 28px;border-top:1px solid #e5e7eb;font-size:11px;color:#9ca3af;">
      ${escapeHtml(brand)} · Demo trading platform · This is an automated message. Replies are not monitored.
    </div>
  </div>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));
}

function kes(amount: number): string {
  return `KSh ${Math.round(amount).toLocaleString('en-KE')}`;
}

function row(label: string, value: string, color = '#111827'): string {
  return `<tr>
    <td style="padding:7px 0;font-size:13px;color:#6b7280;">${escapeHtml(label)}</td>
    <td style="padding:7px 0;font-size:13px;font-weight:700;color:${color};text-align:right;">${escapeHtml(value)}</td>
  </tr>`;
}

export function renderTemplate(
  kind: TemplateKind,
  data: { username: string; amountKes: number; method: string; reference: string; reason?: string; bonusKes?: number }
): { subject: string; html: string } {
  const cfg = getEmailConfig();
  const name = data.username || 'Trader';

  switch (kind) {
    case 'welcome': {
      const html = layout(
        `Welcome aboard, ${escapeHtml(name)}! 🎉`,
        `<p>Your EliteFX account is ready. Practice with a free demo balance, explore the AI Scanner and join tournaments — upgrade to a live account whenever you're set.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row('Username', name)}
           ${data.bonusKes ? row('Welcome bonus', kes(data.bonusKes), BRAND.green) : ''}
           ${row('Account', 'Demo')}
         </table>
         <p style="margin:6px 0 0;">Ready to start? Log in and place your first demo trade.</p>`
      );
      return { subject: `Welcome to ${cfg.fromName || 'EliteFX'}, ${name}!`, html };
    }
    case 'deposit_approved': {
      const html = layout(
        'Deposit approved ✅',
        `<p>Hi ${escapeHtml(name)}, your deposit has been confirmed and your trading wallet has been credited.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row('Amount', kes(data.amountKes), BRAND.green)}
           ${data.bonusKes ? row('Bonus credited', kes(data.bonusKes), BRAND.green) : ''}
           ${row('Method', data.method)}
           ${row('Reference', data.reference)}
         </table>
         <p style="margin:6px 0 0;">Happy trading!</p>`
      );
      return { subject: `Deposit of ${kes(data.amountKes)} approved`, html };
    }
    case 'deposit_rejected': {
      const html = layout(
        'Deposit not completed ❌',
        `<p>Hi ${escapeHtml(name)}, we could not verify your deposit, so it was not credited. No funds have left the platform — if you sent money outside the app, contact support with the details below.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row('Amount', kes(data.amountKes), BRAND.red)}
           ${row('Method', data.method)}
           ${row('Reference', data.reference)}
           ${data.reason ? row('Reason', data.reason) : ''}
         </table>`
      );
      return { subject: `Deposit of ${kes(data.amountKes)} not completed`, html };
    }
    case 'withdrawal_approved': {
      const html = layout(
        'Withdrawal sent 💸',
        `<p>Hi ${escapeHtml(name)}, your withdrawal request has been approved and sent via ${escapeHtml(data.method)}.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row('Amount', kes(data.amountKes), BRAND.green)}
           ${row('Method', data.method)}
           ${row('Reference', data.reference)}
         </table>`
      );
      return { subject: `Withdrawal of ${kes(data.amountKes)} approved`, html };
    }
    case 'withdrawal_rejected': {
      const html = layout(
        'Withdrawal declined',
        `<p>Hi ${escapeHtml(name)}, your withdrawal request was declined and the full amount has been returned to your trading wallet.</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;">
           ${row('Amount', kes(data.amountKes), BRAND.amber)}
           ${row('Method', data.method)}
           ${row('Reference', data.reference)}
           ${data.reason ? row('Reason', data.reason) : ''}
         </table>
         <p style="margin:6px 0 0;">You can re-submit a corrected request anytime.</p>`
      );
      return { subject: `Withdrawal of ${kes(data.amountKes)} declined`, html };
    }
  }
}

async function deliver(cfg: EmailConfig, to: string, subject: string, html: string): Promise<void> {
  if (cfg.provider === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: cfg.fromName ? `${cfg.fromName} <${cfg.fromEmail}>` : cfg.fromEmail,
        to: [to],
        subject,
        html,
        ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Resend ${res.status}: ${body.slice(0, 200)}`);
    }
    return;
  }

  if (cfg.provider === 'smtp') {
    const transport = nodemailer.createTransport({
      host: cfg.smtp.host,
      port: cfg.smtp.port,
      secure: cfg.smtp.secure,
      auth: { user: cfg.smtp.user, pass: cfg.smtp.pass },
    });
    await transport.sendMail({
      from: cfg.fromName ? `${cfg.fromName} <${cfg.fromEmail}>` : cfg.fromEmail,
      to,
      subject,
      html,
      ...(cfg.replyTo ? { replyTo: cfg.replyTo } : {}),
    });
    return;
  }

  throw new Error('No email provider configured');
}

export interface MailResult {
  ok: boolean;
  error?: string;
}

/** Fire-and-forget templated notification; never throws. */
export function notifyUser(
  kind: TemplateKind,
  to: string,
  data: { username: string; amountKes: number; method: string; reference: string; reason?: string; bonusKes?: number }
): void {
  void (async () => {
    const cfg = getEmailConfig();
    if (!cfg.enabled || cfg.provider === 'none') return;
    const eventOk =
      kind === 'welcome'
        ? cfg.events.welcome
        : kind.startsWith('deposit')
          ? cfg.events.deposit
          : cfg.events.withdrawal;
    if (!eventOk) return;
    const { subject, html } = renderTemplate(kind, data);
    await deliver(cfg, to, subject, html);
    console.log(`[email] ${kind} → ${to}`);
  })().catch((err) => {
    console.error(`[email] ${kind} → ${to} failed:`, err instanceof Error ? err.message : err);
  });
}

/** Used by the admin test endpoint — returns the error so the UI can show it. */
export async function sendTestEmail(to: string): Promise<MailResult> {
  const cfg = getEmailConfig();
  if (cfg.provider === 'none') return { ok: false, error: 'No provider configured — pick Resend or SMTP and save first.' };
  try {
    const { subject, html } = renderTemplate('welcome', {
      username: 'Admin',
      amountKes: 0,
      method: 'Test',
      reference: 'TEST',
    });
    await deliver(cfg, to, `${subject} — test email`, html);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
