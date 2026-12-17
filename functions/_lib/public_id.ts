export const PUBLIC_ID_REGEX = /^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/;
export const USERNAME_REGEX = /^[a-z0-9][a-z0-9-]{2,29}$/;

export const RESERVED_FIRST_SEGMENTS = new Set([
  'admin',
  'app',
  'api',
  'login',
  'signup',
  'dashboard',
  'settings',
  'support',
  'help',
  'www',
  'lustre',
  'static',
  'assets',
  'null',
  'undefined',
  'c',
  'j',
  's',
  'p',
  'legal',
  'icons',
  'products',
  'auth',
  'onboarding',
  'robots',
  'favicon',
  'privacy',
  'terms',
  'media',
]);

export function isValidPublicId(segment: string | undefined | null): segment is string {
  if (!segment) return false;
  if (RESERVED_FIRST_SEGMENTS.has(segment)) return false;
  return PUBLIC_ID_REGEX.test(segment);
}

export function isValidUsername(segment: string | undefined | null): segment is string {
  if (!segment) return false;
  const norm = segment.trim().toLowerCase();
  if (RESERVED_FIRST_SEGMENTS.has(norm)) return false;
  if (norm.includes('--')) return false;
  return USERNAME_REGEX.test(norm);
}

export function isShopIdentifier(segment: string | undefined | null): segment is string {
  if (!segment) return false;
  const norm = segment.trim().toLowerCase();
  if (RESERVED_FIRST_SEGMENTS.has(norm)) return false;
  return isValidUsername(norm) || isValidPublicId(norm);
}

export function getShopHandle(shop: { username?: string | null; public_id: string }): string {
  return shop.username && shop.username.trim() ? shop.username.trim().toLowerCase() : shop.public_id;
}
