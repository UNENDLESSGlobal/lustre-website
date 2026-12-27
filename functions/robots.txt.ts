import { getPublicBaseUrl, type Env } from './_lib/supabase.ts';

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const base = getPublicBaseUrl(ctx.env, new URL(ctx.request.url).origin);
  const txt = `User-agent: Googlebot
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: Google-Extended
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: Bingbot
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: GPTBot
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: OAI-SearchBot
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: PerplexityBot
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: ClaudeBot
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: Applebot-Extended
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

User-agent: *
Allow: /
Disallow: /api/
Disallow: /app
Disallow: /admin

Sitemap: ${base}/sitemap.xml
`;
  return new Response(txt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
