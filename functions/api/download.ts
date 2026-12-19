interface DownloadEnv {
  APK_ARM64_URL?: string;
  APK_ARMV7_URL?: string;
  APK_UNIVERSAL_URL?: string;
  SUPABASE_URL?: string;
}

const ARCH_FILES = {
  'arm64-v8a': 'lustre-v1.1.2-arm64.apk',
  'armeabi-v7a': 'lustre-v1.1.2-armeabi-v7a.apk',
  universal: 'lustre-v1.1.2-universal.apk',
} as const;

type ArchId = keyof typeof ARCH_FILES;

async function isReachable(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function onRequestGet(ctx: {
  request: Request;
  env: DownloadEnv;
}): Promise<Response> {
  const url = new URL(ctx.request.url);
  const rawArch = (url.searchParams.get('arch') ?? 'arm64-v8a').trim();
  const arch: ArchId =
    rawArch in ARCH_FILES ? (rawArch as ArchId) : 'arm64-v8a';
  const filename = ARCH_FILES[arch];

  const configured =
    arch === 'arm64-v8a'
      ? ctx.env.APK_ARM64_URL
      : arch === 'armeabi-v7a'
        ? ctx.env.APK_ARMV7_URL
        : ctx.env.APK_UNIVERSAL_URL;

  const supaBase = (ctx.env.SUPABASE_URL ?? 'https://tperxyymlmiaflcczgtb.supabase.co').replace(
    /\/$/,
    '',
  );

  const candidates = [
    configured?.trim(),
    `${supaBase}/storage/v1/object/public/app-releases/${filename}`,
    `https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.2/${filename}`,
  ].filter((u): u is string => Boolean(u));

  for (const target of candidates) {
    if (configured && target === configured.trim()) {
      return Response.redirect(target, 302);
    }
    if (await isReachable(target)) {
      return Response.redirect(target, 302);
    }
  }

  // Fallback gracefully to the /download page with status hint if external binary
  // hasn't been attached to Releases / Storage yet.
  const origin = `${url.protocol}//${url.host}`;
  return Response.redirect(
    `${origin}/download?arch=${encodeURIComponent(arch)}&mirror=pending`,
    302,
  );
}
