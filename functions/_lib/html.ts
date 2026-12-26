export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return null;
  } catch {
    return null;
  }
}

export function pageShell(opts: {
  title: string;
  description?: string;
  lang?: string;
  headExtra?: string;
  accentColor?: string;
  faviconUrl?: string;
  wrapClass?: string;
  bodyClass?: string;
  body: string;
  footerExtra?: string;
  footerRefSlug?: string;
  madeWithText?: string;
}): string {
  const title = escapeHtml(opts.title);
  const desc = escapeHtml(opts.description ?? '');
  const lang = escapeHtml(opts.lang ?? 'en');
  const primary = /^#[0-9A-Fa-f]{6}$/.test(opts.accentColor ?? '')
    ? opts.accentColor!
    : '#0B6B5D';
  const safeFavicon = safeExternalUrl(opts.faviconUrl);
  const wrapCls = escapeHtml(opts.wrapClass ?? 'wrap');
  const bodyCls = opts.bodyClass ? ` class="${escapeHtml(opts.bodyClass)}"` : '';
  const refQuery = opts.footerRefSlug
    ? `/?ref=${encodeURIComponent(opts.footerRefSlug)}`
    : '/';
  const madeWith = escapeHtml(
    opts.madeWithText ?? 'Made with Lustre. Get your shop a free website.',
  );

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <title>${title}</title>
  ${desc ? `<meta name="description" content="${desc}">` : ''}
  ${safeFavicon ? `<link rel="icon" href="${escapeHtml(safeFavicon)}">` : ''}
  <link rel="stylesheet" href="/styles.css">
  <style>:root{--primary:${primary}}</style>
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":${JSON.stringify(String(opts.title ?? 'Lustre')).replace(/</g, '\\u003c')},"isPartOf":{"@type":"WebSite","name":"Lustre","url":"https://connectlustre.pages.dev/"},"creator":{"@type":"Person","name":"Swarnadeep Mukherjee","sameAs":["https://www.instagram.com/theswarnadeep_/","https://www.linkedin.com/in/swarnadeepmukherjee-unendless/"]},"publisher":{"@type":"Organization","name":"UNENDLESS Global","url":"https://unendless.pages.dev","sameAs":["https://www.instagram.com/unendless.global/"]}}</script>
  ${opts.headExtra ?? ''}
</head>
<body${bodyCls}>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <main id="main-content" class="${wrapCls}">
    ${opts.body}
      <footer>
      ${opts.footerExtra ?? ''}
      <p><a href="${escapeHtml(refQuery)}">${madeWith}</a></p>
      <p class="caption" style="margin-top:6px"><a href="/privacy">Privacy Policy</a> &middot; <a href="/terms">Terms of Use</a></p>
    </footer>
  </main>
</body>
</html>`;
}
