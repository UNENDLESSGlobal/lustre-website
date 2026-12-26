import { normalizeLang } from '../_lib/i18n.ts';
import { checkRateLimit, isShopSubscriptionActive, readJsonWithLimit, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const ip = ctx.request.headers.get('CF-Connecting-IP') || 'unknown';
  const contentType = ctx.request.headers.get('Content-Type') || '';
  let shopId = '';
  let shopHandle = '';
  let name = '';
  let comment = '';
  let ratingRaw = 5;
  let hp = '';
  let lang = 'en';

  if (contentType.includes('application/json')) {
    const parsed = await readJsonWithLimit<Record<string, unknown>>(ctx.request, 8 * 1024);
    if (!parsed.ok) {
      return new Response(JSON.stringify({ error: parsed.error }), {
        status: parsed.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const body = parsed.data;
    shopId = String(body.shop_id ?? '').trim();
    shopHandle = String(body.shop_handle ?? '').trim();
    name = String(body.name ?? '').trim();
    comment = String(body.comment ?? '').trim();
    ratingRaw = Number(body.rating ?? 5);
    hp = String(body.website_url ?? '').trim();
    lang = String(body.lang ?? 'en');
  } else {
    const form = await ctx.request.formData();
    shopId = String(form.get('shop_id') ?? '').trim();
    shopHandle = String(form.get('shop_handle') ?? '').trim();
    name = String(form.get('name') ?? '').trim();
    comment = String(form.get('comment') ?? '').trim();
    ratingRaw = Number(form.get('rating') ?? 5);
    hp = String(form.get('website_url') ?? '').trim();
    lang = String(form.get('lang') ?? 'en');
  }

  const normalizedLang = normalizeLang(lang);
  const backPath = shopHandle ? `/${encodeURIComponent(shopHandle)}/rate` : '/';

  if (hp) {
    return contentType.includes('application/json')
      ? new Response(JSON.stringify({ ok: true }), { status: 200 })
      : Response.redirect(new URL(`${backPath}?lang=${normalizedLang}&submitted=1`, ctx.request.url).toString(), 303);
  }

  if (!UUID_RE.test(shopId) || !name || name.length > 80) {
    return new Response(JSON.stringify({ error: 'Name and shop are required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const okRate = await checkRateLimit(ctx.env, `review:${shopId}:${ip}`, 120, 4);
  if (!okRate) {
    return new Response(JSON.stringify({ error: 'Too many submissions. Please wait a moment.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const shopRes = await supabaseServiceFetch<
    Array<{ id: string; plan?: string | null; trial_ends_at?: string | null; plan_expires_at?: string | null }>
  >(
    ctx.env,
    `shops?id=eq.${encodeURIComponent(shopId)}&status=eq.active&select=id,plan,trial_ends_at,plan_expires_at&limit=1`,
  );
  const shop = shopRes.data?.[0];
  if (!shop) {
    return new Response(JSON.stringify({ error: 'Shop not found.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!isShopSubscriptionActive(shop)) {
    return new Response(JSON.stringify({ error: 'Reviews are currently paused for this shop.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rating = Number.isFinite(ratingRaw) ? Math.min(5, Math.max(1, Math.round(ratingRaw))) : 5;
  await supabaseServiceFetch(ctx.env, 'shop_reviews', {
    method: 'POST',
    body: JSON.stringify({
      shop_id: shopId,
      reviewer_name: name.slice(0, 80),
      rating,
      comment: comment.slice(0, 600),
      status: 'pending',
      featured: false,
      source: 'customer_link',
    }),
  });

  if (contentType.includes('application/json')) {
    return new Response(JSON.stringify({ ok: true, status: 'pending' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return Response.redirect(
    new URL(`${backPath}?lang=${normalizedLang}&submitted=1`, ctx.request.url).toString(),
    303,
  );
}
