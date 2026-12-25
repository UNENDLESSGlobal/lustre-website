import { supabaseServiceFetch, type Env } from './supabase.ts';

export const CUSTOMER_TOKEN_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;
const ONE_YEAR_SECONDS = 31536000;

function sanitizeKeySegment(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

/**
 * Primary cookie name keyed by immutable shop UUID so username changes
 * never log customers out.
 */
export function getCustomerCookieName(shopId: string): string {
  return `lustre_card_${shopId.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
}

/**
 * Legacy cookie name keyed by mutable shop handle (read fallback & clear only).
 */
export function getLegacyCustomerCookieName(handle: string): string {
  return `lustre_card_${sanitizeKeySegment(handle)}`;
}

/**
 * Primary localStorage key keyed by immutable shop UUID.
 */
export function getCustomerStorageKey(shopId: string): string {
  return `lustre_card_${shopId.toLowerCase()}`;
}

/**
 * Legacy localStorage key keyed by mutable shop handle (read fallback & clear only).
 */
export function getLegacyCustomerStorageKey(handle: string): string {
  return `lustre_card_${sanitizeKeySegment(handle)}`;
}

export function isValidCustomerToken(token: string | null | undefined): token is string {
  if (!token) return false;
  return CUSTOMER_TOKEN_REGEX.test(token.trim());
}

export function buildSetCustomerCookieHeader(shopId: string, token: string): string {
  const name = getCustomerCookieName(shopId);
  return `${name}=${encodeURIComponent(token.trim())}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; HttpOnly; SameSite=Lax; Secure`;
}

export function buildClearCustomerCookieHeaders(shopId: string, handle: string): string[] {
  const primary = getCustomerCookieName(shopId);
  const legacy = getLegacyCustomerCookieName(handle);
  const names = primary === legacy ? [primary] : [primary, legacy];
  return names.map(
    (name) => `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`,
  );
}

function readCookieValue(cookieHeader: string, cookieName: string): string | null {
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === cookieName) {
      try {
        return decodeURIComponent(part.slice(eqIdx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Reads cached customer card token from cookie, checking immutable shop.id
 * first and falling back to legacy handle cookie.
 */
export function extractCachedCustomerToken(
  request: Request,
  shopId: string,
  handle: string,
): string | null {
  const cookieHeader = request.headers.get('Cookie') ?? '';
  if (!cookieHeader) return null;

  const primary = readCookieValue(cookieHeader, getCustomerCookieName(shopId));
  if (isValidCustomerToken(primary)) return primary.trim();

  const legacy = readCookieValue(cookieHeader, getLegacyCustomerCookieName(handle));
  if (isValidCustomerToken(legacy)) return legacy.trim();

  return null;
}

/**
 * Confirms the cached token still belongs to an active (non-deleted) customer
 * of this specific shop.
 */
export async function verifyCachedCustomer(
  env: Env,
  shopId: string,
  token: string,
): Promise<string | null> {
  if (!isValidCustomerToken(token)) return null;
  const res = await supabaseServiceFetch<Array<{ card_token: string }>>(
    env,
    `customers?shop_id=eq.${encodeURIComponent(shopId)}&card_token=eq.${encodeURIComponent(token)}&deleted_at=is.null&select=card_token&limit=1`,
  );
  const found = res.data?.[0]?.card_token;
  return isValidCustomerToken(found) ? found : null;
}

/**
 * Inline `<head>` script for `/<handle>/join` and `/<handle>/rewards`:
 * - When `clearCache` is true (explicit logout or invalidated stale cookie),
 *   removes both primary and legacy localStorage keys.
 * - Otherwise checks primary `shop.id` key (then legacy handle key) and
 *   immediately redirects to `/c/<token>` before the login form flashes.
 */
export function buildAutoLoginHeadScript(opts: {
  shopId: string;
  handle: string;
  lang: string;
  clearCache?: boolean;
}): string {
  const primaryKey = JSON.stringify(getCustomerStorageKey(opts.shopId));
  const legacyKey = JSON.stringify(getLegacyCustomerStorageKey(opts.handle));
  const langJson = JSON.stringify(opts.lang);

  if (opts.clearCache) {
    return `<script>try{localStorage.removeItem(${primaryKey});localStorage.removeItem(${legacyKey});}catch(e){}</script>`;
  }

  return `<script>try{var t=localStorage.getItem(${primaryKey})||localStorage.getItem(${legacyKey});if(t&&/^[a-zA-Z0-9_-]{8,128}$/.test(t)){window.location.replace('/c/'+encodeURIComponent(t)+'?lang='+encodeURIComponent(${langJson}));}}catch(e){}</script>`;
}

/**
 * Inline `<head>` script for `/c/<token>` that persistently stores the active
 * customer's card token under the immutable `shop.id` key in `localStorage`.
 */
export function buildPersistCardHeadScript(opts: {
  shopId: string;
  handle: string;
  token: string;
}): string {
  const primaryKey = JSON.stringify(getCustomerStorageKey(opts.shopId));
  const legacyKey = JSON.stringify(getLegacyCustomerStorageKey(opts.handle));
  const tokenJson = JSON.stringify(opts.token);

  return `<script>try{localStorage.setItem(${primaryKey},${tokenJson});localStorage.removeItem(${legacyKey});}catch(e){}</script>`;
}

/**
 * Self-healing inline `<head>` script for `/c/<token>` 404 responses so a
 * deleted or rotated card token is automatically purged from `localStorage`.
 */
export function buildClearStaleTokenScript(deadToken: string): string {
  const tokenJson = JSON.stringify(deadToken);
  return `<script>try{var dead=${tokenJson};for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('lustre_card_')===0&&localStorage.getItem(k)===dead){localStorage.removeItem(k);}}}catch(e){}</script>`;
}
