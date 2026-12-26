import { isShopSubscriptionActive, supabaseServiceFetch, type Env } from '../_lib/supabase.ts';

interface MediaRow {
  id: string;
  shop_id: string;
  source_type: string;
  drive_file_id: string | null;
  name: string;
  mime_type: string;
  kind: string;
  is_public: boolean;
  is_downloadable: boolean;
  is_missing: boolean;
}

interface ShopRow {
  id: string;
  status: string;
  plan?: string | null;
  trial_ends_at?: string | null;
  plan_expires_at?: string | null;
}

interface WebsiteRow {
  published: boolean;
}

interface DriveConnRow {
  status: string;
}

const NEUTRAL_PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" role="img" aria-label="Unavailable media"><rect width="400" height="300" fill="#F2EFE8"/><rect x="150" y="105" width="100" height="72" rx="10" fill="#DED8CC"/><circle cx="178" cy="128" r="8" fill="#FAF7F2"/><path d="M160 167l26-26 18 17 14-12 22 21H160z" fill="#B7B0A2"/></svg>`;

function placeholderResponse(status = 404): Response {
  return new Response(NEUTRAL_PLACEHOLDER_SVG, {
    status,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60',
    },
  });
}

function safeDownloadFilename(raw: string): string {
  const cleaned = raw.replace(/[\r\n"\\/]/g, '_').trim();
  return cleaned || 'file';
}

async function fetchDrivePublicContent(driveFileId: string): Promise<Response | null> {
  const directUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileId)}`;
  let res = await fetch(directUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 LustreMediaProxy/1.0',
    },
  });

  const ct = (res.headers.get('content-type') ?? '').toLowerCase();
  // Google Drive returns an HTML interstitial confirm page for larger files.
  if (res.ok && ct.includes('text/html')) {
    const html = await res.text();
    const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/) ??
      html.match(/[?&]confirm=([0-9A-Za-z_-]+)/);
    const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
    if (confirmMatch?.[1]) {
      const confirmUrl = new URL('https://drive.usercontent.google.com/download');
      confirmUrl.searchParams.set('id', driveFileId);
      confirmUrl.searchParams.set('export', 'download');
      confirmUrl.searchParams.set('confirm', confirmMatch[1]);
      if (uuidMatch?.[1]) {
        confirmUrl.searchParams.set('uuid', uuidMatch[1]);
      }
      res = await fetch(confirmUrl.toString(), {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 LustreMediaProxy/1.0' },
      });
    } else {
      return null;
    }
  }

  if (!res.ok) return null;
  const finalCt = (res.headers.get('content-type') ?? '').toLowerCase();
  if (finalCt.includes('text/html')) {
    return null;
  }
  return res;
}

export async function onRequestGet(ctx: {
  request: Request;
  env: Env;
  params: { id?: string };
  waitUntil: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const mediaId = (ctx.params.id ?? '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(mediaId)) {
    return new Response('Media not found', { status: 404 });
  }

  const url = new URL(ctx.request.url);
  const wantDownload = url.searchParams.get('download') === '1';

  const cacheStorage = (globalThis as { caches?: { default?: Cache } }).caches;
  const cache = cacheStorage?.default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  const cached = cache ? await cache.match(cacheKey) : undefined;
  if (cached) {
    return cached;
  }

  const mediaRes = await supabaseServiceFetch<MediaRow[]>(
    ctx.env,
    `media_files?id=eq.${encodeURIComponent(mediaId)}&select=id,shop_id,source_type,drive_file_id,name,mime_type,kind,is_public,is_downloadable,is_missing&limit=1`,
  );
  const media = mediaRes.data?.[0];
  if (
    !media ||
    media.is_missing ||
    media.source_type !== 'drive' ||
    !media.drive_file_id ||
    (!media.is_public && !media.is_downloadable) ||
    (wantDownload && !media.is_downloadable)
  ) {
    return media?.kind === 'image' && !wantDownload
      ? placeholderResponse(404)
      : new Response('File not found', { status: 404 });
  }

  const [shopRes, siteRes, driveRes] = await Promise.all([
    supabaseServiceFetch<ShopRow[]>(
      ctx.env,
      `shops?id=eq.${encodeURIComponent(media.shop_id)}&select=id,status,plan,trial_ends_at,plan_expires_at&limit=1`,
    ),
    supabaseServiceFetch<WebsiteRow[]>(
      ctx.env,
      `websites?shop_id=eq.${encodeURIComponent(media.shop_id)}&select=published&limit=1`,
    ),
    supabaseServiceFetch<DriveConnRow[]>(
      ctx.env,
      `drive_connections?shop_id=eq.${encodeURIComponent(media.shop_id)}&select=status&limit=1`,
    ),
  ]);

  const shop = shopRes.data?.[0];
  const site = siteRes.data?.[0];
  const drive = driveRes.data?.[0];
  if (
    !shop ||
    shop.status !== 'active' ||
    !isShopSubscriptionActive(shop) ||
    (site && !site.published) ||
    !drive ||
    drive.status !== 'connected'
  ) {
    return media.kind === 'image' && !wantDownload
      ? placeholderResponse(404)
      : new Response('File unavailable', { status: 404 });
  }

  const upstream = await fetchDrivePublicContent(media.drive_file_id);
  if (!upstream) {
    return media.kind === 'image' && !wantDownload
      ? placeholderResponse(404)
      : new Response('File could not be retrieved', { status: 404 });
  }

  const filename = safeDownloadFilename(media.name);
  const SAFE_INLINE_MIMES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'application/pdf',
  ]);
  const rawCt = (media.mime_type || upstream.headers.get('content-type') || 'application/octet-stream')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const isSafeInline = !wantDownload && SAFE_INLINE_MIMES.has(rawCt);
  const contentType = isSafeInline ? rawCt : 'application/octet-stream';

  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set(
    'Content-Disposition',
    `${isSafeInline ? 'inline' : 'attachment'}; filename="${filename}"`,
  );
  headers.set(
    'Cache-Control',
    'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
  );
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self'; media-src 'self';");

  const response = new Response(upstream.body, {
    status: 200,
    headers,
  });

  if (cache) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }

  return response;
}
