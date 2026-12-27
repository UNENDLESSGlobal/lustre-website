import { escapeHtml } from './_lib/html.ts';
import { getPublicBaseUrl, supabaseServiceFetch, type Env } from './_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const base = getPublicBaseUrl(ctx.env, new URL(ctx.request.url).origin);
  const res = await supabaseServiceFetch<
    Array<{ username?: string | null; public_id: string; updated_at?: string }>
  >(
    ctx.env,
    'shops?status=eq.active&select=username,public_id,updated_at&limit=500',
  );

  const staticPages: Array<[string, string, string]> = [
    ['/', 'weekly', '1.0'],
    ['/download', 'weekly', '0.9'],
    ['/guides', 'weekly', '0.9'],
    ['/guides/what-is-lustre-qr-menu-whatsapp-ordering-loyalty', 'monthly', '0.85'],
    ['/guides/permanent-table-qr-codes-a4-table-tents', 'monthly', '0.8'],
    ['/guides/ai-menu-photo-scanner-english-hindi-bengali', 'monthly', '0.8'],
    ['/guides/birthday-offer-verification-prevent-discount-scams', 'monthly', '0.8'],
    ['/guides/lustre-vs-commission-food-delivery-apps', 'monthly', '0.8'],
    ['/guides/how-to-install-lustre-android-web-app', 'monthly', '0.85'],
    ['/products', 'weekly', '0.8'],
    ['/products/instagram', 'monthly', '0.7'],
    ['/products/whatsapp', 'monthly', '0.7'],
    ['/products/google-reviews', 'monthly', '0.7'],
    ['/products/customised', 'monthly', '0.7'],
    ['/support', 'monthly', '0.7'],
    ['/privacy', 'monthly', '0.6'],
    ['/terms', 'monthly', '0.6'],
  ];
  const urls = staticPages.map(
    ([p, freq, prio]) =>
      `<url><loc>${escapeHtml(`${base}${p}`)}</loc><changefreq>${freq}</changefreq><priority>${prio}</priority></url>`,
  );

  for (const s of res.data ?? []) {
    const handle = (s.username || s.public_id || '').trim();
    if (!handle) continue;
    urls.push(
      `<url><loc>${escapeHtml(`${base}/${encodeURIComponent(handle)}`)}</loc>${s.updated_at ? `<lastmod>${escapeHtml(s.updated_at.slice(0, 10))}</lastmod>` : ''}<changefreq>daily</changefreq><priority>0.8</priority></url>`,
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
