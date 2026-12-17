import { bumpCounter, type CounterKey, type Env } from '../_lib/supabase.ts';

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
      !shopId ||
      (key !== 'order_sent' &&
        key !== 'request_sent' &&
        key !== 'page_view' &&
        key !== 'items_view')
    ) {
      return new Response('Bad request', { status: 400 });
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
