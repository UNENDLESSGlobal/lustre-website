import { aiCorsHeaders, aiJsonResponse, authenticateAiRequest, reserveAiDailyQuota } from '../../_lib/ai_auth.ts';
import { runWithFallback, type AiPhotoInput } from '../../_lib/ai_router.ts';
import { readJsonWithLimit, type Env } from '../../_lib/supabase.ts';

const ALLOWED_SCAN_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BASE64_RE = /^[A-Za-z0-9+/=]+$/;

const MENU_SCAN_SYSTEM_PROMPT = `You extract restaurant/cafe menu items from printed menu photos into STRICT JSON.
Return ONLY a JSON object with shape:
{"items":[{"category":"string","name":"string","description":"string","price":number|null,"variants":[{"label":"string","price":number|null,"needs_check":boolean}],"veg_mark":"veg"|"nonveg"|"egg"|null,"points_cost":integer|null,"needs_check":boolean,"check_reason":"string"}]}
Rules:
1. Preserve item names EXACTLY as printed (English, Hindi, Bengali, or mixed).
2. Never invent or guess any price, description, veg_mark, or points_cost.
3. Only set veg_mark if visibly printed; only set points_cost if loyalty points are visibly printed.
4. Combine dish sizes (Half/Full, Small/Medium/Large) as ONE item with variants.
5. If a price or name is blurry/unreadable, set price=null, needs_check=true, and explain briefly in check_reason.`;

const GEMINI_MENU_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          category: { type: 'STRING' },
          name: { type: 'STRING' },
          description: { type: 'STRING' },
          price: { type: 'NUMBER', nullable: true },
          variants: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                label: { type: 'STRING' },
                price: { type: 'NUMBER', nullable: true },
                needs_check: { type: 'BOOLEAN' },
              },
              required: ['label'],
            },
          },
          veg_mark: {
            type: 'STRING',
            nullable: true,
            enum: ['veg', 'nonveg', 'egg'],
          },
          points_cost: { type: 'INTEGER', nullable: true },
          needs_check: { type: 'BOOLEAN' },
          check_reason: { type: 'STRING' },
        },
        required: ['category', 'name'],
      },
    },
  },
  required: ['items'],
};

interface RawScannedItem {
  category?: string;
  name?: string;
  description?: string;
  price?: number | string | null;
  variants?: Array<{ label?: string; price?: number | string | null; needs_check?: boolean }>;
  veg_mark?: string | null;
  points_cost?: number | string | null;
  needs_check?: boolean;
  check_reason?: string;
}

function parseJsonItems(text: string): RawScannedItem[] {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  const tryParse = (s: string): unknown => {
    try {
      return JSON.parse(s);
    } catch {
      return null;
    }
  };
  let parsed = tryParse(cleaned);
  if (!parsed) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) parsed = tryParse(cleaned.slice(start, end + 1));
  }
  if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { items?: unknown }).items)) {
    return (parsed as { items: RawScannedItem[] }).items;
  }
  if (Array.isArray(parsed)) return parsed as RawScannedItem[];
  return [];
}

function normalizeItems(rawList: RawScannedItem[]) {
  const seen = new Set<string>();
  const out = [];
  for (const r of rawList) {
    const name = String(r.name || '').trim();
    if (!name) continue;
    const category = String(r.category || 'Menu').trim() || 'Menu';
    const key = `${category.toLowerCase()}|${name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const parsedPrice = r.price != null && r.price !== '' && Number.isFinite(Number(r.price))
      ? Number(r.price)
      : null;
    const vegRaw = String(r.veg_mark || '').toLowerCase();
    const veg_mark = vegRaw === 'veg' || vegRaw === 'nonveg' || vegRaw === 'egg' ? vegRaw : null;
    const parsedPts = r.points_cost != null && r.points_cost !== '' && Number.isFinite(Number(r.points_cost))
      ? Math.max(0, Math.trunc(Number(r.points_cost)))
      : null;
    const variants = Array.isArray(r.variants)
      ? r.variants
          .filter((v) => v && String(v.label || '').trim())
          .map((v) => ({
            label: String(v.label).trim(),
            price: v.price != null && Number.isFinite(Number(v.price)) ? Number(v.price) : null,
            needs_check: Boolean(v.needs_check || v.price == null),
          }))
      : [];

    const needs_check = Boolean(r.needs_check || parsedPrice === null);
    out.push({
      category,
      name,
      description: String(r.description || '').trim(),
      price: parsedPrice,
      variants,
      veg_mark,
      points_cost: parsedPts && parsedPts > 0 ? parsedPts : null,
      needs_check,
      check_reason: String(r.check_reason || (parsedPrice === null ? 'Check price' : '')).trim(),
    });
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
    photos?: Array<{ data_base64?: string; mime_type?: string }>;
  }>(ctx.request, 10 * 1024 * 1024);
  if (!parsedBody.ok) {
    return aiJsonResponse(ctx.request, { error: parsedBody.error }, parsedBody.status);
  }
  const body = parsedBody.data;

  const shopId = String(body.shop_id || '').trim();
  const auth = await authenticateAiRequest(ctx.request, ctx.env, shopId, 'scan_menu');
  if (!auth.ok) return auth.response;

  const rawPhotos = Array.isArray(body.photos) ? body.photos.slice(0, 4) : [];
  if (rawPhotos.length === 0) {
    return aiJsonResponse(ctx.request, { error: 'Please attach at least one menu photo.' }, 400);
  }

  const photos: AiPhotoInput[] = [];
  let totalBytes = 0;
  for (const p of rawPhotos) {
    const cleanB64 = String(p?.data_base64 || '')
      .replace(/^data:image\/(?:jpeg|jpg|png|webp);base64,/i, '')
      .replace(/\s+/g, '');
    if (!cleanB64 || !BASE64_RE.test(cleanB64)) continue;
    totalBytes += Math.floor((cleanB64.length * 3) / 4);
    if (totalBytes > 7 * 1024 * 1024) {
      return aiJsonResponse(ctx.request, { error: 'Photos are too large. Try smaller/fewer photos.' }, 413);
    }
    const rawMime = String(p?.mime_type || 'image/jpeg').split(';')[0].trim().toLowerCase();
    const mime = ALLOWED_SCAN_MIMES.has(rawMime) ? rawMime : 'image/jpeg';
    photos.push({ base64: cleanB64, mimeType: mime });
  }
  if (photos.length === 0) {
    return aiJsonResponse(ctx.request, { error: 'No valid JPEG/PNG/WebP image data provided.' }, 400);
  }

  // Atomic Postgres quota reservation right before calling any upstream vision LLM
  const quota = await reserveAiDailyQuota(ctx.request, ctx.env, auth.ctx, 'scan_menu');
  if (!quota.ok) return quota.response;

  try {
    const res = await runWithFallback(ctx.env, {
      task: 'vision_ocr',
      shopId,
      skill: 'menu_scan',
      systemPrompt: MENU_SCAN_SYSTEM_PROMPT,
      userPrompt: `Extract all menu items from ${photos.length} photo(s) as strict JSON.`,
      photos,
      jsonMode: true,
      geminiSchema: GEMINI_MENU_SCHEMA,
      maxTokens: 2048,
      timeoutMs: 24000,
    });

    const items = normalizeItems(parseJsonItems(res.text));
    return aiJsonResponse(ctx.request, {
      items,
      remaining_today: quota.remainingToday,
      model_tag: 'lustre-vision',
    });
  } catch (err) {
    const code = err instanceof Error && err.message === 'NO_AI_PROVIDERS_CONFIGURED' ? 503 : 502;
    return aiJsonResponse(
      ctx.request,
      {
        error:
          code === 503
            ? 'AI menu scanner is not configured yet on the server.'
            : 'Could not read the menu right now. Your photos are kept — please tap Retry.',
      },
      code,
    );
  }
}
