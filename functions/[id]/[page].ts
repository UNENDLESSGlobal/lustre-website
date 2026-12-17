import { getBusinessType } from '../../src/features/business-types/registry.ts';
import { normalizeLang } from '../_lib/i18n.ts';
import { isShopIdentifier } from '../_lib/public_id.ts';
import {
  renderJoinPage,
  renderNotFoundPage,
  renderPublicItemsPage,
  renderShopPrivacyPage,
  type PublicItem,
  type PublicItemGroup,
  type PublicShop,
} from '../_lib/render_public.ts';
import {
  bumpCounter,
  getPublicBaseUrl,
  resolveShopByIdentifier,
  supabaseServiceFetch,
  type Env,
} from '../_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { id?: string; page?: string };
  next: () => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const id = (ctx.params.id ?? '').trim().toLowerCase();
  if (!isShopIdentifier(id)) {
    return ctx.next();
  }

  const page = (ctx.params.page ?? '').trim().toLowerCase();
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  const cacheStorage = (globalThis as { caches?: { default?: Cache } }).caches;
  const cache = cacheStorage?.default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  const isCacheablePage = page !== 'join';
  const cached = cache && isCacheablePage ? await cache.match(cacheKey) : undefined;

  try {
    const resolved = await resolveShopByIdentifier<PublicShop>(ctx.env, id);
    if (!resolved.ok && cached) {
      return cached;
    }
    if (resolved.redirectToUsername) {
      const target = new URL(
        `/${encodeURIComponent(resolved.redirectToUsername)}/${encodeURIComponent(page)}`,
        url.origin,
      );
      url.searchParams.forEach((v, k) => target.searchParams.set(k, v));
      return Response.redirect(target.toString(), 301);
    }
    const shop = resolved.shop;
    if (!shop) {
      return new Response(renderNotFoundPage(lang), {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (page === 'join') {
      const ref = url.searchParams.get('ref')?.trim() || undefined;
      const err = url.searchParams.get('error')?.trim() || undefined;
      const turnstileSiteKey =
        ctx.env.TURNSTILE_SITE_KEY && ctx.env.TURNSTILE_SECRET_KEY
          ? ctx.env.TURNSTILE_SITE_KEY
          : undefined;
      return new Response(
        renderJoinPage({ shop, lang, refToken: ref, error: err, turnstileSiteKey }),
        {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        },
      );
    }

    if (page === 'privacy') {
      return new Response(renderShopPrivacyPage({ shop, lang }), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    const spec = getBusinessType(shop.business_type ?? shop.category);
    if (spec.itemsPage && page === spec.itemsPage) {
      const [catsRes, itemsRes] = await Promise.all([
        supabaseServiceFetch<PublicItemGroup[]>(
          ctx.env,
          `menu_categories?shop_id=eq.${encodeURIComponent(shop.id)}&order=sort_order.asc`,
        ),
        supabaseServiceFetch<PublicItem[]>(
          ctx.env,
          `menu_items?shop_id=eq.${encodeURIComponent(shop.id)}&is_available=eq.true&order=sort_order.asc`,
        ),
      ]);
      ctx.waitUntil(bumpCounter(ctx.env, shop.id, 'items_view'));

      const rawTable = url.searchParams.get('t')?.trim() ?? '';
      const tableNumber = /^[a-zA-Z0-9_-]{1,12}$/.test(rawTable) ? rawTable : null;
      const html = renderPublicItemsPage({
        shop,
        groups: catsRes.data ?? [],
        items: itemsRes.data ?? [],
        baseUrl: getPublicBaseUrl(ctx.env, url.origin),
        lang,
        tableNumber,
      });

      const response = new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300',
        },
      });
      if (cache) {
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      return response;
    }

    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}
