export function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]+/g, '');
  if (!cleaned) return null;

  let digits = cleaned;
  if (digits.startsWith('+')) {
    digits = digits.slice(1);
    if (!/^\d+$/.test(digits)) return null;
    if (digits.startsWith('91') && digits.length === 12) {
      const local = digits.slice(2);
      return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
    }
    return digits.length >= 10 && digits.length <= 15 ? `+${digits}` : null;
  }

  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export function buildWhatsAppLink(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
