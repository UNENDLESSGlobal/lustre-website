import { bumpCounter, checkRateLimit, type CounterKey, type Env } from '../_lib/supabase.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    const body = (await ctx.request.json()) as {
      shop_id?: string;
      key?: string;
    };
    const shopId = (body.shop_id ?? '').trim();
    const key = (body.key ?? '').trim();
    if (
      !UUID_RE.test(shopId) ||
      (key !== 'order_sent' &&
        key !== 'request_sent' &&
        key !== 'page_view' &&
        key !== 'items_view')
    ) {
      return new Response('Bad request', { status: 400 });
    }
    const ip = ctx.request.headers.get('CF-Connecting-IP') || 'unknown';
    const okRate = await checkRateLimit(ctx.env, `cnt:${shopId}:${ip}`, 60, 20);
    if (!okRate) {
      return new Response(JSON.stringify({ ok: false }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    await bumpCounter(ctx.env, shopId, key as CounterKey);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
