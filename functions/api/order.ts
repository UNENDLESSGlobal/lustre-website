import { buildWhatsAppLink, normalizePhone } from '../_lib/phone.ts';
import { buildWhatsAppOrderMessage } from '../_lib/public_builders.ts';
import { bumpCounter, checkRateLimit, isShopSubscriptionActive, readJsonWithLimit, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

interface OrderItemInput {
  menu_item_id?: string;
  variant?: string;
  qty?: number;
  use_points?: boolean;
}

interface OrderRpcResponse {
  duplicate: boolean;
  order: {
    id: string;
    order_number: string;
    table_label: string;
    customer_name: string;
    customer_phone_e164: string;
    note: string;
    total_inr: number;
    estimated_points: number;
  };
  items: Array<{
    name: string;
    variant: string;
    unit_price_inr: number;
    qty: number;
    line_total_inr: number;
    is_redemption: boolean;
    points_cost: number;
  }>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
  waitUntil: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const ip = ctx.request.headers.get('CF-Connecting-IP') || 'unknown';
  const parsed = await readJsonWithLimit<Record<string, unknown>>(ctx.request, 32 * 1024);
  if (!parsed.ok) {
    return new Response(JSON.stringify({ error: parsed.error }), {
      status: parsed.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const body = parsed.data;

  // Honeypot trap for bots
  if (String(body.company_hp ?? '').trim() !== '') {
    return new Response(JSON.stringify({ ok: true, bot_ignored: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const shopId = String(body.shop_id ?? '').trim();
  if (!UUID_RE.test(shopId)) {
    return new Response(JSON.stringify({ error: 'Invalid shop.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const okRate = await checkRateLimit(ctx.env, `order:${shopId}:${ip}`, 60, 12);
  if (!okRate) {
    return new Response(JSON.stringify({ error: 'Too many orders right now. Please wait a minute.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const customerName = String(body.customer_name ?? '').trim().slice(0, 80);
  const rawPhone = String(body.phone ?? '').trim();
  const phoneE164 = normalizePhone(rawPhone);
  const note = String(body.note ?? '').trim().slice(0, 300);
  const tableToken = String(body.table_token ?? '').trim().toLowerCase() || null;
  const marketingOptIn = body.marketing_opt_in === true;
  const idempotencyKey = String(body.idempotency_key ?? '').trim().slice(0, 120);

  const bDayRaw = body.birthday_day;
  const bMonthRaw = body.birthday_month;
  const bDay = typeof bDayRaw === 'number' && bDayRaw >= 1 && bDayRaw <= 31 ? Math.trunc(bDayRaw) : null;
  const bMonth = typeof bMonthRaw === 'number' && bMonthRaw >= 1 && bMonthRaw <= 12 ? Math.trunc(bMonthRaw) : null;
  const birthdayConsent = body.birthday_consent === true && bDay !== null && bMonth !== null;

  if (!customerName) {
    return new Response(JSON.stringify({ error: 'Please enter your name.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!phoneE164 || !/^\+91[6-9]\d{9}$/.test(phoneE164)) {
    return new Response(JSON.stringify({ error: 'Please enter a valid 10-digit mobile number.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (idempotencyKey.length < 8) {
    return new Response(JSON.stringify({ error: 'Missing order key. Please refresh and try again.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rawItems = Array.isArray(body.items) ? (body.items as OrderItemInput[]) : [];
  const cleanItems = rawItems
    .filter((it) => it && typeof it.menu_item_id === 'string' && UUID_RE.test(it.menu_item_id))
    .map((it) => ({
      menu_item_id: it.menu_item_id!,
      variant: typeof it.variant === 'string' ? it.variant.trim().slice(0, 60) : '',
      qty: Math.max(0, Math.min(99, Math.trunc(Number(it.qty) || 0))),
      use_points: it.use_points === true,
    }))
    .filter((it) => it.qty > 0);

  if (cleanItems.length === 0) {
    return new Response(JSON.stringify({ error: 'Your basket is empty.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const shopRes = await supabaseServiceFetch<Array<{ id: string; name: string; whatsapp_number: string; phone: string; plan?: string; trial_ends_at?: string | null; plan_expires_at?: string | null }>>(
    ctx.env,
    `shops?id=eq.${encodeURIComponent(shopId)}&status=eq.active&select=id,name,whatsapp_number,phone,plan,trial_ends_at,plan_expires_at&limit=1`,
  );
  const shop = shopRes.data?.[0];
  if (!shop) {
    return new Response(JSON.stringify({ error: 'Shop not found.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!isShopSubscriptionActive(shop)) {
    return new Response(
      JSON.stringify({ error: 'Online ordering is currently unavailable for this shop.' }),
      {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  const rpcRes = await supabaseServiceFetch<OrderRpcResponse>(ctx.env, 'rpc/create_public_order', {
    method: 'POST',
    body: JSON.stringify({
      p_shop_id: shop.id,
      p_table_token: tableToken,
      p_customer_name: customerName,
      p_phone_e164: phoneE164,
      p_note: note,
      p_marketing_opt_in: marketingOptIn,
      p_birthday_day: birthdayConsent ? bDay : null,
      p_birthday_month: birthdayConsent ? bMonth : null,
      p_birthday_consent: birthdayConsent,
      p_idempotency_key: idempotencyKey,
      p_items: cleanItems,
    }),
  });

  if (!rpcRes.ok || !rpcRes.data?.order) {
    return new Response(
      JSON.stringify({ error: 'Could not save your order right now. Please try again.' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  const { order, items, duplicate } = rpcRes.data;
  if (!duplicate) {
    ctx.waitUntil(bumpCounter(ctx.env, shop.id, 'order_sent'));
  }

  const waMessage = buildWhatsAppOrderMessage({
    shopName: shop.name,
    orderNumber: order.order_number,
    table: order.table_label || null,
    customerName: order.customer_name,
    phone: order.customer_phone_e164,
    note: order.note,
    totalOverride: order.total_inr,
    lines: (items ?? []).map((it) => ({
      name: it.name,
      variant: it.variant || undefined,
      qty: it.qty,
      price: it.unit_price_inr,
      isRedemption: it.is_redemption,
      pointsCost: it.points_cost,
    })),
  });

  const waTarget = shop.whatsapp_number || shop.phone || '';
  const whatsappUrl = waTarget ? buildWhatsAppLink(waTarget, waMessage) : '';

  return new Response(
    JSON.stringify({
      ok: true,
      duplicate: Boolean(duplicate),
      order_id: order.id,
      order_number: order.order_number,
      table_label: order.table_label || null,
      total_inr: order.total_inr,
      estimated_points: order.estimated_points,
      whatsapp_url: whatsappUrl,
      whatsapp_message: waMessage,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    },
  );
}
