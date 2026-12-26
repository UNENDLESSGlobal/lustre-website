import { getBusinessType } from '../_lib/business_registry.ts';
import {
  buildClearCustomerCookieHeaders,
  extractCachedCustomerToken,
  verifyCachedCustomer,
} from '../_lib/customer_session.ts';
import { escapeHtml, pageShell } from '../_lib/html.ts';
import { getMessages, normalizeLang } from '../_lib/i18n.ts';
import { getShopHandle, isShopIdentifier } from '../_lib/public_id.ts';
import {
  renderJoinPage,
  renderNotFoundPage,
  renderPublicItemsPage,
  renderPublicShopWebsite,
  renderReviewSubmissionPage,
  renderShopPrivacyPage,
  renderShopRewardsPortalPage,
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

const FOCUS_SUBPAGES = new Set(['gallery', 'about', 'reviews', 'contact']);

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
  const isCacheablePage = page !== 'join' && page !== 'rate' && page !== 'rewards';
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
    if (!isShopSubscriptionActive(shop)) {
      return new Response(renderPlanExpiredHtml(shop.name), {
        status: 403,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, private',
        },
      });
    }

    if (page === 'join' || page === 'rewards') {
      const ref = url.searchParams.get('ref')?.trim() || undefined;
      const err = url.searchParams.get('error')?.trim() || undefined;
      const logout =
        url.searchParams.get('logout') === '1' ||
        url.searchParams.get('switch') === '1';
      const handle = getShopHandle(shop);
      let clearCache = logout;

      const headers = new Headers();
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('Cache-Control', 'no-store, private');
      headers.set('Vary', 'Cookie');

      if (!logout) {
        const cachedToken = extractCachedCustomerToken(
          ctx.request,
          shop.id,
          handle,
        );
        if (cachedToken) {
          const verifiedToken = await verifyCachedCustomer(
            ctx.env,
            shop.id,
            cachedToken,
          );
          if (verifiedToken) {
            const target = new URL(
              `/c/${encodeURIComponent(verifiedToken)}?lang=${encodeURIComponent(lang)}`,
              url.origin,
            );
            const redirectHeaders = new Headers();
            redirectHeaders.set('Location', target.toString());
            redirectHeaders.set('Cache-Control', 'no-store, private');
            redirectHeaders.set('Vary', 'Cookie');
            return new Response(null, { status: 302, headers: redirectHeaders });
          }
          clearCache = true;
        }
      }

      if (clearCache) {
        for (const h of buildClearCustomerCookieHeaders(shop.id, handle)) {
          headers.append('Set-Cookie', h);
        }
      }

      if (page === 'join') {
        const turnstileSiteKey =
          ctx.env.TURNSTILE_SITE_KEY && ctx.env.TURNSTILE_SECRET_KEY
            ? ctx.env.TURNSTILE_SITE_KEY
            : undefined;
        return new Response(
          renderJoinPage({
            shop,
            lang,
            refToken: ref,
            error: err,
            turnstileSiteKey,
            clearCache,
          }),
          { status: 200, headers },
        );
      }

      const rewardsRes = await supabaseServiceFetch<PublicReward[]>(
        ctx.env,
        `rewards?shop_id=eq.${encodeURIComponent(shop.id)}&active=eq.true&order=sort.asc`,
      );
      const html = await renderShopRewardsPortalPage({
        shop,
        rewards: rewardsRes.data ?? [],
        baseUrl: getPublicBaseUrl(ctx.env, url.origin),
        lang,
        notice: url.searchParams.get('notice')?.trim() || undefined,
        clearCache,
      });
      return new Response(html, { status: 200, headers });
    }

    if (page === 'privacy') {
      return new Response(renderShopPrivacyPage({ shop, lang }), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (page === 'rate') {
      const submitted = url.searchParams.get('submitted') === '1';
      return new Response(
        renderReviewSubmissionPage({ shop, lang, submitted }),
        {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        },
      );
    }

    if (page === 'size-guide') {
      const siteRes = await supabaseServiceFetch<PublicWebsite[]>(
        ctx.env,
        `websites?shop_id=eq.${encodeURIComponent(shop.id)}&published=eq.true&limit=1`,
      );
      const website = siteRes.data?.[0];
      if (!website) {
        return new Response(renderNotFoundPage(lang), {
          status: 404,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      const cfgObj = (website.config ?? website.published_config ?? {}) as Record<string, unknown>;
      const customNote = typeof cfgObj.sizeGuideNote === 'string' ? cfgObj.sizeGuideNote : '';
      const handle = getShopHandle(shop);
      const m = getMessages(lang);
      const html = pageShell({
        title: `${shop.name} — Size Guide`,
        lang,
        accentColor: shop.settings?.accent ?? shop.theme?.primary,
        footerRefSlug: handle,
        madeWithText: m.madeWithLustre,
        body: `
          <div style="margin-bottom:12px">
            <a class="badge" href="/${encodeURIComponent(handle)}?lang=${escapeHtml(lang)}">&larr; ${escapeHtml(shop.name)}</a>
          </div>
          <div class="card">
            <h1>Size &amp; Fit Guide</h1>
            ${customNote ? `<p style="white-space:pre-line">${escapeHtml(customNote)}</p>` : ''}
            <div style="overflow-x:auto;margin-top:12px">
              <table class="timetable-table">
                <thead><tr><th>Size</th><th>Chest (in / cm)</th><th>Waist (in / cm)</th><th>Hip (in / cm)</th></tr></thead>
                <tbody>
                  <tr><td><strong>S</strong></td><td>36" / 91 cm</td><td>30" / 76 cm</td><td>36" / 91 cm</td></tr>
                  <tr><td><strong>M</strong></td><td>38" / 97 cm</td><td>32" / 81 cm</td><td>38" / 97 cm</td></tr>
                  <tr><td><strong>L</strong></td><td>40" / 102 cm</td><td>34" / 86 cm</td><td>40" / 102 cm</td></tr>
                  <tr><td><strong>XL</strong></td><td>42" / 107 cm</td><td>36" / 91 cm</td><td>42" / 107 cm</td></tr>
                  <tr><td><strong>XXL</strong></td><td>44" / 112 cm</td><td>38" / 97 cm</td><td>44" / 112 cm</td></tr>
                </tbody>
              </table>
            </div>
            <p class="caption" style="margin-top:12px">How to measure: keep the measuring tape snug but relaxed horizontally across the fullest part. Message us on WhatsApp for custom tailoring or exact garment measurements.</p>
          </div>`,
      });
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (FOCUS_SUBPAGES.has(page)) {
      const [siteRes, rewardsRes, catsRes, itemsRes, mediaRes, reviewsRes, driveRes] =
        await Promise.all([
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
        (mItem) => mItem.source_type === 'youtube' || driveConnected,
      );
      const reviews = reviewsRes.data ?? [];
      const avg =
        reviews.length > 0
          ? Number(
              (
                reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
              ).toFixed(1),
            )
          : null;

      const html = await renderPublicShopWebsite({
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
        subPageFocus: page,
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

    const spec = getBusinessType(shop.business_type ?? shop.category);
    if (spec.itemsPage && page === spec.itemsPage) {
      const [catsRes, itemsRes] = await Promise.all([
        supabaseServiceFetch<PublicItemGroup[]>(
          ctx.env,
          `menu_categories?shop_id=eq.${encodeURIComponent(shop.id)}&deleted_at=is.null&order=sort_order.asc`,
        ),
        supabaseServiceFetch<PublicItem[]>(
          ctx.env,
          `menu_items?shop_id=eq.${encodeURIComponent(shop.id)}&is_available=eq.true&deleted_at=is.null&order=sort_order.asc`,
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

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
  params: { id?: string; page?: string };
}): Promise<Response> {
  const id = (ctx.params.id ?? '').trim().toLowerCase();
  const page = (ctx.params.page ?? '').trim().toLowerCase();
  if (!isShopIdentifier(id) || page !== 'rewards') {
    return new Response('Method not allowed', { status: 405 });
  }

  // Security: never reveal a customer's balance, card token, or history just
  // because someone typed their phone number on the public site.
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  const resolved = await resolveShopByIdentifier<PublicShop>(ctx.env, id);
  const shop = resolved.shop;
  if (!shop) {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  const handle = getShopHandle(shop);
  return Response.redirect(
    new URL(
      `/${encodeURIComponent(handle)}/rewards?notice=${encodeURIComponent('For your privacy, points balance and history are only available via your private card link sent by the shop.')}`,
      url.origin,
    ).toString(),
    303,
  );
}
