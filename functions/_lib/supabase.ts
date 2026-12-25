export interface Env {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  PUBLIC_BASE_URL?: string;
  APP_BASE_URL?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  WHATSAPP_CLOUD_ENABLED?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
}

export function getPublicBaseUrl(env: Env, fallbackOrigin?: string): string {
  const raw = env.PUBLIC_BASE_URL || env.APP_BASE_URL || fallbackOrigin || 'https://connectlustre.pages.dev';
  return raw.replace(/\/$/, '');
}

export async function supabaseServiceFetch<T>(
  env: Env,
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const url = env.SUPABASE_URL?.replace(/\/$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase server credentials are not configured');
  }

  const { timeoutMs = 10000, ...fetchInit } = init;
  const headers = new Headers(fetchInit.headers);
  headers.set('apikey', key);
  headers.set('Authorization', `Bearer ${key}`);
  if (!headers.has('Content-Type') && fetchInit.body) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (fetchInit.method ?? 'GET').toUpperCase();
  const route = path.split('?')[0];
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      ...fetchInit,
      headers,
      signal: fetchInit.signal ?? controller.signal,
    });
    const durationMs = Date.now() - startedAt;
    if (!res.ok || durationMs > 400) {
      console.warn(
        JSON.stringify({
          level: res.ok ? 'warn' : 'error',
          tag: 'supabase_fetch',
          method,
          route,
          status: res.status,
          duration_ms: durationMs,
        }),
      );
    }

    const text = await res.text();
    let parsed: T | null = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as T;
      } catch {
        parsed = null;
      }
    }
    return { ok: res.ok, status: res.status, data: parsed };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    console.error(
      JSON.stringify({
        level: 'error',
        tag: 'supabase_fetch_failed',
        method,
        route,
        duration_ms: durationMs,
        error: err instanceof Error ? err.name : 'UnknownError',
      }),
    );
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveShopByIdentifier<T extends { id: string; public_id: string; username?: string | null }>(
  env: Env,
  rawIdentifier: string,
): Promise<{
  ok: boolean;
  shop: T | null;
  redirectToUsername: string | null;
}> {
  const id = rawIdentifier.trim().toLowerCase();
  if (!id) return { ok: true, shop: null, redirectToUsername: null };

  // 1. Lookup by current username first (case-insensitive)
  const byUsername = await supabaseServiceFetch<T[]>(
    env,
    `shops?username=eq.${encodeURIComponent(id)}&status=eq.active&limit=1`,
  );
  if (byUsername.data?.[0]) {
    return { ok: true, shop: byUsername.data[0], redirectToUsername: null };
  }

  // 2. Lookup by permanent username redirect alias (printed QR codes must never break)
  const aliasRes = await supabaseServiceFetch<Array<{ shop_id: string }>>(
    env,
    `username_aliases?old_username=eq.${encodeURIComponent(id)}&select=shop_id&limit=1`,
  );
  const aliasShopId = aliasRes.data?.[0]?.shop_id;
  if (aliasShopId) {
    const targetRes = await supabaseServiceFetch<T[]>(
      env,
      `shops?id=eq.${encodeURIComponent(aliasShopId)}&status=eq.active&limit=1`,
    );
    const targetShop = targetRes.data?.[0];
    if (targetShop?.username) {
      return { ok: true, shop: targetShop, redirectToUsername: targetShop.username };
    }
  }

  // 3. Fallback lookup by legacy 8-char public_id
  const byPublicId = await supabaseServiceFetch<T[]>(
    env,
    `shops?public_id=eq.${encodeURIComponent(id)}&status=eq.active&limit=1`,
  );
  if (!byPublicId.ok && !byUsername.ok) {
    return { ok: false, shop: null, redirectToUsername: null };
  }
  const legacyShop = byPublicId.data?.[0] ?? null;
  if (!legacyShop) {
    return { ok: true, shop: null, redirectToUsername: null };
  }

  if (legacyShop.username) {
    return { ok: true, shop: legacyShop, redirectToUsername: legacyShop.username };
  }

  return { ok: true, shop: legacyShop, redirectToUsername: null };
}

export async function checkRateLimit(
  env: Env,
  key: string,
  windowSeconds = 60,
  maxCount = 8,
): Promise<boolean> {
  try {
    const res = await supabaseServiceFetch<boolean>(env, 'rpc/check_rate_limit', {
      method: 'POST',
      body: JSON.stringify({
        p_key: key,
        p_window_seconds: windowSeconds,
        p_max_count: maxCount,
      }),
    });
    return res.data !== false;
  } catch {
    return true;
  }
}

export type CounterKey = 'page_view' | 'items_view' | 'order_sent' | 'request_sent';

export function isShopSubscriptionActive(shop: {
  plan?: string | null;
  trial_ends_at?: string | null;
} | null | undefined): boolean {
  if (!shop) return false;
  const plan = (shop.plan ?? 'free').toLowerCase();
  if (plan === 'pro') return true;
  if (!shop.trial_ends_at) return false;
  const endsMs = Date.parse(shop.trial_ends_at);
  return Number.isFinite(endsMs) && Date.now() < endsMs;
}

export async function bumpCounter(
  env: Env,
  shopId: string,
  key: CounterKey,
): Promise<void> {
  try {
    await supabaseServiceFetch(env, 'rpc/bump_counter', {
      method: 'POST',
      body: JSON.stringify({ p_shop_id: shopId, p_key: key }),
    });
  } catch {
    // Fire-and-forget: never block page rendering
  }
}
