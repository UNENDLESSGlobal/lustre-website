import { normalizeLang } from '../_lib/i18n.ts';
import {
  renderCustomerCardPage,
  renderNotFoundPage,
  type PublicCustomer,
  type PublicReward,
  type PublicShop,
} from '../_lib/render_public.ts';
import { getPublicBaseUrl, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { token?: string };
}): Promise<Response> {
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  const notice = url.searchParams.get('notice')?.trim() || undefined;
  const token = (ctx.params.token ?? '').trim();

  if (!token) {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const custRes = await supabaseServiceFetch<(PublicCustomer & { shop_id: string })[]>(
    ctx.env,
    `customers?card_token=eq.${encodeURIComponent(token)}&deleted_at=is.null&limit=1`,
  );
  const customer = custRes.data?.[0];
  if (!customer) {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const [shopRes, rewardsRes, ledgerRes] = await Promise.all([
    supabaseServiceFetch<PublicShop[]>(
      ctx.env,
      `shops?id=eq.${encodeURIComponent(customer.shop_id)}&status=eq.active&limit=1`,
    ),
    supabaseServiceFetch<PublicReward[]>(
      ctx.env,
      `rewards?shop_id=eq.${encodeURIComponent(customer.shop_id)}&active=eq.true&order=sort.asc`,
    ),
    supabaseServiceFetch<Array<{ points: number }>>(
      ctx.env,
      `ledger?customer_id=eq.${encodeURIComponent(customer.id)}&select=points`,
    ),
  ]);

  const shop = shopRes.data?.[0];
  if (!shop) {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const pointsBalance = (ledgerRes.data ?? []).reduce(
    (sum, r) => sum + (Number(r.points) || 0),
    0,
  );
  const baseUrl = getPublicBaseUrl(ctx.env, url.origin);

  const html = await renderCustomerCardPage({
    shop,
    customer,
    pointsBalance,
    rewards: rewardsRes.data ?? [],
    baseUrl,
    lang,
    notice,
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
