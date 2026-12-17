import { getShopHandle } from '../_lib/public_id.ts';
import { supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { code?: string };
}): Promise<Response> {
  const url = new URL(ctx.request.url);
  const code = (ctx.params.code ?? '').trim();
  if (!code) return new Response('Not found', { status: 404 });

  const res = await supabaseServiceFetch<Array<{ public_id: string; username?: string | null }>>(
    ctx.env,
    `shops?join_code=eq.${encodeURIComponent(code)}&status=eq.active&select=public_id,username&limit=1`,
  );
  const shop = res.data?.[0];
  if (!shop) return new Response('Not found', { status: 404 });

  const target = new URL(`/${encodeURIComponent(getShopHandle(shop))}/join`, url.origin);
  url.searchParams.forEach((v, k) => target.searchParams.set(k, v));
  return Response.redirect(target.toString(), 301);
}
