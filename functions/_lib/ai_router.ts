import { supabaseServiceFetch, type Env } from './supabase.ts';
import type { AiTaskKind } from './ai_skills.ts';

export type RouterTask = 'vision_ocr' | AiTaskKind;
export type AiProviderId =
  | 'gemini'
  | 'groq'
  | 'openrouter'
  | 'mistral'
  | 'sambanova'
  | 'cohere'
  | 'nvidia'
  | 'cf_ai';

export interface AiPhotoInput {
  base64: string;
  mimeType: string;
}

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiRouterRequest {
  task: RouterTask;
  shopId: string;
  skill: string;
  systemPrompt: string;
  userPrompt: string;
  history?: AiMessage[];
  photos?: AiPhotoInput[];
  jsonMode?: boolean;
  geminiSchema?: Record<string, unknown>;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface AiRouterResult {
  text: string;
  provider: AiProviderId;
  model: string;
  keyHash: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
}

interface CandidateSlot {
  provider: AiProviderId;
  apiKey: string;
  keyHash: string;
  model: string;
  weight: number; // proportional daily free-tier headroom for even load balancing
  score: number;
}

function splitCsv(raw?: string): string[] {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function hashKeyPrefix(key: string): Promise<string> {
  if (!key || key === '__cf_binding__') return 'binding';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return Array.from(new Uint8Array(buf))
    .slice(0, 4)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getProviderModels(env: Env, provider: AiProviderId, task: RouterTask): Array<{ model: string; weight: number }> {
  const isVision = task === 'vision_ocr';
  if (provider === 'gemini') {
    const override = splitCsv(isVision ? env.AI_GEMINI_VISION_MODELS : env.AI_GEMINI_TEXT_MODELS);
    if (override.length > 0) return override.map((m, i) => ({ model: m, weight: Math.max(4, 10 - i * 2) }));
    if (isVision) {
      return [
        { model: 'gemini-2.5-flash', weight: 10 },
        { model: 'gemini-2.0-flash', weight: 8 },
      ];
    }
    if (task === 'setup_qa') {
      return [
        { model: 'gemini-2.0-flash-lite', weight: 10 },
        { model: 'gemini-2.5-flash', weight: 6 },
      ];
    }
    return [
      { model: 'gemini-2.5-flash', weight: 8 },
      { model: 'gemini-2.0-flash-lite', weight: 6 },
    ];
  }
  if (provider === 'groq') {
    const override = splitCsv(isVision ? env.AI_GROQ_VISION_MODELS : env.AI_GROQ_TEXT_MODELS);
    if (override.length > 0) return override.map((m, i) => ({ model: m, weight: Math.max(2, 5 - i) }));
    if (isVision) return [{ model: 'qwen/qwen3.8-27b', weight: 4 }];
    if (task === 'setup_qa') {
      return [
        { model: 'openai/gpt-oss-20b', weight: 6 },
        { model: 'qwen/qwen3.8-27b', weight: 4 },
      ];
    }
    return [
      { model: 'openai/gpt-oss-120b', weight: 5 },
      { model: 'qwen/qwen3.8-27b', weight: 4 },
      { model: 'openai/gpt-oss-20b', weight: 3 },
    ];
  }
  if (provider === 'openrouter') {
    const override = splitCsv(env.AI_OPENROUTER_MODELS);
    if (override.length > 0) return override.map((m) => ({ model: m, weight: 3 }));
    return [{ model: 'openrouter/free', weight: isVision ? 3 : 3 }];
  }
  if (provider === 'mistral') {
    const override = splitCsv(isVision ? env.AI_MISTRAL_VISION_MODELS : env.AI_MISTRAL_TEXT_MODELS);
    if (override.length > 0) return override.map((m) => ({ model: m, weight: 3 }));
    return [{ model: isVision ? 'pixtral-12b-2409' : 'mistral-small-latest', weight: 3 }];
  }
  if (provider === 'sambanova') {
    const override = splitCsv(env.AI_SAMBANOVA_MODELS);
    if (override.length > 0) return override.map((m) => ({ model: m, weight: 2 }));
    return [{ model: 'Meta-Llama-3.3-70B-Instruct', weight: 2 }];
  }
  if (provider === 'cohere') {
    const override = splitCsv(env.AI_COHERE_MODELS);
    if (override.length > 0) return override.map((m) => ({ model: m, weight: 3 }));
    return [{ model: 'command-r-08-2024', weight: 3 }];
  }
  if (provider === 'nvidia') {
    const override = splitCsv(env.AI_NVIDIA_MODELS);
    if (override.length > 0) return override.map((m) => ({ model: m, weight: 4 }));
    return [{ model: 'meta/llama-3.3-70b-instruct', weight: 4 }];
  }
  // Cloudflare Workers AI zero-key binding
  if (isVision) return [{ model: '@cf/meta/llama-3.2-11b-vision-instruct', weight: 2 }];
  if (task === 'setup_qa') return [{ model: '@cf/meta/llama-3.1-8b-instruct', weight: 6 }];
  return [{ model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', weight: 4 }];
}

function getProviderPriorityForTask(task: RouterTask): AiProviderId[] {
  switch (task) {
    case 'vision_ocr':
      return ['gemini', 'groq', 'mistral', 'openrouter', 'cf_ai'];
    case 'insights_math':
      return ['gemini', 'groq', 'sambanova', 'nvidia', 'openrouter', 'cf_ai'];
    case 'setup_qa':
      return ['gemini', 'groq', 'cohere', 'mistral', 'cf_ai', 'openrouter'];
    default:
      return ['groq', 'gemini', 'mistral', 'cohere', 'nvidia', 'openrouter', 'cf_ai'];
  }
}

function getProviderKeys(env: Env, provider: AiProviderId): string[] {
  switch (provider) {
    case 'gemini':
      return splitCsv(env.GEMINI_API_KEYS);
    case 'groq':
      return splitCsv(env.GROQ_API_KEYS);
    case 'openrouter':
      return splitCsv(env.OPENROUTER_API_KEYS);
    case 'mistral':
      return splitCsv(env.MISTRAL_API_KEYS);
    case 'sambanova':
      return splitCsv(env.SAMBANOVA_API_KEYS);
    case 'cohere':
      return splitCsv(env.COHERE_API_KEYS);
    case 'nvidia':
      return splitCsv(env.NVIDIA_API_KEYS);
    case 'cf_ai':
      return env.AI ? ['__cf_binding__'] : [];
  }
}

async function buildBalancedSlots(env: Env, task: RouterTask): Promise<CandidateSlot[]> {
  const providers = getProviderPriorityForTask(task);
  const raw: CandidateSlot[] = [];

  for (const provider of providers) {
    const keys = getProviderKeys(env, provider);
    if (keys.length === 0) continue;
    const models = getProviderModels(env, provider, task);
    for (const apiKey of keys) {
      const keyHash = await hashKeyPrefix(apiKey);
      for (const m of models) {
        raw.push({ provider, apiKey, keyHash, model: m.model, weight: m.weight, score: 0 });
      }
    }
  }
  if (raw.length === 0) return [];

  // Fetch active cooldowns + today's call counts in parallel for weighted even load distribution
  const nowIso = new Date().toISOString();
  const dayAgoIso = new Date(Date.now() - 86400000).toISOString();
  let cooledSet = new Set<string>();
  const usageCounts = new Map<string, number>();

  try {
    const [healthRes, usageRes] = await Promise.all([
      supabaseServiceFetch<Array<{ provider: string; key_hash: string; model: string; cooldown_until: string }>>(
        env,
        `ai_provider_health?cooldown_until=gt.${encodeURIComponent(nowIso)}&select=provider,key_hash,model,cooldown_until`,
        { timeoutMs: 2500 },
      ),
      supabaseServiceFetch<Array<{ provider: string; key_hash: string; model: string }>>(
        env,
        `ai_usage_log?status=eq.ok&cached=eq.false&created_at=gte.${encodeURIComponent(dayAgoIso)}&select=provider,key_hash,model&limit=1000`,
        { timeoutMs: 2500 },
      ),
    ]);
    for (const row of healthRes.data || []) {
      cooledSet.add(`${row.provider}|${row.key_hash}|${row.model}`);
    }
    for (const row of usageRes.data || []) {
      const k = `${row.provider}|${row.key_hash}|${row.model}`;
      usageCounts.set(k, (usageCounts.get(k) || 0) + 1);
    }
  } catch {
    // Graceful fallback to random jitter load balancing if telemetry read fails
  }

  const healthy = raw.filter((s) => !cooledSet.has(`${s.provider}|${s.keyHash}|${s.model}`));
  const pool = healthy.length > 0 ? healthy : raw;

  for (const s of pool) {
    const k = `${s.provider}|${s.keyHash}|${s.model}`;
    const used = usageCounts.get(k) || 0;
    // Lower score = higher priority; evenly distributes load proportional to each model's free-tier weight
    s.score = used / Math.max(1, s.weight) + Math.random() * 0.25;
  }

  return pool.sort((a, b) => a.score - b.score);
}

async function markCooldown(
  env: Env,
  slot: CandidateSlot,
  statusCode: number,
  isDailyQuota: boolean,
): Promise<void> {
  const seconds =
    statusCode === 401 || statusCode === 403
      ? 24 * 3600
      : isDailyQuota || statusCode === 402
        ? 6 * 3600
        : 60;
  const until = new Date(Date.now() + seconds * 1000).toISOString();
  try {
    await supabaseServiceFetch(env, 'ai_provider_health', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        provider: slot.provider,
        key_hash: slot.keyHash,
        model: slot.model,
        cooldown_until: until,
        fail_count: 1,
        last_error_code: statusCode || 500,
        updated_at: new Date().toISOString(),
      }),
      timeoutMs: 2000,
    });
  } catch {
    // Never block fallback on health logging
  }
}

export async function logAiUsage(
  env: Env,
  row: {
    shopId: string;
    task: string;
    skill: string;
    provider: string;
    model: string;
    keyHash: string;
    promptTokens?: number;
    completionTokens?: number;
    cached?: boolean;
    latencyMs?: number;
    status: string;
  },
): Promise<void> {
  try {
    await supabaseServiceFetch(env, 'ai_usage_log', {
      method: 'POST',
      body: JSON.stringify({
        shop_id: row.shopId,
        task: row.task,
        skill: row.skill,
        provider: row.provider,
        model: row.model,
        key_hash: row.keyHash,
        prompt_tokens: row.promptTokens || 0,
        completion_tokens: row.completionTokens || 0,
        cached: Boolean(row.cached),
        latency_ms: row.latencyMs || 0,
        status: row.status,
      }),
      timeoutMs: 2500,
    });
  } catch {
    // Best-effort observability
  }
}

class SlotError extends Error {
  status: number;
  dailyQuota: boolean;
  constructor(message: string, status: number, dailyQuota = false) {
    super(message);
    this.status = status;
    this.dailyQuota = dailyQuota;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(slot: CandidateSlot, req: AiRouterRequest): Promise<AiRouterResult> {
  const t0 = Date.now();
  const parts: Array<Record<string, unknown>> = [{ text: req.userPrompt }];
  for (const p of req.photos || []) {
    parts.push({ inline_data: { mime_type: p.mimeType, data: p.base64 } });
  }

  const contents: Array<Record<string, unknown>> = [];
  for (const m of req.history || []) {
    contents.push({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    });
  }
  contents.push({ role: 'user', parts });

  const genConfig: Record<string, unknown> = {
    temperature: req.jsonMode ? 0.1 : 0.35,
    maxOutputTokens: req.maxTokens || (req.jsonMode ? 2048 : 900),
  };
  if (req.jsonMode) {
    genConfig.responseMimeType = 'application/json';
    if (req.geminiSchema) genConfig.responseSchema = req.geminiSchema;
  }

  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${slot.model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': slot.apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: req.systemPrompt }] },
        contents,
        generationConfig: genConfig,
      }),
    },
    req.timeoutMs || (req.photos?.length ? 22000 : 12000),
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const daily = /per.?day|quota|billing|exceeded/i.test(errText);
    throw new SlotError(`Gemini HTTP ${res.status}`, res.status, daily);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!text.trim()) throw new SlotError('Gemini empty response', 502);

  return {
    text,
    provider: slot.provider,
    model: slot.model,
    keyHash: slot.keyHash,
    promptTokens: json.usageMetadata?.promptTokenCount || 0,
    completionTokens: json.usageMetadata?.candidatesTokenCount || 0,
    latencyMs: Date.now() - t0,
  };
}

function getOpenAiEndpoint(provider: AiProviderId): string {
  switch (provider) {
    case 'groq':
      return 'https://api.groq.com/openai/v1/chat/completions';
    case 'openrouter':
      return 'https://openrouter.ai/api/v1/chat/completions';
    case 'mistral':
      return 'https://api.mistral.ai/v1/chat/completions';
    case 'sambanova':
      return 'https://api.sambanova.ai/v1/chat/completions';
    case 'nvidia':
      return 'https://integrate.api.nvidia.com/v1/chat/completions';
    case 'cohere':
      return 'https://api.cohere.ai/compatibility/v1/chat/completions';
    default:
      throw new Error(`Unsupported OpenAI-compat provider: ${provider}`);
  }
}

async function callOpenAiCompat(slot: CandidateSlot, req: AiRouterRequest): Promise<AiRouterResult> {
  const t0 = Date.now();
  const messages: Array<Record<string, unknown>> = [
    { role: 'system', content: req.systemPrompt },
  ];
  for (const m of req.history || []) {
    messages.push({ role: m.role, content: m.content });
  }

  if (req.photos && req.photos.length > 0) {
    const content: Array<Record<string, unknown>> = [{ type: 'text', text: req.userPrompt }];
    for (const p of req.photos) {
      content.push({
        type: 'image_url',
        image_url: { url: `data:${p.mimeType};base64,${p.base64}` },
      });
    }
    messages.push({ role: 'user', content });
  } else {
    messages.push({ role: 'user', content: req.userPrompt });
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${slot.apiKey}`,
  };
  if (slot.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://connectlustre.pages.dev';
    headers['X-Title'] = 'Lustre Business AI';
  }

  const body: Record<string, unknown> = {
    model: slot.model,
    messages,
    temperature: req.jsonMode ? 0.1 : 0.35,
    max_tokens: req.maxTokens || (req.jsonMode ? 2048 : 900),
  };
  if (req.jsonMode && slot.provider !== 'openrouter') {
    body.response_format = { type: 'json_object' };
  }
  if (slot.provider === 'openrouter') {
    // Prefer upstream hosts that do not collect/train on prompts
    body.provider = { data_collection: 'deny' };
  }

  const res = await fetchWithTimeout(
    getOpenAiEndpoint(slot.provider),
    {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    },
    req.timeoutMs || (req.photos?.length ? 22000 : 12000),
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const daily = /per.?day|daily|monthly|insufficient|credit/i.test(errText);
    throw new SlotError(`${slot.provider} HTTP ${res.status}`, res.status, daily);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const rawContent = json.choices?.[0]?.message?.content;
  const text = Array.isArray(rawContent)
    ? rawContent.map((c) => c.text || '').join('')
    : String(rawContent || '');
  if (!text.trim()) throw new SlotError(`${slot.provider} empty response`, 502);

  return {
    text,
    provider: slot.provider,
    model: slot.model,
    keyHash: slot.keyHash,
    promptTokens: json.usage?.prompt_tokens || 0,
    completionTokens: json.usage?.completion_tokens || 0,
    latencyMs: Date.now() - t0,
  };
}

async function callWorkersAi(env: Env, slot: CandidateSlot, req: AiRouterRequest): Promise<AiRouterResult> {
  if (!env.AI) throw new SlotError('Workers AI binding missing', 503);
  const t0 = Date.now();
  const isVision = Boolean(req.photos && req.photos.length > 0);

  let inputs: Record<string, unknown>;
  if (isVision) {
    const photo = req.photos![0];
    const bin = Uint8Array.from(atob(photo.base64), (c) => c.charCodeAt(0));
    inputs = {
      prompt: `${req.systemPrompt}\n\n${req.userPrompt}`,
      image: Array.from(bin),
      max_tokens: req.maxTokens || 1500,
    };
  } else {
    inputs = {
      messages: [
        { role: 'system', content: req.systemPrompt },
        ...(req.history || []).map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: req.userPrompt },
      ],
      max_tokens: req.maxTokens || 800,
      temperature: req.jsonMode ? 0.1 : 0.35,
    };
  }

  const out = (await env.AI.run(slot.model, inputs)) as {
    response?: string;
    description?: string;
  };
  const text = String(out?.response || out?.description || '');
  if (!text.trim()) throw new SlotError('Workers AI empty response', 502);

  return {
    text,
    provider: slot.provider,
    model: slot.model,
    keyHash: slot.keyHash,
    promptTokens: 0,
    completionTokens: 0,
    latencyMs: Date.now() - t0,
  };
}

export async function runWithFallback(env: Env, req: AiRouterRequest): Promise<AiRouterResult> {
  const slots = await buildBalancedSlots(env, req.task);
  if (slots.length === 0) {
    throw new Error('NO_AI_PROVIDERS_CONFIGURED');
  }

  const maxAttempts = Math.min(slots.length, 6);
  let lastErr: unknown = null;

  for (let i = 0; i < maxAttempts; i++) {
    const slot = slots[i];
    // On Groq vision, only pass 1 photo per call to stay under 8k TPM
    const effectiveReq =
      slot.provider === 'groq' && req.photos && req.photos.length > 1
        ? { ...req, photos: [req.photos[0]] }
        : req;

    try {
      const result =
        slot.provider === 'gemini'
          ? await callGemini(slot, effectiveReq)
          : slot.provider === 'cf_ai'
            ? await callWorkersAi(env, slot, effectiveReq)
            : await callOpenAiCompat(slot, effectiveReq);

      await logAiUsage(env, {
        shopId: req.shopId,
        task: req.task === 'vision_ocr' ? 'scan_menu' : 'chat',
        skill: req.skill,
        provider: result.provider,
        model: result.model,
        keyHash: result.keyHash,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        latencyMs: result.latencyMs,
        status: 'ok',
      });
      return result;
    } catch (err) {
      lastErr = err;
      const status = err instanceof SlotError ? err.status : 500;
      const daily = err instanceof SlotError ? err.dailyQuota : false;
      await Promise.all([
        markCooldown(env, slot, status, daily),
        logAiUsage(env, {
          shopId: req.shopId,
          task: req.task === 'vision_ocr' ? 'scan_menu' : 'chat',
          skill: req.skill,
          provider: slot.provider,
          model: slot.model,
          keyHash: slot.keyHash,
          status: `err_${status}`,
        }),
      ]);
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('ALL_AI_PROVIDERS_FAILED');
}
