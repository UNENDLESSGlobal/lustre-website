import { supabaseServiceFetch, type Env } from '../../_lib/supabase.ts';

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

/**
 * Authenticated housekeeping & Supabase keepalive endpoint triggered daily by
 * the `lustre-cron` Cloudflare Worker (`0 3 * * *`).
 *
 * Actions:
 *   1. Lightweight Postgres SELECT to keep the Supabase project active (prevents 7-day idle pause)
 *   2. Calls `ai_cleanup_expired()` to purge expired AI cache & >30d usage logs
 *   3. Calls `cleanup_old_rate_limits()` to purge >3d rate-limit rows
 */
export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const expected = ctx.env.CRON_SECRET?.trim() || '';
  if (!expected) {
    return new Response(JSON.stringify({ ok: false, error: 'Cron secret not configured' }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    });
  }

  const provided = (ctx.request.headers.get('X-Cron-Secret') || '').trim();
  if (!provided || !timingSafeEqual(provided, expected)) {
    return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    });
  }

  const startedAt = Date.now();
  const [keepAliveRes, aiCleanRes, rlCleanRes] = await Promise.allSettled([
    supabaseServiceFetch<Array<{ id: string }>>(
      ctx.env,
      'subscription_plans?select=id&limit=1',
      { timeoutMs: 8000 },
    ),
    supabaseServiceFetch<null>(ctx.env, 'rpc/ai_cleanup_expired', {
      method: 'POST',
      body: '{}',
      timeoutMs: 10000,
    }),
    supabaseServiceFetch<number>(ctx.env, 'rpc/cleanup_old_rate_limits', {
      method: 'POST',
      body: '{}',
      timeoutMs: 10000,
    }),
  ]);

  const dbAlive = keepAliveRes.status === 'fulfilled' && keepAliveRes.value.ok;
  const aiCleanupOk = aiCleanRes.status === 'fulfilled' && aiCleanRes.value.ok;
  const rlOk = rlCleanRes.status === 'fulfilled' && rlCleanRes.value.ok;
  const rateLimitsDeleted =
    rlCleanRes.status === 'fulfilled' && typeof rlCleanRes.value.data === 'number'
      ? rlCleanRes.value.data
      : null;

  const allOk = dbAlive && aiCleanupOk && rlOk;
  return new Response(
    JSON.stringify({
      ok: allOk,
      db_alive: dbAlive,
      ai_cleanup_ok: aiCleanupOk,
      rate_limits_cleanup_ok: rlOk,
      rate_limits_deleted: rateLimitsDeleted,
      latency_ms: Date.now() - startedAt,
      ts: new Date().toISOString(),
    }),
    {
      status: allOk ? 200 : 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    },
  );
}
