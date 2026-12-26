import { normalizeLang } from '../_lib/i18n.ts';
import {
  renderPublicShopWebsite,
  type PublicItem,
  type PublicItemGroup,
  type PublicMediaItem,
  type PublicReview,
  type PublicReward,
  type PublicShop,
  type PublicWebsite,
} from '../_lib/render_public.ts';
import { getPublicBaseUrl, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

/**
 * Owner-authenticated live draft preview endpoint so in-app previews
 * render through the exact same SSR template engine as live public pages.
 */
export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const authHeader = ctx.request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const baseUrl = ctx.env.SUPABASE_URL?.replace(/\/$/, '');
  const anonKey = ctx.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !baseUrl || !anonKey) {
    return new Response('Unauthorized preview request', { status: 401 });
  }

  const userRes = await fetch(`${baseUrl}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: anonKey },
  });
  if (!userRes.ok) {
    return new Response('Invalid session', { status: 401 });
  }
  const userJson = (await userRes.json().catch(() => null)) as { id?: string } | null;
  const userId = userJson?.id;
  if (!userId) {
    return new Response('Unauthorized', { status: 401 });
  }

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const body = (await ctx.request.json().catch(() => ({}))) as Record<string, unknown>;
  const shopId = String(body.shop_id ?? '').trim();
  const lang = normalizeLang(String(body.lang ?? 'en'));
  if (!UUID_RE.test(shopId)) {
    return new Response('Valid shop_id required', { status: 400 });
  }

  const shopRes = await supabaseServiceFetch<Array<PublicShop & { owner_id?: string }>>(
    ctx.env,
    `shops?id=eq.${encodeURIComponent(shopId)}&limit=1`,
  );
  const shop = shopRes.data?.[0];
  if (!shop || shop.owner_id !== userId) {
    return new Response('Forbidden', { status: 403 });
  }

  const [siteRes, rewardsRes, catsRes, itemsRes, mediaRes, reviewsRes, driveRes] = await Promise.all([
    supabaseServiceFetch<PublicWebsite[]>(ctx.env, `websites?shop_id=eq.${encodeURIComponent(shopId)}&limit=1`),
    supabaseServiceFetch<PublicReward[]>(ctx.env, `rewards?shop_id=eq.${encodeURIComponent(shopId)}&active=eq.true&order=sort.asc`),
    supabaseServiceFetch<PublicItemGroup[]>(ctx.env, `menu_categories?shop_id=eq.${encodeURIComponent(shopId)}&order=sort_order.asc`),
    supabaseServiceFetch<PublicItem[]>(ctx.env, `menu_items?shop_id=eq.${encodeURIComponent(shopId)}&is_available=eq.true&order=sort_order.asc`),
    supabaseServiceFetch<PublicMediaItem[]>(ctx.env, `media_files?shop_id=eq.${encodeURIComponent(shopId)}&is_missing=eq.false&order=sort_order.asc`),
    supabaseServiceFetch<PublicReview[]>(ctx.env, `shop_reviews?shop_id=eq.${encodeURIComponent(shopId)}&status=eq.approved&order=featured.desc,created_at.desc`),
    supabaseServiceFetch<Array<{ status: string }>>(ctx.env, `drive_connections?shop_id=eq.${encodeURIComponent(shopId)}&status=eq.connected&select=status&limit=1`),
  ]);

  const existingSite = siteRes.data?.[0] ?? {
    published: false,
    template: 'warm' as const,
    sections: [],
    services: [],
    gallery: [],
    seo_title: '',
    seo_description: '',
    google_review_url: '',
  };

  const draftWebsite: PublicWebsite = {
    ...existingSite,
    published: false,
    config: (body.draft_config as PublicWebsite['config']) ?? existingSite.draft_config ?? existingSite.config,
    seo_title: typeof body.seo_title === 'string' ? body.seo_title : existingSite.seo_title,
    seo_description: typeof body.seo_description === 'string' ? body.seo_description : existingSite.seo_description,
    google_review_url: typeof body.google_review_url === 'string' ? body.google_review_url : existingSite.google_review_url,
  };

  const driveConnected = (driveRes.data?.length ?? 0) > 0;
  const visibleMedia = (mediaRes.data ?? []).filter(
    (m) => m.source_type === 'youtube' || driveConnected,
  );
  const reviews = reviewsRes.data ?? [];
  const avg = reviews.length > 0
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : null;

  const html = await renderPublicShopWebsite({
    shop,
    website: draftWebsite,
    rewards: rewardsRes.data ?? [],
    groups: catsRes.data ?? [],
    items: itemsRes.data ?? [],
    media: visibleMedia,
    reviews,
    ratingSummary: { average: avg, count: reviews.length },
    baseUrl: getPublicBaseUrl(ctx.env, new URL(ctx.request.url).origin),
    lang,
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
