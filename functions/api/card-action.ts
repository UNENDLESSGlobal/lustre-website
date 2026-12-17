import { normalizeLang } from '../_lib/i18n.ts';
import { supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

interface CustomerRow {
  id: string;
  shop_id: string;
  card_token: string;
}

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const form = await ctx.request.formData();
  const token = String(form.get('card_token') ?? '').trim();
  const action = String(form.get('action') ?? '').trim();
  const lang = normalizeLang(String(form.get('lang') ?? 'en'));

  if (!token) return new Response('Bad request', { status: 400 });

  const custRes = await supabaseServiceFetch<CustomerRow[]>(
    ctx.env,
    `customers?card_token=eq.${encodeURIComponent(token)}&deleted_at=is.null&limit=1`,
  );
  const customer = custRes.data?.[0];
  if (!customer) return new Response('Not found', { status: 404 });

  let notice = '';
  if (action === 'opt_out') {
    await supabaseServiceFetch(
      ctx.env,
      `customers?id=eq.${encodeURIComponent(customer.id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          marketing_opt_in: false,
          opted_out_at: new Date().toISOString(),
        }),
      },
    );
    await supabaseServiceFetch(ctx.env, 'consents', {
      method: 'POST',
      body: JSON.stringify({
        shop_id: customer.shop_id,
        customer_id: customer.id,
        purpose: 'marketing',
        granted: false,
        notice_version: 'v1',
        text_snapshot: 'Customer opted out from digital loyalty card.',
      }),
    });
    notice = 'WhatsApp offers stopped.';
  } else if (action === 'delete_request') {
    await supabaseServiceFetch(ctx.env, 'audit_log', {
      method: 'POST',
      body: JSON.stringify({
        shop_id: customer.shop_id,
        actor: 'customer',
        action: 'deletion_requested',
        detail: { customer_id: customer.id },
      }),
    });
    notice = 'Deletion request sent to the shop owner.';
  }

  return Response.redirect(
    new URL(
      `/c/${encodeURIComponent(token)}?lang=${lang}&notice=${encodeURIComponent(notice)}`,
      ctx.request.url,
    ).toString(),
    303,
  );
}
