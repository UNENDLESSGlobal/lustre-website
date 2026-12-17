import { normalizeLang } from './_lib/i18n.ts';
import { renderLegalPage } from './_lib/render_public.ts';

export async function onRequestGet(ctx: {
  request: Request;
}): Promise<Response> {
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  return new Response(renderLegalPage({ doc: 'privacy', lang }), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
