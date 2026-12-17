/**
 * Privacy helpers — mask sensitive account details (phone, email, bank account,
 * username) with 'x' so screenshots, shared screens and over-the-shoulder glances
 * never expose the full value. Values are stored untouched; masking is render-only.
 */

const MASK = 'x';

const maskMiddle = (value: string, head: number, tail: number): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  // Too short to partially hide — hide it all rather than leak the whole value.
  if (raw.length <= head + tail) return MASK.repeat(Math.max(raw.length, 4));
  return raw.slice(0, head) + MASK.repeat(Math.max(raw.length - head - tail, 3)) + raw.slice(-tail);
};

/** +254712345678 -> +254xxx4xxxx78 · 0712345678 -> 071xxxxxxxx78 */
export const maskPhone = (phone?: string): string => maskMiddle(String(phone ?? ''), 5, 2);

/** trader254@elitefx.com -> traxxxxxxx4@elxxxxxxx.com (shows a hint of local part + domain) */
export const maskEmail = (email?: string): string => {
  const raw = String(email ?? '').trim();
  const at = raw.lastIndexOf('@');
  // Not a real address — treat it as a plain username and mask it the same way.
  if (at <= 0 || at === raw.length - 1) return maskUsername(raw);
  const local = raw.slice(0, at);
  const domain = raw.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  const domainName = dot > 0 ? domain.slice(0, dot) : domain;
  const suffix = dot > 0 ? domain.slice(dot) : '';
  const maskedLocal =
    local.length <= 3
      ? MASK.repeat(Math.max(local.length, 3))
      : local.slice(0, 2) + MASK.repeat(Math.max(local.length - 3, 3)) + local.slice(-1);
  const maskedDomain = domainName.length <= 3 ? MASK.repeat(3) : domainName.slice(0, 3) + MASK.repeat(4);
  return `${maskedLocal}@${maskedDomain}${suffix}`;
};

/** 1234567890 -> 123xxxxxx90 (first 3 / last 2 digits kept) */
export const maskAccountNumber = (account?: string): string => maskMiddle(String(account ?? ''), 3, 2);

/** johndoe -> joxxxxxe · keeps first 2 and last 1 characters */
export const maskUsername = (username?: string): string => maskMiddle(String(username ?? ''), 2, 1);
