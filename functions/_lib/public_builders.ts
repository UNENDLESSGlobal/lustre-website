import { buildWhatsAppLink } from './phone.ts';

export interface OrderCartLine {
  name: string;
  variant?: string;
  qty: number;
  price: number;
}

/**
 * Formats a WhatsApp order message capped at <= 1500 characters.
 */
export function buildWhatsAppOrderMessage(opts: {
  shopName: string;
  lines: OrderCartLine[];
  table?: string | null;
  customerName?: string | null;
  note?: string | null;
}): string {
  const parts: string[] = [`Order for ${opts.shopName}`];
  if (opts.table) parts.push(`Table: ${opts.table}`);
  if (opts.customerName) parts.push(`Name: ${opts.customerName}`);
  parts.push('');

  let total = 0;
  for (const line of opts.lines) {
    if (line.qty <= 0) continue;
    const sub = Math.round(line.qty * line.price);
    total += sub;
    const v = line.variant ? ` (${line.variant})` : '';
    parts.push(`${line.qty} × ${line.name}${v} — ₹${sub}`);
  }
  parts.push('');
  parts.push(`Total: ₹${total}`);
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
