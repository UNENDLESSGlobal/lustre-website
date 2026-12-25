import { supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

/**
 * Lightweight health check endpoint for uptime monitors (UptimeRobot, BetterStack).
 * Never exposes secrets or PII — reports database reachability & latency only.
 */
export async function onRequestGet(ctx: { env: Env }): Promise<Response> {
  const startedAt = Date.now();
  let dbOk = false;
  let dbStatus = 0;

  try {
    const res = await supabaseServiceFetch<Array<{ id: string }>>(
      ctx.env,
      'shops?select=id&limit=1',
      { timeoutMs: 4000 },
    );
    dbOk = res.ok;
    dbStatus = res.status;
  } catch {
    dbOk = false;
    dbStatus = 0;
  }

  const latencyMs = Date.now() - startedAt;
  const payload = {
    status: dbOk ? 'ok' : 'degraded',
    db_ok: dbOk,
    db_status: dbStatus,
    latency_ms: latencyMs,
    ts: new Date().toISOString(),
  };

  return new Response(JSON.stringify(payload), {
    status: dbOk ? 200 : 503,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
    },
  });
}
