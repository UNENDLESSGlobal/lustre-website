import {
  buildClearStaleTokenScript,
  buildSetCustomerCookieHeader,
  isValidCustomerToken,
} from '../_lib/customer_session.ts';
import { normalizeLang } from '../_lib/i18n.ts';
import {
  renderCustomerCardPage,
  renderNotFoundPage,
  type PublicCustomer,
  type PublicPass,
  type PublicReward,
  type PublicShop,
} from '../_lib/render_public.ts';
import {
  getPublicBaseUrl,
  isShopSubscriptionActive,
  renderPlanExpiredHtml,
  supabaseServiceFetch,
  type Env,
} from '../_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { token?: string };
}): Promise<Response> {
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  const notice = url.searchParams.get('notice')?.trim() || undefined;
  const token = (ctx.params.token ?? '').trim();

  if (!isValidCustomerToken(token)) {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    });
  }

  const custRes = await supabaseServiceFetch<(PublicCustomer & { shop_id: string })[]>(
    ctx.env,
    `customers?card_token=eq.${encodeURIComponent(token)}&deleted_at=is.null&limit=1`,
  );
  const customer = custRes.data?.[0];
  if (!customer) {
    return new Response(
      renderNotFoundPage(lang, buildClearStaleTokenScript(token)),
      {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, private',
          'Vary': 'Cookie',
        },
      },
    );
  }

  const [shopRes, rewardsRes, ledgerRes, passesRes] = await Promise.all([
    supabaseServiceFetch<PublicShop[]>(
      ctx.env,
      `shops?id=eq.${encodeURIComponent(customer.shop_id)}&status=eq.active&limit=1`,
    ),
    supabaseServiceFetch<PublicReward[]>(
      ctx.env,
      `rewards?shop_id=eq.${encodeURIComponent(customer.shop_id)}&active=eq.true&order=sort.asc`,
    ),
    supabaseServiceFetch<Array<{ points: number; stamps_delta?: number; wallet_delta?: number; type: string; note: string; created_at: string; expires_at?: string | null }>>(
      ctx.env,
      `ledger?customer_id=eq.${encodeURIComponent(customer.id)}&order=created_at.desc&limit=30`,
    ),
    supabaseServiceFetch<PublicPass[]>(
      ctx.env,
      `loyalty_passes?customer_id=eq.${encodeURIComponent(customer.id)}&status=eq.active&order=created_at.desc`,
    ),
  ]);

  const shop = shopRes.data?.[0];
  if (!shop) {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  if (!isShopSubscriptionActive(shop)) {
    return new Response(renderPlanExpiredHtml(shop.name), {
      status: 403,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    });
  }

  const entries = ledgerRes.data ?? [];
  const pointsBalance = customer.points_balance ?? entries.reduce((sum, r) => sum + (Number(r.points) || 0), 0);
  const stampsBalance = customer.stamps_balance ?? entries.reduce((sum, r) => sum + (Number(r.stamps_delta) || 0), 0);
  const walletBalance = customer.wallet_balance_inr ?? entries.reduce((sum, r) => sum + (Number(r.wallet_delta) || 0), 0);
  const baseUrl = getPublicBaseUrl(ctx.env, url.origin);

  const html = await renderCustomerCardPage({
    shop,
    customer,
    pointsBalance,
    stampsBalance,
    walletBalance,
    passes: passesRes.data ?? [],
    recentLedger: entries.slice(0, 8),
    rewards: rewardsRes.data ?? [],
    baseUrl,
    lang,
    notice,
  });

  const headers = new Headers();
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store, private');
  headers.set('Vary', 'Cookie');
  headers.append(
    'Set-Cookie',
    buildSetCustomerCookieHeader(shop.id, customer.card_token),
  );

  return new Response(html, { status: 200, headers });
}
