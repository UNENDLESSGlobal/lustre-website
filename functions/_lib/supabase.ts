export interface WorkersAiBinding {
  run(model: string, inputs: Record<string, unknown>): Promise<unknown>;
}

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
  // Backend-only free-tier AI provider API keys (comma-separated multi-key pools)
  GEMINI_API_KEYS?: string;
  GROQ_API_KEYS?: string;
  OPENROUTER_API_KEYS?: string;
  MISTRAL_API_KEYS?: string;
  SAMBANOVA_API_KEYS?: string;
  COHERE_API_KEYS?: string;
  NVIDIA_API_KEYS?: string;
  // Optional model list overrides (comma-separated) without redeploying code
  AI_GEMINI_VISION_MODELS?: string;
  AI_GEMINI_TEXT_MODELS?: string;
  AI_GROQ_VISION_MODELS?: string;
  AI_GROQ_TEXT_MODELS?: string;
  AI_OPENROUTER_MODELS?: string;
  AI_MISTRAL_VISION_MODELS?: string;
  AI_MISTRAL_TEXT_MODELS?: string;
  AI_SAMBANOVA_MODELS?: string;
  AI_COHERE_MODELS?: string;
  AI_NVIDIA_MODELS?: string;
  // Optional per-shop daily fair-use limits
  AI_DAILY_CHAT_LIMIT?: string;
  AI_DAILY_SCAN_LIMIT?: string;
  // Shared secret for daily Cloudflare Cron Worker housekeeping & keepalive
  CRON_SECRET?: string;
  // Cloudflare Workers AI zero-key binding (10,000 free neurons/day)
  AI?: WorkersAiBinding;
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

export async function readJsonWithLimit<T = Record<string, unknown>>(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; data: T } | { ok: false; status: 400 | 413; error: string }> {
  const clHeader = request.headers.get('Content-Length');
  if (clHeader) {
    const cl = Number.parseInt(clHeader, 10);
    if (Number.isFinite(cl) && cl > maxBytes) {
      return { ok: false, status: 413, error: 'Request payload is too large.' };
    }
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }
  try {
    const parsed = JSON.parse(text) as T;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Invalid JSON request body.' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

export async function checkRateLimit(
  env: Env,
  key: string,
  windowSeconds = 60,
  maxCount = 8,
  failClosed = false,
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
    if (!res.ok) return !failClosed;
    return res.data !== false;
  } catch {
    return !failClosed;
  }
}

export type CounterKey = 'page_view' | 'items_view' | 'order_sent' | 'request_sent';

export function isShopSubscriptionActive(shop: {
  plan?: string | null;
  trial_ends_at?: string | null;
  plan_expires_at?: string | null;
} | null | undefined): boolean {
  if (!shop) return false;
  const plan = (shop.plan ?? 'free').trim().toLowerCase();
  if (plan === 'pro') {
    if (!shop.plan_expires_at) return true;
    const expMs = Date.parse(shop.plan_expires_at);
    return Number.isFinite(expMs) && Date.now() < expMs;
  }
  if (plan === 'monthly' || plan === 'yearly') {
    if (!shop.plan_expires_at) return false;
    const expMs = Date.parse(shop.plan_expires_at);
    return Number.isFinite(expMs) && Date.now() < expMs;
  }
  if (!shop.trial_ends_at) return true;
  const endsMs = Date.parse(shop.trial_ends_at);
  return Number.isFinite(endsMs) && Date.now() < endsMs;
}

export function renderPlanExpiredHtml(shopName?: string): string {
  const safeName = (shopName || 'This shop').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch] || ch));
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Temporarily unavailable — ${safeName}</title>
  <style>
    body{margin:0;font-family:Inter,system-ui,sans-serif;background:#fbf8f2;color:#14201e;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
    .card{max-width:440px;width:100%;background:#fff;border:1px solid #e3ddd0;border-radius:26px;padding:32px;text-align:center;box-shadow:0 10px 30px rgba(20,32,30,.07)}
    .pill{display:inline-block;background:#fcebe9;color:#b42318;font-size:12px;font-weight:700;padding:6px 14px;border-radius:999px;margin-bottom:14px}
    h1{margin:0 0 8px;font-size:22px;font-weight:700}
    p{margin:0 0 20px;font-size:14.5px;color:#475753;line-height:1.5}
    .btn{display:inline-block;background:#0b6b5d;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:999px}
  </style>
</head>
<body>
  <div class="card">
    <span class="pill">Plan expired</span>
    <h1>${safeName} is currently paused</h1>
    <p>This shop&apos;s Lustre subscription has ended, so its website, digital menu, QR ordering, and rewards portal are temporarily paused.</p>
    <a class="btn" href="https://connectlustre.pages.dev/app/plans">Shop owner? Renew plan</a>
  </div>
</body>
</html>`;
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
