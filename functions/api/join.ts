import { buildSetCustomerCookieHeader } from '../_lib/customer_session.ts';
import { normalizeLang } from '../_lib/i18n.ts';
import { normalizePhone } from '../_lib/phone.ts';
import {
  checkRateLimit,
  isShopSubscriptionActive,
  renderPlanExpiredHtml,
  supabaseServiceFetch,
  type Env,
} from '../_lib/supabase.ts';

interface ShopRow {
  id: string;
  public_id: string;
  join_code: string;
  name?: string;
  plan?: string | null;
  trial_ends_at?: string | null;
  plan_expires_at?: string | null;
  business_type?: string;
  rules?: {
    welcomeBonus?: number;
    referralBonus?: number;
  };
  loyalty_config?: {
    referral?: {
      enabled?: boolean;
      referrerBonus?: number;
      friendBonus?: number;
      minFirstBillInr?: number;
    };
    occasions?: {
      welcomeBonus?: number;
    };
  };
}

interface CustomerRow {
  id: string;
  card_token: string;
  referred_by_customer_id?: string | null;
}

function randomToken(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function verifyTurnstile(
  secret: string,
  token: string,
  ip: string,
): Promise<boolean> {
  if (!token) return false;
  const form = new URLSearchParams();
  form.set('secret', secret);
  form.set('response', token);
  if (ip) form.set('remoteip', ip);
  const res = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    { method: 'POST', body: form },
  );
  if (!res.ok) return false;
  const json = (await res.json()) as { success?: boolean };
  return json.success === true;
}

export async function onRequestPost(ctx: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const form = await ctx.request.formData();
  const shopHandle = String(form.get('shop_handle') ?? '').trim().toLowerCase();
  const publicId = String(form.get('public_id') ?? '').trim();
  const joinCode = String(form.get('join_code') ?? '').trim();
  const lang = normalizeLang(String(form.get('lang') ?? 'en'));
  const name = String(form.get('name') ?? '').trim();
  const rawPhone = String(form.get('phone') ?? '').trim();
  const refToken = String(form.get('ref') ?? '').trim();
  const serviceConsent = form.get('consent_service') === '1';
  const marketingConsent = form.get('consent_marketing') === '1';
  const bDayRaw = String(form.get('birthday_day') ?? '').trim();
  const bMonthRaw = String(form.get('birthday_month') ?? '').trim();

  const errPath = shopHandle
    ? `/${encodeURIComponent(shopHandle)}/join`
    : publicId
      ? `/${encodeURIComponent(publicId)}/join`
      : `/j/${encodeURIComponent(joinCode)}`;

  const redirectErr = (msg: string) =>
    Response.redirect(
      new URL(
        `${errPath}?lang=${lang}&error=${encodeURIComponent(msg)}`,
        ctx.request.url,
      ).toString(),
      303,
    );

  if ((!publicId && !joinCode) || !name || name.length > 80) {
    return redirectErr('Please enter your name.');
  }

  const phoneE164 = normalizePhone(rawPhone);
  if (!phoneE164) {
    return redirectErr('Please enter a valid 10-digit Indian mobile number.');
  }

  if (!serviceConsent) {
    return redirectErr('Please agree to save your details for loyalty points.');
  }

  const ip = ctx.request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (ctx.env.TURNSTILE_SITE_KEY && ctx.env.TURNSTILE_SECRET_KEY) {
    const cfToken = String(form.get('cf-turnstile-response') ?? '');
    const valid = await verifyTurnstile(ctx.env.TURNSTILE_SECRET_KEY, cfToken, ip);
    if (!valid) {
      return redirectErr('Verification failed. Please try again.');
    }
  }

  const [ipOk, phoneOk] = await Promise.all([
    checkRateLimit(ctx.env, `join:ip:${ip}`, 60, 12),
    checkRateLimit(ctx.env, `join:phone:${phoneE164}`, 60, 4),
  ]);
  if (!ipOk || !phoneOk) {
    return redirectErr('Too many attempts. Please wait a minute and try again.');
  }

  const shopQuery = publicId
    ? `shops?public_id=eq.${encodeURIComponent(publicId)}&status=eq.active&limit=1`
    : shopHandle
      ? `shops?username=eq.${encodeURIComponent(shopHandle)}&status=eq.active&limit=1`
      : `shops?join_code=eq.${encodeURIComponent(joinCode)}&status=eq.active&limit=1`;
  const shopRes = await supabaseServiceFetch<ShopRow[]>(ctx.env, shopQuery);
  const shop = shopRes.data?.[0];
  if (!shop) {
    return new Response('Shop not found', { status: 404 });
  }
  if (!isShopSubscriptionActive(shop)) {
    return new Response(renderPlanExpiredHtml(shop.name), {
      status: 403,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    });
  }

  // Never store birthday for tuition (minors safety rule)
  const isTuition = shop.business_type === 'tuition';
  const bDay = !isTuition && bDayRaw ? Number.parseInt(bDayRaw, 10) : null;
  const bMonth = !isTuition && bMonthRaw ? Number.parseInt(bMonthRaw, 10) : null;
  const validBday =
    bDay !== null &&
    bMonth !== null &&
    bDay >= 1 &&
    bDay <= 31 &&
    bMonth >= 1 &&
    bMonth <= 12;

  const existingRes = await supabaseServiceFetch<CustomerRow[]>(
    ctx.env,
    `customers?shop_id=eq.${encodeURIComponent(shop.id)}&phone_e164=eq.${encodeURIComponent(phoneE164)}&limit=1`,
  );
  let customer = existingRes.data?.[0];
  let isNewCustomer = false;

  if (!customer) {
    isNewCustomer = true;
    let referrerId: string | null = null;
    if (refToken) {
      const refRes = await supabaseServiceFetch<CustomerRow[]>(
        ctx.env,
        `customers?shop_id=eq.${encodeURIComponent(shop.id)}&or=(card_token.eq.${encodeURIComponent(refToken)},referral_code.ilike.${encodeURIComponent(refToken)})&deleted_at=is.null&limit=1`,
      );
      referrerId = refRes.data?.[0]?.id ?? null;
    }

    const tok = randomToken();
    const refCode = tok.slice(0, 6).toUpperCase();
    const insertRes = await supabaseServiceFetch<CustomerRow[]>(
      ctx.env,
      'customers',
      {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          shop_id: shop.id,
          name,
          phone_e164: phoneE164,
          birthday_day: validBday ? bDay : null,
          birthday_month: validBday ? bMonth : null,
          card_token: tok,
          referral_code: refCode,
          referred_by_customer_id: referrerId,
          marketing_opt_in: marketingConsent,
        }),
      },
    );
    customer = insertRes.data?.[0];
    if (!customer) {
      return redirectErr('Could not register. Please try again.');
    }

    const welcomeBonus = Math.max(
      0,
      Number(shop.loyalty_config?.occasions?.welcomeBonus ?? shop.rules?.welcomeBonus ?? 1),
    );
    if (welcomeBonus > 0) {
      await supabaseServiceFetch(ctx.env, 'ledger', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify({
          shop_id: shop.id,
          customer_id: customer.id,
          type: 'welcome',
          module: 'occasions',
          points: welcomeBonus,
          actor: 'customer',
          note: 'Welcome bonus',
          idempotency_key: `welcome-${customer.id}`,
        }),
      });
    }

    const refEnabled = shop.loyalty_config?.referral?.enabled !== false;
    const minRefBill = Math.max(0, Number(shop.loyalty_config?.referral?.minFirstBillInr ?? 0));
    const refBonus = Math.max(
      0,
      Number(shop.loyalty_config?.referral?.referrerBonus ?? shop.rules?.referralBonus ?? 2),
    );
    const friendBonus = Math.max(
      0,
      Number(shop.loyalty_config?.referral?.friendBonus ?? shop.rules?.referralBonus ?? 2),
    );
    if (referrerId && referrerId !== customer.id && refEnabled) {
      await supabaseServiceFetch(ctx.env, 'loyalty_referrals', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify({
          shop_id: shop.id,
          referrer_customer_id: referrerId,
          referred_customer_id: customer.id,
          status: minRefBill > 0 ? 'pending' : 'credited',
          reward_points: refBonus,
          min_bill_inr: minRefBill,
          credited_at: minRefBill > 0 ? null : new Date().toISOString(),
        }),
      });
      if (minRefBill === 0 && (refBonus > 0 || friendBonus > 0)) {
        const rows = [];
        if (refBonus > 0) {
          rows.push({
            shop_id: shop.id,
            customer_id: referrerId,
            type: 'referral',
            module: 'referral',
            points: refBonus,
            actor: 'system',
            note: 'Referral bonus',
            idempotency_key: `ref-referrer-${customer.id}`,
          });
        }
        if (friendBonus > 0) {
          rows.push({
            shop_id: shop.id,
            customer_id: customer.id,
            type: 'referral',
            module: 'referral',
            points: friendBonus,
            actor: 'system',
            note: 'Referred friend bonus',
            idempotency_key: `ref-new-${customer.id}`,
          });
        }
        if (rows.length > 0) {
          await supabaseServiceFetch(ctx.env, 'ledger', {
            method: 'POST',
            headers: { Prefer: 'resolution=ignore-duplicates' },
            body: JSON.stringify(rows),
          });
        }
      }
    }
  } else if (marketingConsent) {
    await supabaseServiceFetch(
      ctx.env,
      `customers?id=eq.${encodeURIComponent(customer.id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          marketing_opt_in: true,
          opted_out_at: null,
          deleted_at: null,
        }),
      },
    );
  }

  await supabaseServiceFetch(ctx.env, 'consents', {
    method: 'POST',
    body: JSON.stringify([
      {
        shop_id: shop.id,
        customer_id: customer.id,
        purpose: 'service',
        granted: true,
        notice_version: isTuition ? 'v2-guardian' : 'v1',
        text_snapshot: isTuition
          ? 'As parent or guardian, I agree to save details for class loyalty points.'
          : 'Save my details so this shop can give me loyalty points.',
      },
      ...(isNewCustomer || marketingConsent
        ? [
            {
              shop_id: shop.id,
              customer_id: customer.id,
              purpose: 'marketing',
              granted: marketingConsent,
              notice_version: 'v1',
              text_snapshot: 'Send me offers on WhatsApp. I can stop any time.',
            },
          ]
        : []),
    ]),
  });

  const redirectUrl = new URL(
    `/c/${encodeURIComponent(customer.card_token)}?lang=${lang}`,
    ctx.request.url,
  );
  const headers = new Headers();
  headers.set('Location', redirectUrl.toString());
  headers.set('Cache-Control', 'no-store, private');
  headers.set('Vary', 'Cookie');
  headers.append(
    'Set-Cookie',
    buildSetCustomerCookieHeader(shop.id, customer.card_token),
  );
  return new Response(null, { status: 303, headers });
}
