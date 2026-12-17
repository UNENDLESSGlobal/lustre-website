import { normalizePhone } from '../_lib/phone.ts';
import { checkRateLimit, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

const VALID_TYPES = new Set(['enquiry', 'booking', 'quote', 'demo', 'order', 'catering', 'table']);

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const ip = ctx.request.headers.get('CF-Connecting-IP') || 'unknown';
  const body = (await ctx.request.json().catch(() => ({}))) as Record<string, unknown>;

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
  const details = body.details && typeof body.details === 'object' ? body.details : {};

  if (!shopId || !customerName) {
    return new Response(JSON.stringify({ error: 'Name is required.' }), {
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
