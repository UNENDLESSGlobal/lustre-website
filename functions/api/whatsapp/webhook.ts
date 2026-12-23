import { normalizePhone } from '../../_lib/phone.ts';
import { supabaseServiceFetch, type Env } from '../../_lib/supabase.ts';

async function verifyHmacSha256(
  secret: string,
  payload: string,
  signatureHeader: string | null,
): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
  const providedHex = signatureHeader.slice(7).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const expected = new Uint8Array(sigBuf);
  const provided = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    provided[i] = Number.parseInt(providedHex.slice(i * 2, i * 2 + 2), 16);
  }
  let diff = 0;
  for (let i = 0; i < 32; i++) {
    diff |= expected[i] ^ provided[i];
  }
  return diff === 0;
}

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  if (ctx.env.WHATSAPP_CLOUD_ENABLED !== 'true') {
    return new Response('WhatsApp Cloud mode disabled', { status: 404 });
  }
  const url = new URL(ctx.request.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge') ?? '';

  if (
    mode === 'subscribe' &&
    ctx.env.WHATSAPP_VERIFY_TOKEN &&
    token === ctx.env.WHATSAPP_VERIFY_TOKEN
  ) {
    return new Response(challenge, { status: 200 });
  }
  return new Response('Forbidden', { status: 403 });
}

interface WebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          id?: string;
          from?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  if (ctx.env.WHATSAPP_CLOUD_ENABLED !== 'true') {
    return new Response(JSON.stringify({ ok: false, disabled: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rawBody = await ctx.request.text();
  if (!ctx.env.WHATSAPP_APP_SECRET) {
    return new Response('Missing app secret', { status: 500 });
  }
  const sig = ctx.request.headers.get('X-Hub-Signature-256');
  const valid = await verifyHmacSha256(
    ctx.env.WHATSAPP_APP_SECRET,
    rawBody,
    sig,
  );
  if (!valid) {
    return new Response('Invalid signature', { status: 401 });
  }

  const body = JSON.parse(rawBody) as WebhookPayload;
  const messages =
    body.entry?.flatMap((e) =>
      e.changes?.flatMap((c) => c.value?.messages ?? []) ?? [],
    ) ?? [];

  for (const msg of messages) {
    const msgId = msg.id?.trim();
    const fromPhone = msg.from ? normalizePhone(msg.from) : null;
    const text = (msg.text?.body ?? '').trim().toUpperCase();
    if (!msgId || !fromPhone || !text) continue;

    // Idempotency insert
    const seenRes = await supabaseServiceFetch<Array<{ id: string }>>(
      ctx.env,
      'whatsapp_webhook_events',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({ id: msgId }),
      },
    );
    if (!seenRes.data || seenRes.data.length === 0) continue;

    // Honour STOP opt-out messages immediately across all shops for this phone
    if (text === 'STOP' || text === 'UNSUBSCRIBE' || text === 'OPT OUT') {
      const custRows = await supabaseServiceFetch<Array<{ id: string; shop_id: string }>>(
        ctx.env,
        `customers?phone_e164=eq.${encodeURIComponent(fromPhone)}&select=id,shop_id`,
      );
      const nowIso = new Date().toISOString();
      await supabaseServiceFetch(
        ctx.env,
        `customers?phone_e164=eq.${encodeURIComponent(fromPhone)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ marketing_opt_in: false, opted_out_at: nowIso }),
        },
      );
      for (const c of custRows.data ?? []) {
        await supabaseServiceFetch(ctx.env, 'consents', {
          method: 'POST',
          body: JSON.stringify({
            shop_id: c.shop_id,
            customer_id: c.id,
            purpose: 'marketing',
            granted: false,
            text_snapshot: 'Customer replied STOP on WhatsApp',
          }),
        });
      }
      continue;
    }

    // Match shop username first, then 8-char public_id, then legacy join_code
    const rawLower = (msg.text?.body ?? '').toLowerCase();
    const handleTokens = rawLower.match(/[a-z0-9][a-z0-9-]{2,29}/g) ?? [];
    let matchedShop: { id: string; name: string } | undefined;

    for (const h of handleTokens) {
      const shopRes = await supabaseServiceFetch<Array<{ id: string; name: string }>>(
        ctx.env,
        `shops?or=(username.eq.${encodeURIComponent(h)},public_id.eq.${encodeURIComponent(h)})&status=eq.active&limit=1`,
      );
      if (shopRes.data?.[0]) {
        matchedShop = shopRes.data[0];
        break;
      }
    }

    if (!matchedShop) {
      const tokens = text.match(/[A-Z0-9]{4,12}/g) ?? [];
      for (const code of tokens) {
        const shopRes = await supabaseServiceFetch<Array<{ id: string; name: string }>>(
          ctx.env,
          `shops?join_code=eq.${encodeURIComponent(code)}&status=eq.active&limit=1`,
        );
        if (shopRes.data?.[0]) {
          matchedShop = shopRes.data[0];
          break;
        }
      }
    }

    if (matchedShop) {
      await supabaseServiceFetch(
        ctx.env,
        `customers?shop_id=eq.${encodeURIComponent(matchedShop.id)}&phone_e164=eq.${encodeURIComponent(fromPhone)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ verified_at: new Date().toISOString() }),
        },
      );

      if (ctx.env.WHATSAPP_ACCESS_TOKEN && ctx.env.WHATSAPP_PHONE_NUMBER_ID) {
        await fetch(
          `https://graph.facebook.com/v20.0/${encodeURIComponent(ctx.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${ctx.env.WHATSAPP_ACCESS_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: fromPhone.replace('+', ''),
              type: 'text',
              text: {
                body: `Welcome to ${matchedShop.name} rewards! Your mobile number is now verified.`,
              },
            }),
          },
        );
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
