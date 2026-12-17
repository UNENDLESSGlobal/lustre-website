import { normalizeLang } from '../_lib/i18n.ts';
import { renderLegalPage, renderNotFoundPage } from '../_lib/render_public.ts';

export async function onRequestGet(ctx: {
  request: Request;
  params: { doc?: string };
}): Promise<Response> {
  const url = new URL(ctx.request.url);
  const lang = normalizeLang(url.searchParams.get('lang'));
  const doc = ctx.params.doc;
  if (doc !== 'privacy' && doc !== 'terms') {
    return new Response(renderNotFoundPage(lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  return new Response(renderLegalPage({ doc, lang }), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
