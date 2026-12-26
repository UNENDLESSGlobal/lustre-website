import { normalizeLang } from '../_lib/i18n.ts';
import { isShopIdentifier } from '../_lib/public_id.ts';
import { renderRestaurantSimpleWebsite } from '../_lib/render_restaurant_simple.ts';
import {
  renderNotFoundPage,
  renderPublicShopWebsite,
  type PublicItem,
  type PublicItemGroup,
  type PublicMediaItem,
  type PublicReview,
  type PublicReward,
  type PublicShop,
  type PublicWebsite,
} from '../_lib/render_public.ts';
import {
  bumpCounter,
  getPublicBaseUrl,
  isShopSubscriptionActive,
  renderPlanExpiredHtml,
  resolveShopByIdentifier,
  supabaseServiceFetch,
  type Env,
} from '../_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { id?: string };
  next: () => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const id = (ctx.params.id ?? '').trim().toLowerCase();
  if (!isShopIdentifier(id)) {
    return ctx.next();
  }

  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  const cacheStorage = (globalThis as { caches?: { default?: Cache } }).caches;
  const cache = cacheStorage?.default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  const cached = cache ? await cache.match(cacheKey) : undefined;

  try {
    const resolved = await resolveShopByIdentifier<PublicShop>(ctx.env, id);
    if (!resolved.ok && cached) {
      return cached;
    }
    if (resolved.redirectToUsername) {
      const target = new URL(`/${encodeURIComponent(resolved.redirectToUsername)}`, url.origin);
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
    if (!isShopSubscriptionActive(shop)) {
      return new Response(renderPlanExpiredHtml(shop.name), {
        status: 403,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, private',
        },
      });
    }

    const [siteRes, rewardsRes, catsRes, itemsRes, mediaRes, reviewsRes, driveRes] = await Promise.all([
      supabaseServiceFetch<PublicWebsite[]>(
        ctx.env,
        `websites?shop_id=eq.${encodeURIComponent(shop.id)}&published=eq.true&limit=1`,
      ),
      supabaseServiceFetch<PublicReward[]>(
        ctx.env,
        `rewards?shop_id=eq.${encodeURIComponent(shop.id)}&active=eq.true&order=sort.asc`,
      ),
      supabaseServiceFetch<PublicItemGroup[]>(
        ctx.env,
        `menu_categories?shop_id=eq.${encodeURIComponent(shop.id)}&deleted_at=is.null&order=sort_order.asc`,
      ),
      supabaseServiceFetch<PublicItem[]>(
        ctx.env,
        `menu_items?shop_id=eq.${encodeURIComponent(shop.id)}&is_available=eq.true&deleted_at=is.null&order=sort_order.asc`,
      ),
      supabaseServiceFetch<PublicMediaItem[]>(
        ctx.env,
        `media_files?shop_id=eq.${encodeURIComponent(shop.id)}&is_public=eq.true&is_missing=eq.false&order=sort_order.asc`,
      ),
      supabaseServiceFetch<PublicReview[]>(
        ctx.env,
        `shop_reviews?shop_id=eq.${encodeURIComponent(shop.id)}&status=eq.approved&order=featured.desc,created_at.desc&limit=30`,
      ),
      supabaseServiceFetch<Array<{ status: string }>>(
        ctx.env,
        `drive_connections?shop_id=eq.${encodeURIComponent(shop.id)}&status=eq.connected&select=status&limit=1`,
      ),
    ]);

    const website = siteRes.data?.[0];
    if (!website) {
      return new Response(renderNotFoundPage(lang), {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    const driveConnected = (driveRes.data?.length ?? 0) > 0;
    const visibleMedia = (mediaRes.data ?? []).filter(
      (m) => m.source_type === 'youtube' || driveConnected,
    );
    const reviews = reviewsRes.data ?? [];
    const avg =
      reviews.length > 0
        ? Number(
            (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1),
          )
        : null;

    ctx.waitUntil(bumpCounter(ctx.env, shop.id, 'page_view'));

    const bType = (shop.business_type ?? shop.category ?? '').toLowerCase();
    const orderingDisabled = !isShopSubscriptionActive(shop);
    const html = (bType === 'restaurant' || bType === 'cafe')
      ? renderRestaurantSimpleWebsite({
          shop,
          website,
          groups: catsRes.data ?? [],
          items: itemsRes.data ?? [],
          baseUrl: getPublicBaseUrl(ctx.env, url.origin),
          orderingDisabled,
        })
      : await renderPublicShopWebsite({
          shop,
          website,
          rewards: rewardsRes.data ?? [],
          groups: catsRes.data ?? [],
          items: itemsRes.data ?? [],
          media: visibleMedia,
          reviews,
          ratingSummary: { average: avg, count: reviews.length },
          baseUrl: getPublicBaseUrl(ctx.env, url.origin),
          lang,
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
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}
