import { normalizeLang } from '../../_lib/i18n.ts';
import { isShopIdentifier } from '../../_lib/public_id.ts';
import { renderRestaurantSimpleWebsite } from '../../_lib/render_restaurant_simple.ts';
import {
  renderNotFoundPage,
  renderPublicItemsPage,
  type PublicItem,
  type PublicItemGroup,
  type PublicShop,
  type PublicWebsite,
} from '../../_lib/render_public.ts';
import {
  bumpCounter,
  getPublicBaseUrl,
  isShopSubscriptionActive,
  renderPlanExpiredHtml,
  resolveShopByIdentifier,
  supabaseServiceFetch,
  type Env,
} from '../../_lib/supabase.ts';

const TABLE_TOKEN_RE = /^[a-z0-9]{6,32}$/i;

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { id?: string; token?: string };
  next: () => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const id = (ctx.params.id ?? '').trim().toLowerCase();
  if (!isShopIdentifier(id)) {
    return ctx.next();
  }

  const rawToken = (ctx.params.token ?? '').trim().toLowerCase();
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));

  const resolved = await resolveShopByIdentifier<PublicShop>(ctx.env, id);
  if (resolved.redirectToUsername) {
    const target = new URL(
      `/${encodeURIComponent(resolved.redirectToUsername)}/t/${encodeURIComponent(rawToken)}`,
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

  const [siteRes, catsRes, itemsRes, tableRes] = await Promise.all([
    supabaseServiceFetch<PublicWebsite[]>(
      ctx.env,
      `websites?shop_id=eq.${encodeURIComponent(shop.id)}&limit=1`,
    ),
    supabaseServiceFetch<PublicItemGroup[]>(
      ctx.env,
      `menu_categories?shop_id=eq.${encodeURIComponent(shop.id)}&deleted_at=is.null&order=sort_order.asc`,
    ),
    supabaseServiceFetch<PublicItem[]>(
      ctx.env,
      `menu_items?shop_id=eq.${encodeURIComponent(shop.id)}&is_available=eq.true&deleted_at=is.null&order=sort_order.asc`,
    ),
    TABLE_TOKEN_RE.test(rawToken)
      ? supabaseServiceFetch<Array<{ id: string; label: string; enabled: boolean }>>(
          ctx.env,
          `shop_tables?shop_id=eq.${encodeURIComponent(shop.id)}&token=eq.${encodeURIComponent(rawToken)}&deleted_at=is.null&select=id,label,enabled&limit=1`,
        )
      : Promise.resolve({ ok: true, status: 200, data: [] }),
  ]);

  const subActive = isShopSubscriptionActive(shop);
  const tableRow = tableRes.data?.[0];
  let tableLabel: string | null = null;
  let tableToken: string | null = null;
  let tableNotice: string | null = null;

  if (!subActive) {
    tableNotice = 'Table QR ordering is currently unavailable for this shop. You can still view the menu.';
  } else if (tableRow && tableRow.enabled) {
    tableLabel = tableRow.label;
    tableToken = rawToken;
  } else {
    tableNotice = tableRow && !tableRow.enabled
      ? 'This table QR is currently disabled. You can still browse the menu and order for counter pickup or takeaway.'
      : 'We could not match this table code. You can still browse the menu and order for counter pickup or takeaway.';
  }

  ctx.waitUntil(bumpCounter(ctx.env, shop.id, 'items_view'));

  const bType = (shop.business_type ?? shop.category ?? '').toLowerCase();
  const website = siteRes.data?.[0];
  const html = ((bType === 'restaurant' || bType === 'cafe') && website)
    ? renderRestaurantSimpleWebsite({
        shop,
        website,
        groups: catsRes.data ?? [],
        items: itemsRes.data ?? [],
        baseUrl: getPublicBaseUrl(ctx.env, url.origin),
        tableLabel,
        tableToken,
        tableNotice,
        orderingDisabled: !subActive,
      })
    : renderPublicItemsPage({
        shop,
        groups: catsRes.data ?? [],
        items: itemsRes.data ?? [],
        baseUrl: getPublicBaseUrl(ctx.env, url.origin),
        lang,
        tableNumber: tableLabel,
        tableLabel,
        tableToken,
        tableNotice,
      });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
