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

  const staticPaths = ['/', '/products', '/privacy', '/terms'];
  const urls = staticPaths.map(
    (p) => `<url><loc>${escapeHtml(`${base}${p}`)}</loc><changefreq>weekly</changefreq></url>`,
  );

  for (const s of res.data ?? []) {
    const handle = (s.username || s.public_id || '').trim();
    if (!handle) continue;
    urls.push(
      `<url><loc>${escapeHtml(`${base}/${encodeURIComponent(handle)}`)}</loc>${s.updated_at ? `<lastmod>${escapeHtml(s.updated_at.slice(0, 10))}</lastmod>` : ''}<changefreq>daily</changefreq></url>`,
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
