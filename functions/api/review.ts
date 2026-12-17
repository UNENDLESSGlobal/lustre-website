import { normalizeLang } from '../_lib/i18n.ts';
import { checkRateLimit, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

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
    const body = (await ctx.request.json().catch(() => ({}))) as Record<string, unknown>;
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

  if (!shopId || !name || name.length > 80) {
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
