import { normalizePhone } from '../_lib/phone.ts';
import { checkRateLimit, isShopSubscriptionActive, readJsonWithLimit, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

const VALID_TYPES = new Set(['enquiry', 'booking', 'quote', 'demo', 'order', 'catering', 'table']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const ip = ctx.request.headers.get('CF-Connecting-IP') || 'unknown';
  const parsed = await readJsonWithLimit<Record<string, unknown>>(ctx.request, 8 * 1024);
  if (!parsed.ok) {
    return new Response(JSON.stringify({ error: parsed.error }), {
      status: parsed.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const body = parsed.data;

  if (String(body.company_hp ?? '').trim() !== '') {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const shopId = String(body.shop_id ?? '').trim();
  const rawType = String(body.enquiry_type ?? 'enquiry').trim().toLowerCase();
  const enquiryType = VALID_TYPES.has(rawType) ? rawType : 'enquiry';
  const customerName = String(body.customer_name ?? '').trim().slice(0, 80);
  const rawPhone = String(body.phone ?? '').trim();
  const phoneE164 = rawPhone ? normalizePhone(rawPhone) : '';
  const consentGranted = body.consent_granted === true;
  const details = body.details && typeof body.details === 'object' && !Array.isArray(body.details) ? body.details : {};
  const detailsJson = JSON.stringify(details);

  if (!UUID_RE.test(shopId) || !customerName) {
    return new Response(JSON.stringify({ error: 'Valid shop and name are required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (detailsJson.length > 2000) {
    return new Response(JSON.stringify({ error: 'Enquiry details are too long.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (rawPhone && !phoneE164) {
    return new Response(JSON.stringify({ error: 'Enter a valid 10-digit Indian mobile number.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (phoneE164 && !consentGranted) {
    return new Response(JSON.stringify({ error: 'Please confirm consent so the shop can contact you.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const okRate = await checkRateLimit(ctx.env, `enquiry:${shopId}:${ip}`, 60, 6);
  if (!okRate) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please wait a minute.' }), {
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
    return new Response(JSON.stringify({ error: 'Enquiries are currently paused for this shop.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const res = await supabaseServiceFetch(ctx.env, 'enquiries', {
    method: 'POST',
    body: JSON.stringify({
      shop_id: shopId,
      enquiry_type: enquiryType,
      customer_name: customerName,
      phone_e164: phoneE164 ?? '',
      details,
      consent_granted: consentGranted,
      status: 'new',
    }),
  });

  if (!res.ok) {
    return new Response(JSON.stringify({ error: 'Could not save enquiry right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
