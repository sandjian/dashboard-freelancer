import crypto from 'crypto';

function getSecret() {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'avalon-invoice-public-secret';
}

export function signInvoiceToken(invoiceId: string): string {
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(invoiceId)
    .digest('base64url')
    .slice(0, 16);
  return `${invoiceId}.${sig}`;
}

export function verifyInvoiceToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [invoiceId, sig] = parts;
  if (!invoiceId || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(invoiceId)
    .digest('base64url')
    .slice(0, 16);

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;
    return invoiceId;
  } catch {
    return null;
  }
}
