import { getBusinessType } from './business_registry.ts';
import QRCode from 'qrcode';
import { escapeHtml, pageShell, safeExternalUrl } from './html.ts';
import { getMessages, type LangCode } from './i18n.ts';
import { buildWhatsAppLink } from './phone.ts';
import { getShopHandle } from './public_id.ts';

export interface PublicShop {
  id: string;
  name: string;
  slug: string;
  public_id: string;
  username?: string | null;
  business_type?: string;
  category: string;
  description: string;
  phone: string;
  whatsapp_number: string;
  address: string;
  city: string;
  pincode: string;
  hours: Record<string, string>;
  logo_url?: string | null;
  theme?: { primary?: string; accent?: string };
  settings?: {
    fssai?: string;
    tableCount?: number;
    pricesIncludeTax?: boolean;
    showPhone?: boolean;
    ordersEnabled?: boolean;
    accent?: string;
    timetable?: string;
  };
  join_code: string;
  status: string;
}

export interface PublicReward {
  id: string;
  title: string;
  points_cost: number;
  active: boolean;
}

export interface PublicCustomer {
  id: string;
  name: string;
  card_token: string;
  marketing_opt_in: boolean;
  opted_out_at?: string | null;
}

export interface PublicWebsite {
  published: boolean;
  template: 'warm' | 'clean' | 'bold';
  sections: Array<{ id: string; title: string; enabled: boolean }>;
  services: Array<{ id: string; name: string; price_inr?: number; photo_url?: string }>;
  gallery: string[];
  seo_title: string;
  seo_description: string;
  google_review_url: string;
}

export interface PublicItemGroup {
  id: string;
  name: string;
  sort?: number;
  sort_order?: number;
  active?: boolean;
}

export interface PublicItem {
  id: string;
  group_id?: string | null;
  category_id?: string | null;
  kind: string;
  name: string;
  description?: string;
  price: number;
  mrp?: number | null;
  photo_url?: string | null;
  available?: boolean;
  is_available?: boolean;
  sort?: number;
  sort_order?: number;
  attrs?: Record<string, unknown>;
}

export interface PublicMediaItem {
  id: string;
  source_type?: string;
  drive_file_id?: string | null;
  external_url?: string | null;
  name: string;
  mime_type?: string;
  size_bytes?: number;
  kind: string;
  section?: string;
  alt_text?: string;
  is_downloadable?: boolean;
  sort_order?: number;
}

const NEUTRAL_MEDIA_PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'400'%20height%3D'300'%20viewBox%3D'0%200%20400%20300'%3E%3Crect%20width%3D'400'%20height%3D'300'%20fill%3D'%23F2EFE8'%2F%3E%3Crect%20x%3D'150'%20y%3D'105'%20width%3D'100'%20height%3D'72'%20rx%3D'10'%20fill%3D'%23DED8CC'%2F%3E%3C%2Fsvg%3E";

function parseYoutubeEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    let vid: string | null = null;
    if (u.hostname.includes('youtu.be')) {
      vid = u.pathname.replace(/^\/+/, '').split('/')[0] || null;
    } else if (u.hostname.includes('youtube.com')) {
      vid = u.searchParams.get('v') || u.pathname.match(/\/embed\/([^/?]+)/)?.[1] || null;
    }
    if (!vid || !/^[A-Za-z0-9_-]{6,20}$/.test(vid)) return null;
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}`;
  } catch {
    return null;
  }
}

function parseMinutesOfDay(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const ap = m[3].toUpperCase();
  if (ap === 'PM' && hh < 12) hh += 12;
  if (ap === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

function isShopOpenNow(hours?: Record<string, string>): boolean | null {
  if (!hours || Object.keys(hours).length === 0) return null;
  try {
    const ist = new Date(Date.now() + 330 * 60000);
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const key = days[ist.getUTCDay()];
    const range = hours[key] ?? Object.values(hours)[0];
    if (!range) return null;
    if (/closed/i.test(range)) return false;
    const parts = range.split(/[-–—]/);
    if (parts.length !== 2) return null;
    const start = parseMinutesOfDay(parts[0]);
    const end = parseMinutesOfDay(parts[1]);
    if (start === null || end === null) return null;
    const nowMin = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    return nowMin >= start && nowMin <= end;
  } catch {
    return null;
  }
}

function langLinks(basePath: string, current: LangCode, extraQuery = ''): string {
  const langs: Array<[LangCode, string]> = [
    ['en', 'EN'],
    ['hi', 'हिन्दी'],
    ['bn', 'বাংলা'],
  ];
  return `<div class="lang">${langs
    .map(([code, label]) => {
      const sep = extraQuery ? `&${extraQuery}` : '';
      const cls = code === current ? 'active' : '';
      return `<a class="${cls}" href="${escapeHtml(`${basePath}?lang=${code}${sep}`)}">${label}</a>`;
    })
    .join('')}</div>`;
}

export async function renderQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'svg', margin: 1, width: 180 });
}

export function renderNotFoundPage(lang: LangCode = 'en'): string {
  const m = getMessages(lang);
  return pageShell({
    title: `${m.notFoundTitle} — Lustre`,
    lang,
    body: `<div class="card">
      <h1>${escapeHtml(m.notFoundTitle)}</h1>
      <p class="muted">${escapeHtml(m.notFoundBody)}</p>
      <a class="btn" href="/">Lustre Home</a>
    </div>`,
  });
}

export function renderJoinPage(opts: {
  shop: PublicShop;
  lang: LangCode;
  refToken?: string;
  error?: string;
  turnstileSiteKey?: string;
}): string {
  const m = getMessages(opts.lang);
  const spec = getBusinessType(opts.shop.business_type ?? opts.shop.category);
  const isTuition = spec.id === 'tuition';
  const handle = getShopHandle(opts.shop);
  const basePath = `/${encodeURIComponent(handle)}/join`;
  const refQuery = opts.refToken ? `ref=${encodeURIComponent(opts.refToken)}` : '';
  const logoUrl = safeExternalUrl(opts.shop.logo_url);
  const turnstileHead = opts.turnstileSiteKey
    ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>'
    : '';
  const serviceConsentText = isTuition
    ? (opts.lang === 'hi'
        ? 'माता-पिता या अभिभावक के रूप में, मैं कक्षा और रिवॉर्ड्स के लिए विवरण सहेजने की सहमति देता/देती हूँ। (कानूनी समीक्षा कराएं)'
        : opts.lang === 'bn'
          ? 'অভিভাবক হিসেবে আমি ক্লাস ও রিওয়ার্ডসের জন্য তথ্য সংরক্ষণে সম্মতি দিচ্ছি। (আইনজীবীর মাধ্যমে যাচাই করুন)'
          : 'As parent or guardian, I agree to save details for class loyalty points. (Have reviewed by a lawyer.)')
    : m.consentService;

  return pageShell({
    title: `${opts.shop.name} — ${m.scanJoinTitle}`,
    lang: opts.lang,
    accentColor: opts.shop.settings?.accent || opts.shop.theme?.primary,
    headExtra: turnstileHead,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: `
      <div class="row" style="margin-bottom:12px">
        <span class="badge">${escapeHtml(opts.shop.city || 'Lustre')}</span>
        ${langLinks(basePath, opts.lang, refQuery)}
      </div>
      <div class="card">
        ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(opts.shop.name)}" style="width:56px;height:56px;border-radius:16px;object-fit:cover;margin-bottom:8px">` : ''}
        <p class="muted" style="margin:0">${escapeHtml(m.scanJoinTitle)}</p>
        <h1>${escapeHtml(opts.shop.name)}</h1>
        ${opts.error ? `<div class="alert">${escapeHtml(opts.error)}</div>` : ''}
        <form method="post" action="/api/join">
          <input type="hidden" name="shop_handle" value="${escapeHtml(handle)}">
          <input type="hidden" name="public_id" value="${escapeHtml(opts.shop.public_id)}">
          <input type="hidden" name="join_code" value="${escapeHtml(opts.shop.join_code)}">
          <input type="hidden" name="lang" value="${escapeHtml(opts.lang)}">
          ${opts.refToken ? `<input type="hidden" name="ref" value="${escapeHtml(opts.refToken)}">` : ''}
          <label for="name">${escapeHtml(m.yourName)}</label>
          <input id="name" name="name" type="text" required maxlength="80" autocomplete="name" placeholder="e.g. Priya Sharma">
          <label for="phone">${escapeHtml(m.mobileNumber)}</label>
          <input id="phone" name="phone" type="tel" required inputmode="tel" maxlength="16" autocomplete="tel" placeholder="98300 11223">
          ${!isTuition ? `<label>${escapeHtml(m.birthdayOptional)}</label>
          <div class="row">
            <input name="birthday_day" type="number" min="1" max="31" placeholder="${escapeHtml(m.day)}">
            <input name="birthday_month" type="number" min="1" max="12" placeholder="${escapeHtml(m.month)}">
          </div>` : ''}
          <label class="check">
            <input type="checkbox" name="consent_service" value="1" required>
            <span>${escapeHtml(serviceConsentText)}</span>
          </label>
          <label class="check">
            <input type="checkbox" name="consent_marketing" value="1">
            <span>${escapeHtml(m.consentMarketing)}</span>
          </label>
          ${opts.turnstileSiteKey ? `<div class="cf-turnstile" data-sitekey="${escapeHtml(opts.turnstileSiteKey)}" style="margin:12px 0"></div>` : ''}
          <div style="margin-top:14px">
            <button class="btn" type="submit">${escapeHtml(m.joinNow)}</button>
          </div>
        </form>
        <p class="muted" style="margin-top:12px;text-align:center">
          <a href="/${encodeURIComponent(handle)}/privacy?lang=${escapeHtml(opts.lang)}">${escapeHtml(m.privacyLink)}</a>
        </p>
      </div>`,
  });
}

export async function renderCustomerCardPage(opts: {
  shop: PublicShop;
  customer: PublicCustomer;
  pointsBalance: number;
  rewards: PublicReward[];
  baseUrl: string;
  lang: LangCode;
  notice?: string;
}): Promise<string> {
  const m = getMessages(opts.lang);
  const firstName = opts.customer.name.trim().split(/\s+/)[0] || opts.customer.name;
  const activeRewards = opts.rewards
    .filter((r) => r.active)
    .sort((a, b) => a.points_cost - b.points_cost);

  const nextReward = activeRewards.find((r) => r.points_cost > opts.pointsBalance) ?? activeRewards[0];
  const progressPct = nextReward
    ? Math.min(100, Math.round((opts.pointsBalance / Math.max(1, nextReward.points_cost)) * 100))
    : 100;
  const cardUrl = `${opts.baseUrl.replace(/\/$/, '')}/c/${encodeURIComponent(opts.customer.card_token)}`;
  const qrSvg = await renderQrSvg(cardUrl);
  const handle = getShopHandle(opts.shop);
  const waNumber = opts.shop.whatsapp_number || opts.shop.phone;
  const waLink = waNumber
    ? buildWhatsAppLink(waNumber, `Hi ${opts.shop.name}! (${handle}) My name is ${firstName}.`)
    : '#';
  const refUrl = `${opts.baseUrl.replace(/\/$/, '')}/${encodeURIComponent(handle)}/join?ref=${encodeURIComponent(opts.customer.card_token)}`;
  const referWaLink = `https://wa.me/?text=${encodeURIComponent(`Join ${opts.shop.name} rewards and earn bonus points: ${refUrl}`)}`;

  const progressText = nextReward
    ? opts.pointsBalance >= nextReward.points_cost
      ? m.rewardUnlocked
      : `${nextReward.points_cost - opts.pointsBalance} ${m.pointsNeeded} ${nextReward.title}`
    : '';

  return pageShell({
    title: `${firstName} — ${opts.shop.name}`,
    lang: opts.lang,
    accentColor: opts.shop.settings?.accent ?? opts.shop.theme?.primary,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: `
      <div class="row" style="margin-bottom:12px">
        <span class="badge">${escapeHtml(opts.shop.name)}</span>
        ${langLinks(`/c/${encodeURIComponent(opts.customer.card_token)}`, opts.lang)}
      </div>
      ${opts.notice ? `<div class="warn">${escapeHtml(opts.notice)}</div>` : ''}
      <div class="card">
        <p class="muted" style="margin:0">${escapeHtml(m.hiCustomer)}, ${escapeHtml(firstName)}</p>
        <div class="points">${opts.pointsBalance} <span style="font-size:18px;font-weight:600">pts</span></div>
        <p class="muted" style="margin:4px 0">${escapeHtml(m.pointsBalance)}</p>
        ${nextReward ? `
          <div style="margin-top:12px">
            <div class="row"><strong style="font-size:14px">${escapeHtml(m.nextRewardProgress)}</strong><span class="muted">${progressPct}%</span></div>
            <div class="bar"><span style="width:${progressPct}%"></span></div>
            <p class="muted" style="margin:4px 0">${escapeHtml(progressText)}</p>
          </div>` : ''}
        <div style="margin-top:14px;display:grid;gap:10px">
          ${waNumber ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(m.sayHiWhatsapp)}</a>` : ''}
          <a class="btn btn-outline" href="${escapeHtml(referWaLink)}" rel="noopener noreferrer">${escapeHtml(m.referFriend)}</a>
        </div>
      </div>
      <div class="card" style="text-align:center">
        <h2>${escapeHtml(m.personalQrTitle)}</h2>
        <div class="qr-box">${qrSvg}</div>
        <p class="muted" style="margin:10px 0 0">${escapeHtml(m.personalQrHint)}</p>
      </div>
      ${activeRewards.length > 0 ? `<div class="card">
        <h2>${escapeHtml(m.rewardsList)}</h2>
        ${activeRewards.map((r) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)">
          <span>${escapeHtml(r.title)}</span>
          <span class="badge">${r.points_cost} pts</span>
        </div>`).join('')}
      </div>` : ''}
      <div class="card">
        <p class="muted" style="margin-top:0">${escapeHtml(m.addToHomeHint)}</p>
        <div style="display:grid;gap:8px">
          ${opts.customer.marketing_opt_in && !opts.customer.opted_out_at
            ? `<form method="post" action="/api/card-action">
                <input type="hidden" name="card_token" value="${escapeHtml(opts.customer.card_token)}">
                <input type="hidden" name="action" value="opt_out">
                <input type="hidden" name="lang" value="${escapeHtml(opts.lang)}">
                <button class="btn btn-outline btn-sm" type="submit">${escapeHtml(m.optOutOffers)}</button>
              </form>`
            : `<span class="badge">${escapeHtml(m.optedOutBadge)}</span>`}
          <form method="post" action="/api/card-action">
            <input type="hidden" name="card_token" value="${escapeHtml(opts.customer.card_token)}">
            <input type="hidden" name="action" value="delete_request">
            <input type="hidden" name="lang" value="${escapeHtml(opts.lang)}">
            <button class="btn btn-outline btn-sm" type="submit">${escapeHtml(m.requestDeletion)}</button>
          </form>
        </div>
      </div>`,
  });
}

export function renderLegalPage(opts: {
  doc: 'privacy' | 'terms';
  lang: LangCode;
}): string {
  const title = opts.doc === 'privacy' ? 'Privacy Policy' : 'Terms of Use';
  return pageShell({
    title: `${title} — Lustre`,
    lang: opts.lang,
    body: opts.doc === 'privacy'
      ? `<div class="card">
          <h1>Privacy Policy</h1>
          <p class="caption">Last updated: December 2026 &middot; Contact: [CONTACT_EMAIL]</p>
          <h2>1. Information we collect</h2>
          <p>Lustre collects account details for shop owners (name, email address, and profile avatar when signing in with Google), shop business details (shop name, category, phone/WhatsApp number, address, opening hours, menu/services), and customer loyalty information submitted at a shop (customer name, 10-digit mobile number, optional birthday day and month, visit/points ledger, and versioned consent records).</p>
          <h2>2. How we use Google Sign-In &amp; Google Drive</h2>
          <p>When you choose Continue with Google, Lustre requests basic profile information (<code>openid</code>, <code>email</code>, <code>profile</code>) to create and authenticate your account. If you choose to connect Google Drive, Lustre requests only the non-sensitive <code>https://www.googleapis.com/auth/drive.file</code> scope so we can create your <code>Lustre - &lt;Shop name&gt;</code> folder and upload photos, videos, or PDFs that you choose.</p>
          <p>Lustre can access <strong>only</strong> the files it creates inside your Google Drive and cannot read or modify your other Drive files. Lustre never stores Google OAuth access or refresh tokens on our servers. Drive files become viewable by anyone with the link only when you explicitly turn on <em>Show on website</em> or <em>Allow download</em>.</p>
          <h2>3. Google API Limited Use Policy</h2>
          <p>Lustre's use and transfer to any other app of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-data-user-policy" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
          <h2>4. Disconnecting &amp; deleting your data</h2>
          <p>You can disconnect Google Drive anytime in the Lustre app under <strong>Settings &rarr; Storage &amp; Media Library</strong> (or from your Google Account permissions page). You can permanently delete your Lustre account, shop, and stored data anytime under <strong>Settings &rarr; Delete my account and data</strong>, or by contacting <a href="mailto:[CONTACT_EMAIL]">[CONTACT_EMAIL]</a>.</p>
        </div>`
      : `<div class="card">
          <h1>Terms of Use</h1>
          <p class="caption">Last updated: December 2026 &middot; Contact: [CONTACT_EMAIL]</p>
          <h2>1. Platform role</h2>
          <p>Lustre provides loyalty cards, QR menus, and business websites for local shops. Each shop owner is responsible for the accuracy of their shop details, prices, offers, and uploaded media.</p>
          <h2>2. Connected Google Drive media</h2>
          <p>Files uploaded to Google Drive remain owned by you in your Google account. You must have rights to any photos, videos, or documents you mark as public on your shop website.</p>
          <h2>3. Termination &amp; contact</h2>
          <p>You may stop using Lustre and delete your account and shop data anytime via <strong>Settings &rarr; Delete my account and data</strong>. Questions can be sent to <a href="mailto:[CONTACT_EMAIL]">[CONTACT_EMAIL]</a>.</p>
        </div>`,
  });
}

export function renderShopPrivacyPage(opts: {
  shop: PublicShop;
  lang: LangCode;
}): string {
  const m = getMessages(opts.lang);
  return pageShell({
    title: `${opts.shop.name} — ${m.privacyLink}`,
    lang: opts.lang,
    accentColor: opts.shop.theme?.primary,
    footerRefSlug: opts.shop.slug,
    madeWithText: m.madeWithLustre,
    body: `
      <div class="warn">${escapeHtml(m.templateLawyerNotice)}</div>
      <div class="card">
        <h1>${escapeHtml(opts.shop.name)} — ${escapeHtml(m.privacyLink)}</h1>
        <p>${escapeHtml(opts.shop.name)} uses Lustre to manage customer loyalty points.</p>
        <p>We save your name, mobile number, and optional birthday day/month only to track points and rewards. WhatsApp offer messages are sent only if you opt in.</p>
        <p>You can opt out or request data deletion anytime from your digital loyalty card or by contacting ${escapeHtml(opts.shop.phone || opts.shop.whatsapp_number || opts.shop.name)}.</p>
      </div>`,
  });
}

export async function renderPublicShopWebsite(opts: {
  shop: PublicShop;
  website: PublicWebsite;
  rewards: PublicReward[];
  groups?: PublicItemGroup[];
  items?: PublicItem[];
  media?: PublicMediaItem[];
  baseUrl: string;
  lang: LangCode;
}): Promise<string> {
  const m = getMessages(opts.lang);
  const spec = getBusinessType(opts.shop.business_type ?? opts.shop.category);
  const base = opts.baseUrl.replace(/\/$/, '');
  const handle = getShopHandle(opts.shop);
  const siteUrl = `${base}/${encodeURIComponent(handle)}`;
  const joinUrl = `${base}/${encodeURIComponent(handle)}/join`;
  const itemsPageUrl = spec.itemsPage
    ? `${base}/${encodeURIComponent(handle)}/${encodeURIComponent(spec.itemsPage)}`
    : null;
  const qrSvg = await renderQrSvg(joinUrl);
  const waNum = opts.shop.whatsapp_number || opts.shop.phone;
  const isPharmacy = spec.id === 'pharmacy';
  const showPhone = opts.shop.settings?.showPhone !== false && Boolean(opts.shop.phone);
  const waText = isPharmacy
    ? `Hi ${opts.shop.name}, I want to send a prescription on WhatsApp.`
    : `Hi ${opts.shop.name}!`;
  const waLink = waNum ? buildWhatsAppLink(waNum, waText) : '';
  const mapsQuery = encodeURIComponent(
    [opts.shop.name, opts.shop.address, opts.shop.city, opts.shop.pincode].filter(Boolean).join(' '),
  );
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const reviewUrl = safeExternalUrl(opts.website.google_review_url);
  const openNow = isShopOpenNow(opts.shop.hours);
  const logoUrl = safeExternalUrl(opts.shop.logo_url);

  const tplBg = opts.website.template === 'bold'
    ? '#14201E'
    : opts.website.template === 'clean'
      ? '#FFFFFF'
      : '#FBF8F2';
  const isFood = spec.id === 'restaurant' || spec.id === 'cafe';
  const tplAccent = opts.shop.settings?.accent ?? opts.shop.theme?.primary ?? spec.websiteTheme.accent ?? '#0B6B5D';
  const seoTitle = opts.website.seo_title || `${opts.shop.name}${opts.shop.city ? ` — ${opts.shop.city}` : ''}`;
  const seoDesc = opts.website.seo_description || opts.shop.description;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': isFood ? 'Restaurant' : 'LocalBusiness',
    name: opts.shop.name,
    description: seoDesc,
    ...(showPhone ? { telephone: opts.shop.phone } : {}),
    url: siteUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: opts.shop.address,
      addressLocality: opts.shop.city,
      postalCode: opts.shop.pincode,
      addressCountry: 'IN',
    },
  }).replace(/</g, '\\u003c');

  const headExtra = `
    <meta name="robots" content="${opts.website.published ? 'index,follow' : 'noindex,nofollow'}">
    <meta property="og:title" content="${escapeHtml(seoTitle)}">
    <meta property="og:description" content="${escapeHtml(seoDesc)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${escapeHtml(siteUrl)}">
    <script type="application/ld+json">${jsonLd}</script>
    <style>body{background:${tplBg}}${opts.website.template === 'bold' ? 'body{color:#FBF8F2}.card{background:#1D2C29;color:#FBF8F2}.muted,.caption{color:#B8C7C4}' : ''}</style>`;

  const availableItems = (opts.items ?? [])
    .filter((i) => i.is_available !== false && i.available !== false)
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));
  const sortedGroups = [...(opts.groups ?? [])]
    .filter((g) => g.active !== false)
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));
  const enabledSections = opts.website.sections.filter((s) => s.enabled);

  const blocks = enabledSections.map((sec) => {
    const publicMedia = (opts.media ?? []).slice().sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
    );
    const heroImage = publicMedia.find(
      (mf) => mf.section === 'hero' && mf.kind === 'image' && mf.source_type !== 'youtube',
    );
    switch (sec.id) {
      case 'hero':
        return `<div class="card">
          ${heroImage ? `<img loading="lazy" src="/media/${escapeHtml(heroImage.id)}" alt="${escapeHtml(heroImage.alt_text || opts.shop.name)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'" style="width:100%;max-height:220px;object-fit:cover;border-radius:16px;margin-bottom:12px">` : ''}
          <div class="row" style="margin-bottom:8px;flex-wrap:wrap">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${opts.shop.city ? `<span class="badge">${escapeHtml(opts.shop.city)}</span>` : ''}
              ${openNow === true ? '<span class="pill pill-primary">Open now</span>' : openNow === false ? '<span class="pill">Closed now</span>' : ''}
            </div>
            ${langLinks(`/${encodeURIComponent(handle)}`, opts.lang)}
          </div>
          ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(opts.shop.name)}" style="width:60px;height:60px;border-radius:18px;object-fit:cover;margin-bottom:8px">` : ''}
          <h1>${escapeHtml(opts.shop.name)}</h1>
          <p class="muted">${escapeHtml(opts.shop.description)}</p>
          <div style="display:grid;grid-template-columns:${showPhone && waLink ? '1fr 1fr' : '1fr'};gap:10px;margin-top:14px">
            ${showPhone ? `<a class="btn btn-outline" href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(m.callShop)}</a>` : ''}
            ${waLink ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(isPharmacy ? spec.ctaLabel[opts.lang] : m.whatsappShop)}</a>` : ''}
          </div>
          ${itemsPageUrl ? `<div style="margin-top:10px"><a class="btn" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">${escapeHtml(spec.itemsLabel[opts.lang])}</a></div>` : ''}
        </div>`;
      case 'about':
        return opts.shop.description
          ? `<div class="card"><h2>${escapeHtml(sec.title)}</h2><p style="margin:0">${escapeHtml(opts.shop.description)}</p></div>`
          : '';
      case 'services':
      case 'items': {
        if (availableItems.length > 0) {
          const itemGroupId = (it: PublicItem) => it.category_id ?? it.group_id ?? '';
          const groupedBlocks = sortedGroups
            .map((g) => ({
              name: g.name,
              rows: availableItems.filter((it) => itemGroupId(it) === g.id),
            }))
            .filter((g) => g.rows.length > 0);
          const ungrouped = availableItems.filter(
            (it) => !sortedGroups.some((g) => g.id === itemGroupId(it)),
          );
          if (ungrouped.length > 0) {
            groupedBlocks.push({ name: spec.itemsLabel[opts.lang], rows: ungrouped });
          }

          const renderItemRow = (it: PublicItem) => {
            const img = safeExternalUrl(it.photo_url);
            const veg = (it.attrs?.veg as string | undefined) ?? null;
            return `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--surface-alt)">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(it.name)}" loading="lazy" style="width:44px;height:44px;border-radius:14px;object-fit:cover;flex:0 0 auto">` : ''}
                <div style="min-width:0">
                  <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${veg ? `<span class="diet-dot ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : ''}"></span> ` : ''}${escapeHtml(it.name)}
                  </div>
                  ${it.description ? `<div class="caption" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(it.description)}</div>` : ''}
                </div>
              </div>
              <span class="pill">&#8377;${Math.round(it.price)}</span>
            </div>`;
          };

          return `<div class="card">
            <div class="row" style="margin-bottom:8px">
              <h2 style="margin:0">${escapeHtml(spec.itemsLabel[opts.lang])}</h2>
              ${itemsPageUrl ? `<a class="pill pill-primary" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">See all</a>` : ''}
            </div>
            ${groupedBlocks
              .map(
                (gb) => `<div style="margin-top:10px">
                  <p class="caption" style="margin:0 0 4px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em">${escapeHtml(gb.name)}</p>
                  ${gb.rows.slice(0, 4).map(renderItemRow).join('')}
                </div>`,
              )
              .join('')}
            ${itemsPageUrl ? `<div style="margin-top:12px"><a class="btn btn-outline" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">See full ${escapeHtml(spec.itemsLabel[opts.lang].toLowerCase())}</a></div>` : ''}
          </div>`;
        }
        if (opts.website.services.length > 0) {
          return `<div class="card"><h2>${escapeHtml(spec.itemsLabel[opts.lang] || m.servicesTitle)}</h2>${opts.website.services
              .slice(0, 6)
              .map((sv) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--surface-alt)">
                <span>${escapeHtml(sv.name)}</span>
                ${sv.price_inr ? `<span class="pill">&#8377;${sv.price_inr}</span>` : ''}
              </div>`)
              .join('')}</div>`;
        }
        return `<div class="card">
          <h2>${escapeHtml(spec.itemsLabel[opts.lang])}</h2>
          <p class="muted" style="margin:0">No ${escapeHtml(spec.itemsLabel[opts.lang].toLowerCase())} added yet. Check back soon or ask ${escapeHtml(opts.shop.name)} on WhatsApp.</p>
        </div>`;
      }
      case 'timetable': {
        const tt = opts.shop.settings?.timetable;
        return tt
          ? `<div class="card"><h2>Timetable</h2><p style="margin:0;white-space:pre-line">${escapeHtml(tt)}</p></div>`
          : '';
      }
      case 'gallery': {
        const imgs = opts.website.gallery.map(safeExternalUrl).filter(Boolean).slice(0, 8) as string[];
        const driveImgs = (opts.media ?? []).filter(
          (mf) => mf.kind === 'image' && mf.section !== 'hero' && mf.source_type !== 'youtube',
        );
        const totalCards = [
          ...driveImgs.map((mf) => ({
            src: `/media/${encodeURIComponent(mf.id)}`,
            alt: mf.alt_text || mf.name || opts.shop.name,
          })),
          ...imgs.map((u) => ({ src: u, alt: opts.shop.name })),
        ].slice(0, 12);
        return totalCards.length > 0
          ? `<div class="card"><h2>${escapeHtml(sec.title)}</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px">${totalCards
              .map((it) => `<img loading="lazy" src="${escapeHtml(it.src)}" alt="${escapeHtml(it.alt)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'" style="width:100%;height:130px;object-fit:cover;border-radius:16px;background:#F2EFE8">`)
              .join('')}</div></div>`
          : '';
      }
      case 'hours':
        return `<div class="card">
          <h2>${escapeHtml(m.hoursLocationTitle)}</h2>
          <p>${escapeHtml([opts.shop.address, opts.shop.city, opts.shop.pincode].filter(Boolean).join(', '))}</p>
          ${Object.entries(opts.shop.hours ?? {})
            .map(([d, h]) => `<div class="row" style="font-size:14px;padding:3px 0"><span style="text-transform:uppercase">${escapeHtml(d)}</span><span>${escapeHtml(h)}</span></div>`)
            .join('')}
          <div style="margin-top:12px"><a class="btn btn-outline" href="${escapeHtml(mapsUrl)}" rel="noopener noreferrer">${escapeHtml(m.openMaps)}</a></div>
        </div>`;
      case 'reviews':
        return reviewUrl
          ? `<div class="card"><h2>${escapeHtml(m.reviewsTitle)}</h2><a class="btn btn-outline" href="${escapeHtml(reviewUrl)}" rel="noopener noreferrer">${escapeHtml(m.reviewsTitle)}</a></div>`
          : '';
      case 'rewards':
        return `<div class="card" style="text-align:center">
          <h2>${escapeHtml(m.joinRewardsTitle)}</h2>
          <div class="qr-box">${qrSvg}</div>
          <div style="margin-top:12px"><a class="btn" href="${escapeHtml(joinUrl)}">${escapeHtml(m.joinRewardsCta)}</a></div>
        </div>`;
      case 'contact':
        return `<div class="card">
          <h2>${escapeHtml(sec.title)}</h2>
          ${showPhone ? `<p>${escapeHtml(opts.shop.phone)}</p>` : ''}
          ${waLink ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(m.sayHiWhatsapp)}</a>` : ''}
        </div>`;
      default:
        return '';
    }
  });

  const videoMedia = (opts.media ?? []).filter((mf) => mf.kind === 'video');
  const videoBlock = videoMedia.length > 0
    ? `<div class="card"><h2>Videos</h2>${videoMedia.map((vf) => {
        const embed = vf.source_type === 'youtube'
          ? parseYoutubeEmbedUrl(vf.external_url)
          : (vf.drive_file_id
              ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview`
              : null);
        if (!embed) return '';
        return `<div style="margin-bottom:12px">
          <div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:14px;background:#14201E">
            <iframe loading="lazy" src="${escapeHtml(embed)}" title="${escapeHtml(vf.alt_text || vf.name)}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allow="autoplay; encrypted-media" allowfullscreen></iframe>
          </div>
          <p class="caption" style="margin:6px 0 0">${escapeHtml(vf.name)}</p>
        </div>`;
      }).join('')}</div>`
    : '';

  const downloadMedia = (opts.media ?? []).filter(
    (mf) => mf.source_type !== 'youtube' && (mf.is_downloadable || mf.section === 'downloads' || (mf.kind === 'document' && mf.section === 'menu')),
  );
  const downloadsBlock = downloadMedia.length > 0
    ? `<div class="card"><h2>Menus &amp; Downloads</h2>${downloadMedia.map((df) =>
        `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--surface-alt)">
          <span style="font-weight:600">${escapeHtml(df.name)}</span>
          <a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a>
        </div>`,
      ).join('')}</div>`
    : '';

  const footerExtra = isFood && opts.shop.settings?.fssai
    ? `<p class="caption">FSSAI Lic. No. ${escapeHtml(opts.shop.settings.fssai)}</p>`
    : '';

  return pageShell({
    title: seoTitle,
    description: seoDesc,
    lang: opts.lang,
    accentColor: tplAccent,
    headExtra,
    footerExtra,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: [blocks.join('\n'), videoBlock, downloadsBlock].filter(Boolean).join('\n'),
  });
}

export function renderPublicItemsPage(opts: {
  shop: PublicShop;
  groups: PublicItemGroup[];
  items: PublicItem[];
  baseUrl: string;
  lang: LangCode;
  tableNumber?: string | null;
}): string {
  const m = getMessages(opts.lang);
  const spec = getBusinessType(opts.shop.business_type ?? opts.shop.category);
  const accent = opts.shop.settings?.accent ?? opts.shop.theme?.primary ?? spec.websiteTheme.accent ?? '#0B6B5D';
  const waNum = (opts.shop.whatsapp_number || opts.shop.phone).replace(/[^\d]/g, '');
  const isOrderMode = spec.ctaMode === 'whatsapp_order';
  const isFood = spec.id === 'restaurant' || spec.id === 'cafe';
  const pageTitle = `${opts.shop.name} — ${spec.itemsLabel[opts.lang]}`;
  const handle = getShopHandle(opts.shop);
  const backUrl = `/${encodeURIComponent(handle)}?lang=${escapeHtml(opts.lang)}`;
  const activeGroups = [...opts.groups]
    .filter((g) => g.active !== false)
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));

  const renderItemCard = (item: PublicItem) => {
      const img = safeExternalUrl(item.photo_url);
      const attrs = item.attrs ?? {};
      const veg = typeof attrs.veg === 'string' ? attrs.veg : '';
      const isVegOnly = veg === 'veg' ? '1' : '0';
      const spice = typeof attrs.spice === 'number' ? attrs.spice : 0;
      const tags = Array.isArray(attrs.tags) ? attrs.tags.map(String) : [];
      const variants = Array.isArray(attrs.variants)
        ? (attrs.variants as Array<{ label?: unknown; price?: unknown }>)
            .filter((v) => v && typeof v.label === 'string' && typeof v.price === 'number')
        : [];
      const allergens = typeof attrs.allergens === 'string' ? attrs.allergens.trim() : '';
      const durationMin = typeof attrs.duration_min === 'number' ? attrs.duration_min : null;
      const priceFrom = attrs.from === true;
      const unit = typeof attrs.unit === 'string' ? attrs.unit : '';
      const timing = typeof attrs.timing === 'string' ? attrs.timing : '';
      const soldOut = item.is_available === false || item.available === false;
      const groupId = item.category_id ?? item.group_id ?? '';

      const metaParts: string[] = [];
      if (durationMin) metaParts.push(`${durationMin} min`);
      if (unit) metaParts.push(unit);
      if (timing) metaParts.push(timing);
      if (attrs.jain === true) metaParts.push('Jain');
      if (spice > 0) metaParts.push('🌶'.repeat(Math.min(3, spice)));

      const itemPrice = variants.length > 0 ? Number(variants[0].price) : Math.round(item.price);
      const actionHtml = soldOut
        ? '<span class="pill">Sold out</span>'
        : isOrderMode
          ? `<div class="stepper" data-item-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.name)}" data-price="${itemPrice}" data-variant="${escapeHtml(variants[0]?.label ? String(variants[0].label) : '')}">
              <button type="button" class="dec" aria-label="Remove one">−</button>
              <span class="qty">0</span>
              <button type="button" class="inc" aria-label="Add one">+</button>
            </div>`
          : spec.id === 'boutique'
            ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn btn-sm btn-wa" href="${escapeHtml(buildWhatsAppLink(waNum, `Hi ${opts.shop.name}, I want to ask about ${item.name} (₹${Math.round(item.price)}).`))}" rel="noopener noreferrer">Ask on WhatsApp</a>
              </div>`
            : `<button type="button" class="btn btn-sm req-btn" data-name="${escapeHtml(item.name)}">${escapeHtml(spec.ctaMode === 'whatsapp_booking' ? 'Request slot' : 'Enquire')}</button>`;

      return `<div class="item-card${soldOut ? ' sold-out' : ''}" data-group="${escapeHtml(groupId)}" data-name="${escapeHtml(item.name.toLowerCase())}" data-veg="${isVegOnly}">
        ${img ? `<img class="item-img" src="${escapeHtml(img)}" alt="${escapeHtml(item.name)}" loading="lazy">` : ''}
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            ${veg ? `<span class="diet-dot ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : ''}"></span>` : ''}
            <strong>${escapeHtml(item.name)}</strong>
            ${tags.includes('bestseller') ? '<span class="pill" style="padding:3px 9px;font-size:11px">Bestseller</span>' : ''}
          </div>
          ${item.description ? `<p class="muted" style="margin:4px 0">${escapeHtml(item.description)}</p>` : ''}
          ${metaParts.length ? `<p class="caption" style="margin:2px 0">${escapeHtml(metaParts.join(' · '))}</p>` : ''}
          ${allergens ? `<p class="caption" style="margin:2px 0">Allergens: ${escapeHtml(allergens)}</p>` : ''}
          ${variants.length > 0 && !soldOut ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">${variants
            .map((v, idx) => `<button type="button" class="cat-pill var-pill${idx === 0 ? ' active' : ''}" style="padding:5px 12px;font-size:12px" data-target="${escapeHtml(item.id)}" data-vlabel="${escapeHtml(String(v.label))}" data-vprice="${Math.round(Number(v.price))}">${escapeHtml(String(v.label))} · &#8377;${Math.round(Number(v.price))}</button>`)
            .join('')}</div>` : ''}
          <div class="row" style="margin-top:8px">
            <span class="pill pill-primary price-tag" id="ptag-${escapeHtml(item.id)}">${priceFrom ? 'From ' : ''}&#8377;${itemPrice}</span>
            ${actionHtml}
          </div>
        </div>
      </div>`;
  };

  const sortedItems = [...opts.items].sort(
    (a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0),
  );
  const groupedSections: string[] = [];
  for (const grp of activeGroups) {
    const grpItems = sortedItems.filter((it) => (it.category_id ?? it.group_id ?? '') === grp.id);
    if (grpItems.length > 0) {
      groupedSections.push(
        `<div class="cat-section" data-group-section="${escapeHtml(grp.id)}">
          <h2 style="margin:18px 4px 10px">${escapeHtml(grp.name)}</h2>
          ${grpItems.map(renderItemCard).join('\n')}
        </div>`,
      );
    }
  }
  const ungroupedItems = sortedItems.filter(
    (it) => !activeGroups.some((g) => g.id === (it.category_id ?? it.group_id ?? '')),
  );
  if (ungroupedItems.length > 0) {
    groupedSections.push(
      `<div class="cat-section" data-group-section="">
        ${activeGroups.length > 0 ? `<h2 style="margin:18px 4px 10px">${escapeHtml(spec.itemsLabel[opts.lang])}</h2>` : ''}
        ${ungroupedItems.map(renderItemCard).join('\n')}
      </div>`,
    );
  }
  const itemCardsHtml = groupedSections.join('\n');

  const fssaiNote = isFood && opts.shop.settings?.fssai
    ? `<p class="caption">FSSAI Lic. No. ${escapeHtml(opts.shop.settings.fssai)}</p>`
    : '';
  const taxNote = isFood && opts.shop.settings?.pricesIncludeTax
    ? '<p class="caption">Prices include applicable taxes.</p>'
    : '';

  const orderSheetHtml = isOrderMode
    ? `<div id="cart-bar" class="floating-cart" style="display:none">
        <button id="view-cart-btn" type="button" class="btn">${escapeHtml(spec.ctaLabel[opts.lang])} · <span id="cart-count">0</span> items · &#8377;<span id="cart-total">0</span></button>
      </div>
      <div id="sheet-bd" class="sheet-backdrop">
        <div class="sheet">
          <div class="row">
            <h2 style="margin:0">${escapeHtml(spec.ctaLabel[opts.lang])}</h2>
            <button id="close-sheet" type="button" class="cat-pill">✕</button>
          </div>
          <div id="cart-lines" style="margin:12px 0"></div>
          ${opts.tableNumber ? `<p class="pill pill-primary" style="margin-bottom:8px">Table ${escapeHtml(opts.tableNumber)}</p>` : ''}
          <label for="c-name">Your name (optional)</label>
          <input id="c-name" type="text" maxlength="60" placeholder="Your name">
          <label for="c-note" style="margin-top:8px">Note (optional)</label>
          <textarea id="c-note" rows="2" maxlength="200" placeholder="Less spicy, extra chutney..."></textarea>
          <div style="margin-top:14px">
            <a id="send-wa-order" class="btn btn-wa" href="#" rel="noopener noreferrer">${escapeHtml(spec.ctaLabel[opts.lang])}</a>
          </div>
        </div>
      </div>`
    : `<div id="sheet-bd" class="sheet-backdrop">
        <div class="sheet">
          <div class="row">
            <h2 style="margin:0">${escapeHtml(spec.ctaLabel[opts.lang])}</h2>
            <button id="close-sheet" type="button" class="cat-pill">✕</button>
          </div>
          <p class="caption" style="margin:4px 0 12px">Request only — the shop will confirm availability on WhatsApp.</p>
          <p id="req-item-label" class="pill pill-primary" style="margin-bottom:10px"></p>
          <label>Preferred day</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0">
            <button type="button" class="cat-pill day-pill active" data-day="Today">Today</button>
            <button type="button" class="cat-pill day-pill" data-day="Tomorrow">Tomorrow</button>
          </div>
          <label>Preferred time</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0">
            <button type="button" class="cat-pill time-pill active" data-time="Morning">Morning</button>
            <button type="button" class="cat-pill time-pill" data-time="Afternoon">Afternoon</button>
            <button type="button" class="cat-pill time-pill" data-time="Evening">Evening</button>
          </div>
          <label for="r-name">Your name (optional)</label>
          <input id="r-name" type="text" maxlength="60" placeholder="Your name">
          <div style="margin-top:14px">
            <a id="send-wa-req" class="btn btn-wa" href="#" rel="noopener noreferrer">${escapeHtml(spec.ctaLabel[opts.lang])}</a>
          </div>
        </div>
      </div>`;

  const scriptHtml = `<script>(function(){
var wa="${escapeHtml(waNum)}",shop=${JSON.stringify(opts.shop.name).replace(/</g, '\\u003c')},shopId=${JSON.stringify(opts.shop.id).replace(/</g, '\\u003c')},table=${JSON.stringify(opts.tableNumber ?? '').replace(/</g, '\\u003c')};
var vegOnly=false,grp="",q="",cart={};
function filter(){
  document.querySelectorAll(".item-card").forEach(function(el){
    var ok=true;
    if(grp&&el.dataset.group!==grp)ok=false;
    if(q&&el.dataset.name.indexOf(q)===-1)ok=false;
    if(vegOnly&&el.dataset.veg!=="1")ok=false;
    el.style.display=ok?"flex":"none";
  });
  document.querySelectorAll(".cat-section").forEach(function(sec){
    var anyVisible=false;
    sec.querySelectorAll(".item-card").forEach(function(el){if(el.style.display!=="none")anyVisible=true;});
    sec.style.display=anyVisible?"block":"none";
  });
}
var sIn=document.getElementById("item-search");
if(sIn)sIn.addEventListener("input",function(){q=this.value.trim().toLowerCase();filter();});
document.querySelectorAll(".grp-pill").forEach(function(b){
  b.addEventListener("click",function(){
    document.querySelectorAll(".grp-pill").forEach(function(x){x.classList.remove("active");});
    b.classList.add("active");grp=b.dataset.group||"";filter();
  });
});
var vegBtn=document.getElementById("veg-toggle");
if(vegBtn)vegBtn.addEventListener("click",function(){vegOnly=!vegOnly;vegBtn.classList.toggle("active",vegOnly);filter();});
document.querySelectorAll(".var-pill").forEach(function(b){
  b.addEventListener("click",function(){
    var id=b.dataset.target;
    document.querySelectorAll('.var-pill[data-target="'+id+'"]').forEach(function(x){x.classList.remove("active");});
    b.classList.add("active");
    var st=document.querySelector('.stepper[data-item-id="'+id+'"]');
    if(st){st.dataset.variant=b.dataset.vlabel;st.dataset.price=b.dataset.vprice;}
    var pt=document.getElementById("ptag-"+id);
    if(pt)pt.textContent="\\u20B9"+b.dataset.vprice;
  });
});
function bump(k){try{navigator.sendBeacon("/api/counter",new Blob([JSON.stringify({shop_id:shopId,key:k})],{type:"application/json"}));}catch(_){}}
var bd=document.getElementById("sheet-bd"),cs=document.getElementById("close-sheet");
if(cs)cs.addEventListener("click",function(){bd.classList.remove("open");});
if(bd)bd.addEventListener("click",function(e){if(e.target===bd)bd.classList.remove("open");});
function syncCart(){
  var cnt=0,tot=0;
  Object.keys(cart).forEach(function(k){var it=cart[k];if(it.qty>0){cnt+=it.qty;tot+=it.qty*it.price;}else{delete cart[k];}});
  var bar=document.getElementById("cart-bar");
  if(bar){bar.style.display=cnt>0?"block":"none";document.getElementById("cart-count").textContent=String(cnt);document.getElementById("cart-total").textContent=String(Math.round(tot));}
}
document.querySelectorAll(".stepper").forEach(function(st){
  var qEl=st.querySelector(".qty");
  function upd(d){
    var key=st.dataset.itemId+"|"+(st.dataset.variant||"");
    var cur=cart[key]||{name:st.dataset.name,variant:st.dataset.variant||"",price:Number(st.dataset.price||0),qty:0};
    cur.qty=Math.max(0,cur.qty+d);cart[key]=cur;qEl.textContent=String(cur.qty);syncCart();
  }
  st.querySelector(".inc").addEventListener("click",function(){upd(1);});
  st.querySelector(".dec").addEventListener("click",function(){upd(-1);});
});
var vBtn=document.getElementById("view-cart-btn");
function buildOrderUrl(){
  var lines=["Order for "+shop];
  if(table)lines.push("Table: "+table);
  var nm=(document.getElementById("c-name")||{}).value||"";if(nm.trim())lines.push("Name: "+nm.trim());
  lines.push("");var tot=0;
  Object.keys(cart).forEach(function(k){var it=cart[k];if(it.qty>0){var sub=Math.round(it.qty*it.price);tot+=sub;lines.push(it.qty+" \\u00D7 "+it.name+(it.variant?" ("+it.variant+")":"")+" \\u2014 \\u20B9"+sub);}});
  lines.push("","Total: \\u20B9"+Math.round(tot));
  var nt=(document.getElementById("c-note")||{}).value||"";if(nt.trim())lines.push("Note: "+nt.trim());
  var msg=lines.join("\\n");if(msg.length>1500)msg=msg.slice(0,1485)+"\\n...(trimmed)";
  return "https://wa.me/"+wa+"?text="+encodeURIComponent(msg);
}
if(vBtn){
  vBtn.addEventListener("click",function(){
    var box=document.getElementById("cart-lines");box.textContent="";
    Object.keys(cart).forEach(function(k){var it=cart[k];var r=document.createElement("div");r.className="row";r.style.padding="4px 0";var s1=document.createElement("span");s1.textContent=it.qty+" \\u00D7 "+it.name+(it.variant?" ("+it.variant+")":"");var s2=document.createElement("strong");s2.textContent="\\u20B9"+Math.round(it.qty*it.price);r.appendChild(s1);r.appendChild(s2);box.appendChild(r);});
    document.getElementById("send-wa-order").href=buildOrderUrl();bd.classList.add("open");
  });
  ["c-name","c-note"].forEach(function(id){var e=document.getElementById(id);if(e)e.addEventListener("input",function(){document.getElementById("send-wa-order").href=buildOrderUrl();});});
  document.getElementById("send-wa-order").addEventListener("click",function(){document.getElementById("send-wa-order").href=buildOrderUrl();bump("order_sent");});
}
var reqItem="",reqDay="Today",reqTime="Morning";
function buildReqUrl(){
  var nm=(document.getElementById("r-name")||{}).value||"";
  var lines=["Request for "+shop];if(reqItem)lines.push("Item: "+reqItem);
  lines.push("Preferred day: "+reqDay,"Preferred time: "+reqTime);
  if(nm.trim())lines.push("Name: "+nm.trim());lines.push("(Request only)");
  return "https://wa.me/"+wa+"?text="+encodeURIComponent(lines.join("\\n"));
}
document.querySelectorAll(".req-btn").forEach(function(b){
  b.addEventListener("click",function(){
    reqItem=b.dataset.name||"";document.getElementById("req-item-label").textContent=reqItem;
    document.getElementById("send-wa-req").href=buildReqUrl();bd.classList.add("open");
  });
});
document.querySelectorAll(".day-pill").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".day-pill").forEach(function(x){x.classList.remove("active");});b.classList.add("active");reqDay=b.dataset.day;document.getElementById("send-wa-req").href=buildReqUrl();});});
document.querySelectorAll(".time-pill").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".time-pill").forEach(function(x){x.classList.remove("active");});b.classList.add("active");reqTime=b.dataset.time;document.getElementById("send-wa-req").href=buildReqUrl();});});
var rN=document.getElementById("r-name");if(rN)rN.addEventListener("input",function(){document.getElementById("send-wa-req").href=buildReqUrl();});
var sReq=document.getElementById("send-wa-req");if(sReq)sReq.addEventListener("click",function(){sReq.href=buildReqUrl();bump("request_sent");});
})();</script>`;

  return pageShell({
    title: pageTitle,
    description: opts.shop.description,
    lang: opts.lang,
    accentColor: accent,
    footerExtra: `${fssaiNote}${taxNote}`,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: `
      <div class="row" style="margin-bottom:8px">
        <a class="pill" href="${escapeHtml(backUrl)}">← ${escapeHtml(opts.shop.name)}</a>
        ${opts.tableNumber ? `<span class="pill pill-primary">Table ${escapeHtml(opts.tableNumber)}</span>` : langLinks(`/${encodeURIComponent(handle)}/${encodeURIComponent(spec.itemsPage ?? 'catalog')}`, opts.lang, opts.tableNumber ? `t=${encodeURIComponent(opts.tableNumber)}` : '')}
      </div>
      <div class="sticky-bar">
        <input id="item-search" type="search" placeholder="Search ${escapeHtml(spec.itemsLabel[opts.lang].toLowerCase())}...">
        <div class="cat-pills">
          <button type="button" class="cat-pill grp-pill active" data-group="">All</button>
          ${isFood ? '<button id="veg-toggle" type="button" class="cat-pill">Veg only</button>' : ''}
          ${activeGroups.map((g) => `<button type="button" class="cat-pill grp-pill" data-group="${escapeHtml(g.id)}">${escapeHtml(g.name)}</button>`).join('')}
        </div>
      </div>
      ${itemCardsHtml || `<div class="card"><p class="muted" style="margin:0">No ${escapeHtml(spec.itemsLabel[opts.lang].toLowerCase())} added yet.</p></div>`}
      ${orderSheetHtml}
      ${scriptHtml}`,
  });
}
