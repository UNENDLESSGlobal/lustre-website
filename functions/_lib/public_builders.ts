import { buildWhatsAppLink } from './phone.ts';

export interface OrderCartLine {
  name: string;
  variant?: string;
  qty: number;
  price: number;
  isRedemption?: boolean;
  pointsCost?: number;
}

/**
 * Formats a WhatsApp order message capped at <= 1500 characters.
 */
export function buildWhatsAppOrderMessage(opts: {
  shopName: string;
  lines: OrderCartLine[];
  orderNumber?: string | null;
  table?: string | null;
  customerName?: string | null;
  phone?: string | null;
  note?: string | null;
  totalOverride?: number | null;
}): string {
  const heading = opts.orderNumber
    ? `Order ${opts.orderNumber} for ${opts.shopName}`
    : `Order for ${opts.shopName}`;
  const parts: string[] = [heading];
  if (opts.table) parts.push(`Table: ${opts.table}`);
  if (opts.customerName) parts.push(`Name: ${opts.customerName}`);
  if (opts.phone) parts.push(`Phone: ${opts.phone}`);
  parts.push('');

  let total = 0;
  for (const line of opts.lines) {
    if (line.qty <= 0) continue;
    const v = line.variant ? ` (${line.variant})` : '';
    if (line.isRedemption) {
      parts.push(`${line.qty} × ${line.name}${v} — USE POINTS (${line.pointsCost ?? 0} pts request)`);
      continue;
    }
    const sub = Math.round(line.qty * line.price);
    total += sub;
    parts.push(`${line.qty} × ${line.name}${v} — ₹${sub}`);
  }
  const finalTotal = typeof opts.totalOverride === 'number' ? Math.round(opts.totalOverride) : total;
  parts.push('');
  parts.push(`Total: ₹${finalTotal}`);
  if (opts.note?.trim()) {
    parts.push(`Note: ${opts.note.trim()}`);
  }

  let msg = parts.join('\n');
  if (msg.length > 1500) {
    msg = `${msg.slice(0, 1485)}\n...(trimmed)`;
  }
  return msg;
}

/**
 * Formats a WhatsApp appointment / trial / quote / enquiry request message.
 */
export function buildWhatsAppRequestMessage(opts: {
  shopName: string;
  itemName?: string | null;
  preferredDay?: string | null;
  preferredTime?: string | null;
  customerName?: string | null;
  note?: string | null;
  isPrescription?: boolean;
}): string {
  if (opts.isPrescription) {
    return `Hi ${opts.shopName}, I would like to share a prescription on WhatsApp.${opts.customerName ? ` Name: ${opts.customerName}` : ''}`;
  }
  const parts = [`Request for ${opts.shopName}`];
  if (opts.itemName) parts.push(`Item: ${opts.itemName}`);
  if (opts.preferredDay) parts.push(`Preferred day: ${opts.preferredDay}`);
  if (opts.preferredTime) parts.push(`Preferred time: ${opts.preferredTime}`);
  if (opts.customerName) parts.push(`Name: ${opts.customerName}`);
  if (opts.note?.trim()) parts.push(`Note: ${opts.note.trim()}`);
  parts.push('(Request only — please confirm availability)');
  const msg = parts.join('\n');
  return msg.length > 1500 ? msg.slice(0, 1500) : msg;
}

export function buildPublicOrderUrl(
  waPhoneE164: string,
  opts: Parameters<typeof buildWhatsAppOrderMessage>[0],
): string {
  return buildWhatsAppLink(waPhoneE164, buildWhatsAppOrderMessage(opts));
}
