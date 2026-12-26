import { aiCorsHeaders, aiJsonResponse, authenticateAiRequest, reserveAiDailyQuota } from '../../_lib/ai_auth.ts';
import { logAiUsage, runWithFallback, type AiMessage } from '../../_lib/ai_router.ts';
import {
  buildDeterministicCharts,
  buildDeterministicKpis,
  buildOutOfScopeRefusal,
  buildSystemPrompt,
  classifyQuestion,
  extractCharts,
  stripChartJson,
  tryLocalSetupAnswer,
  type ChartSpec,
  type KpiCard,
} from '../../_lib/ai_skills.ts';
import { readJsonWithLimit, supabaseServiceFetch, type Env } from '../../_lib/supabase.ts';

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function redactPiiForAi(text: string): string {
  return text
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[email]')
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, '[phone]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:[\s-]?\d{4})?\b/g, '[number]');
}

function trimHistory(raw: unknown): AiMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m): m is { role: string; content: string } => Boolean(m && typeof m === 'object'))
    .slice(-3) // compact 3-turn sliding window to minimize input tokens
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: redactPiiForAi(
        stripChartJson(String(m.content || ''))
          .trim()
          .slice(0, m.role === 'assistant' ? 240 : 220),
      ),
    }))
    .filter((m) => m.content.length > 0);
}

function mergeCharts(primary: ChartSpec[], extra: ChartSpec[]): ChartSpec[] {
  const seen = new Set<string>();
  const out: ChartSpec[] = [];
  for (const c of [...primary, ...extra]) {
    const key = c.title.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
    if (out.length >= 4) break;
  }
  return out;
}

export async function onRequestOptions(ctx: { request: Request }): Promise<Response> {
  return new Response(null, { status: 204, headers: aiCorsHeaders(ctx.request) });
}

export async function onRequestPost(ctx: { request: Request; env: Env }): Promise<Response> {
  const authHeader = ctx.request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ') || authHeader.slice(7).trim().length === 0) {
    return aiJsonResponse(ctx.request, { error: 'Please sign in to use Lustre AI.' }, 401);
  }

  const parsedBody = await readJsonWithLimit<{
    shop_id?: string;
    question?: string;
    history?: unknown;
    days?: number;
  }>(ctx.request, 16 * 1024);
  if (!parsedBody.ok) {
    return aiJsonResponse(ctx.request, { error: parsedBody.error }, parsedBody.status);
  }
  const body = parsedBody.data;

  const shopId = String(body.shop_id || '').trim();
  const question = String(body.question || '').trim().slice(0, 600);
  if (!question) {
    return aiJsonResponse(ctx.request, { error: 'Please type a question.' }, 400);
  }

  const auth = await authenticateAiRequest(ctx.request, ctx.env, shopId, 'chat');
  if (!auth.ok) return auth.response;

  const plan = classifyQuestion(question, body.days);

  // Deterministic 0-token refusal for out-of-scope questions — never call any LLM,
  // never output off-topic code/trivia/jokes, and do not consume daily AI quota.
  if (plan.task === 'out_of_scope') {
    await logAiUsage(ctx.env, {
      shopId,
      task: 'chat',
      skill: 'out_of_scope',
      provider: 'local_guard',
      model: 'deterministic',
      keyHash: 'none',
      cached: true,
      status: 'ok',
    });
    return aiJsonResponse(ctx.request, {
      answer: buildOutOfScopeRefusal(auth.ctx.shopName),
      charts: [],
      kpis: [],
      skill: 'out_of_scope',
      cached: true,
      remaining_today: auth.ctx.remainingToday,
      model_tag: 'lustre-guard',
    });
  }

  const payload: Record<string, unknown> = {};

  if (plan.needsDb) {
    const skills = plan.extra ? [plan.primary, plan.extra] : [plan.primary];
    const results = await Promise.all(
      skills.map((s) =>
        supabaseServiceFetch<Record<string, unknown>>(ctx.env, 'rpc/ai_get_skill_payload', {
          method: 'POST',
          body: JSON.stringify({ p_shop_id: shopId, p_skill: s, p_days: plan.days }),
          timeoutMs: 6000,
        }),
      ),
    );
    skills.forEach((s, idx) => {
      if (results[idx]?.data && typeof results[idx].data === 'object') {
        Object.assign(payload, skills.length === 1 ? results[idx].data : { [s]: results[idx].data });
      }
    });
  }

  const autoCharts = plan.needsDb ? buildDeterministicCharts(plan, payload) : [];
  const autoKpis: KpiCard[] = plan.needsDb ? buildDeterministicKpis(plan, payload) : [];
  const skillLabel = plan.extra ? `${plan.primary}+${plan.extra}` : plan.primary;

  // Deterministic 0-token fast-path for setup checklist status questions
  const localAnswer = tryLocalSetupAnswer(question, plan, payload);
  if (localAnswer) {
    await logAiUsage(ctx.env, {
      shopId,
      task: 'chat',
      skill: skillLabel,
      provider: 'local_skill',
      model: 'deterministic',
      keyHash: 'none',
      cached: true,
      status: 'ok',
    });
    return aiJsonResponse(ctx.request, {
      answer: localAnswer,
      charts: autoCharts,
      kpis: autoKpis,
      skill: skillLabel,
      cached: true,
      remaining_today: auth.ctx.remainingToday,
      model_tag: 'lustre-skill',
    });
  }

  // Cache lookup keyed by shop + skill + normalized question + data fingerprint
  const normalizedQ = question.toLowerCase().replace(/\s+/g, ' ').trim();
  const dataFingerprint = await sha256Hex(JSON.stringify(payload));
  const cacheKey = await sha256Hex(`${shopId}|${plan.primary}|${plan.extra || ''}|${plan.days}|${normalizedQ}|${dataFingerprint}|v2`);

  try {
    const nowIso = new Date().toISOString();
    const cachedRes = await supabaseServiceFetch<
      Array<{ response_json: { answer: string; skill: string; charts?: ChartSpec[]; kpis?: KpiCard[] } }>
    >(
      ctx.env,
      `ai_response_cache?cache_key=eq.${encodeURIComponent(cacheKey)}&expires_at=gt.${encodeURIComponent(nowIso)}&select=response_json&limit=1`,
      { timeoutMs: 2000 },
    );
    const hit = cachedRes.data?.[0]?.response_json;
    if (hit?.answer) {
      await logAiUsage(ctx.env, {
        shopId,
        task: 'chat',
        skill: skillLabel,
        provider: 'cache',
        model: 'response_cache',
        keyHash: 'none',
        cached: true,
        status: 'ok',
      });
      return aiJsonResponse(ctx.request, {
        answer: stripChartJson(hit.answer),
        charts: mergeCharts(autoCharts, hit.charts || extractCharts(hit.answer)),
        kpis: hit.kpis || autoKpis,
        skill: skillLabel,
        cached: true,
        remaining_today: auth.ctx.remainingToday,
        model_tag: 'cached',
      });
    }
  } catch {
    // Proceed without cache
  }

  // Atomic Postgres quota reservation right before calling any upstream LLM
  // (prevents parallel burst race conditions & multi-shop quota multiplication).
  const quota = await reserveAiDailyQuota(ctx.request, ctx.env, auth.ctx, 'chat');
  if (!quota.ok) return quota.response;

  const systemPrompt = buildSystemPrompt(auth.ctx.shopName, plan, payload);
  const history = trimHistory(body.history);
  const safeQuestion = redactPiiForAi(question);

  try {
    const res = await runWithFallback(ctx.env, {
      task: plan.task === 'out_of_scope' ? 'setup_qa' : plan.task,
      shopId,
      skill: skillLabel,
      systemPrompt,
      userPrompt: safeQuestion,
      history,
      maxTokens: plan.task === 'out_of_scope' ? 200 : plan.task === 'setup_qa' ? 380 : 480,
      timeoutMs: 14000,
    });

    const charts = mergeCharts(autoCharts, extractCharts(res.text));
    const cleanAnswer = stripChartJson(res.text);
    const ttlMinutes = plan.needsDb ? 15 : 60 * 24;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60000).toISOString();
    try {
      await supabaseServiceFetch(ctx.env, 'ai_response_cache', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          cache_key: cacheKey,
          shop_id: shopId,
          skill: skillLabel,
          response_json: { answer: cleanAnswer, skill: skillLabel, charts, kpis: autoKpis },
          expires_at: expiresAt,
        }),
        timeoutMs: 2000,
      });
    } catch {
      // Best-effort cache write
    }

    return aiJsonResponse(ctx.request, {
      answer: cleanAnswer,
      charts,
      kpis: autoKpis,
      skill: skillLabel,
      cached: false,
      remaining_today: quota.remainingToday,
      model_tag: 'lustre-ai',
    });
  } catch (err) {
    const code = err instanceof Error && err.message === 'NO_AI_PROVIDERS_CONFIGURED' ? 503 : 502;
    return aiJsonResponse(
      ctx.request,
      {
        error:
          code === 503
            ? 'AI assistant is not configured yet on the server. Please try again shortly.'
            : 'All AI providers are temporarily busy. Please try again in a moment.',
      },
      code,
    );
  }
}
