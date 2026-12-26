import {
  checkRateLimit,
  isShopSubscriptionActive,
  supabaseServiceFetch,
  type Env,
} from './supabase.ts';

export interface AuthedShopContext {
  userId: string;
  shopId: string;
  shopName: string;
  plan: string;
  remainingToday: number;
  dailyLimit: number;
}

export function aiCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allow =
    origin === 'https://connectlustre.pages.dev'
      ? origin
      : 'https://connectlustre.pages.dev';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function aiJsonResponse(
  request: Request,
  body: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      ...aiCorsHeaders(request),
    },
  });
}

export async function authenticateAiRequest(
  request: Request,
  env: Env,
  shopId: string,
  task: 'chat' | 'scan_menu',
): Promise<{ ok: true; ctx: AuthedShopContext } | { ok: false; response: Response }> {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return {
      ok: false,
      response: aiJsonResponse(request, { error: 'Please sign in to use Lustre AI.' }, 401),
    };
  }
  if (!shopId || !/^[0-9a-f-]{32,36}$/i.test(shopId)) {
    return {
      ok: false,
      response: aiJsonResponse(request, { error: 'Invalid shop identifier.' }, 400),
    };
  }

  const supabaseUrl = env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return {
      ok: false,
      response: aiJsonResponse(request, { error: 'AI service configuration missing.' }, 500),
    };
  }

  // Verify the caller's Supabase Auth JWT directly against Supabase Auth
  let userId = '';
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) {
      return {
        ok: false,
        response: aiJsonResponse(request, { error: 'Session expired. Please sign in again.' }, 401),
      };
    }
    const userJson = (await userRes.json()) as { id?: string };
    userId = userJson.id || '';
  } catch {
    return {
      ok: false,
      response: aiJsonResponse(request, { error: 'Could not verify session right now.' }, 503),
    };
  }

  if (!userId) {
    return {
      ok: false,
      response: aiJsonResponse(request, { error: 'Unauthorized.' }, 401),
    };
  }

  // Confirm authenticated user owns this active shop
  const shopRes = await supabaseServiceFetch<
    Array<{
      id: string;
      name: string;
      plan?: string | null;
      trial_ends_at?: string | null;
      plan_expires_at?: string | null;
    }>
  >(
    env,
    `shops?id=eq.${encodeURIComponent(shopId)}&owner_id=eq.${encodeURIComponent(userId)}&status=eq.active&select=id,name,plan,trial_ends_at,plan_expires_at&limit=1`,
  );
  const shop = shopRes.data?.[0];
  if (!shop) {
    return {
      ok: false,
      response: aiJsonResponse(request, { error: 'Shop not found or access denied.' }, 403),
    };
  }
  if (!isShopSubscriptionActive(shop)) {
    return {
      ok: false,
      response: aiJsonResponse(
        request,
        { error: 'Your plan has ended. Renew to continue using AI features.' },
        403,
      ),
    };
  }

  // Short burst protection per shop/task (fail-closed on AI endpoints)
  const burstMax = task === 'scan_menu' ? 6 : 12;
  const burstOk = await checkRateLimit(env, `ai:${task}:${shopId}`, 60, burstMax, true);
  if (!burstOk) {
    return {
      ok: false,
      response: aiJsonResponse(
        request,
        { error: 'Too many requests in a minute. Please wait a moment.' },
        429,
      ),
    };
  }

  // Daily fair-use quota per shop (plus a cross-shop per-user cap checked atomically)
  const dailyLimit =
    task === 'scan_menu'
      ? Math.max(1, Number(env.AI_DAILY_SCAN_LIMIT || 10))
      : Math.max(1, Number(env.AI_DAILY_CHAT_LIMIT || 40));

  const sinceIso = new Date(Date.now() - 86400000).toISOString();
  const countRes = await supabaseServiceFetch<Array<{ id: string }>>(
    env,
    `ai_usage_log?shop_id=eq.${encodeURIComponent(shopId)}&task=eq.${task}&cached=eq.false&status=eq.ok&created_at=gte.${encodeURIComponent(sinceIso)}&select=id&limit=${dailyLimit + 1}`,
  );
  const used = Array.isArray(countRes.data) ? countRes.data.length : 0;
  if (used >= dailyLimit) {
    return {
      ok: false,
      response: aiJsonResponse(
        request,
        {
          error:
            task === 'scan_menu'
              ? `Daily limit of ${dailyLimit} AI menu scans reached. Try again tomorrow.`
              : `Daily limit of ${dailyLimit} AI questions reached. Try again tomorrow.`,
          remaining_today: 0,
        },
        429,
      ),
    };
  }

  return {
    ok: true,
    ctx: {
      userId,
      shopId: shop.id,
      shopName: shop.name || 'Your shop',
      plan: String(shop.plan || 'free'),
      remainingToday: Math.max(0, dailyLimit - used),
      dailyLimit,
    },
  };
}

/**
 * Atomic Postgres daily quota reservation using SELECT ... FOR UPDATE.
 * Closes BOTH concurrent burst races AND multi-shop quota multiplication.
 */
export async function reserveAiDailyQuota(
  request: Request,
  env: Env,
  ctx: AuthedShopContext,
  task: 'chat' | 'scan_menu',
): Promise<{ ok: true; remainingToday: number } | { ok: false; response: Response }> {
  const userDailyLimit =
    task === 'scan_menu'
      ? Math.max(ctx.dailyLimit, 15)
      : Math.max(ctx.dailyLimit, 60);
  try {
    const res = await supabaseServiceFetch<{
      allowed?: boolean;
      reason?: string;
      remaining_shop?: number;
    }>(env, 'rpc/reserve_ai_daily_quota', {
      method: 'POST',
      body: JSON.stringify({
        p_shop_id: ctx.shopId,
        p_user_id: ctx.userId,
        p_task: task,
        p_shop_limit: ctx.dailyLimit,
        p_user_limit: userDailyLimit,
      }),
      timeoutMs: 4000,
    });
    if (!res.ok || !res.data || res.data.allowed !== true) {
      const isUserCap = res.data?.reason === 'user_daily_limit';
      return {
        ok: false,
        response: aiJsonResponse(
          request,
          {
            error: isUserCap
              ? `Account daily AI limit (${userDailyLimit}) reached across your shops. Try again tomorrow.`
              : task === 'scan_menu'
                ? `Daily limit of ${ctx.dailyLimit} AI menu scans reached. Try again tomorrow.`
                : `Daily limit of ${ctx.dailyLimit} AI questions reached. Try again tomorrow.`,
            remaining_today: 0,
          },
          429,
        ),
      };
    }
    return {
      ok: true,
      remainingToday: Math.max(0, Number(res.data.remaining_shop ?? ctx.remainingToday - 1)),
    };
  } catch {
    return {
      ok: false,
      response: aiJsonResponse(
        request,
        { error: 'AI quota check temporarily unavailable. Please retry in a moment.' },
        503,
      ),
    };
  }
}
