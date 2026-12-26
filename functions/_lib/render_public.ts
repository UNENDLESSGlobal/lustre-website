import { getBusinessType } from './business_registry.ts';
import {
  buildAutoLoginHeadScript,
  buildPersistCardHeadScript,
} from './customer_session.ts';
import QRCode from 'qrcode';
import { escapeHtml, pageShell, safeExternalUrl } from './html.ts';
import { getMessages, type LangCode } from './i18n.ts';
import { buildWhatsAppLink } from './phone.ts';
import { getShopHandle } from './public_id.ts';
import { renderShopBodyV2 } from './render_shop_v2.ts';
import type { WebsiteConfigV2 } from './website_config.ts';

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
  plan?: string;
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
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
  rules?: Record<string, unknown>;
  loyalty_config?: {
    points?: { enabled?: boolean; mode?: string; pointsPerVisit?: number; pointsPer100Inr?: number; pointValueInr?: number };
    stampCard?: { enabled?: boolean; totalStamps?: number; cardColor?: string; icon?: string; earnRule?: string; minBillInr?: number };
    tiers?: { enabled?: boolean; metric?: string; levels?: Array<{ name: string; threshold: number; multiplier: number; color: string; perk: string }> };
    cashback?: { enabled?: boolean; percent?: number; capPerBillInr?: number; minBillInr?: number };
    occasions?: { welcomeBonus?: number; birthdayBonus?: number };
    referral?: { enabled?: boolean; referrerBonus?: number; friendBonus?: number };
  };
  join_code: string;
  status: string;
}

export interface PublicReward {
  id: string;
  title: string;
  description?: string;
  points_cost: number;
  cost_type?: string;
  stamps_cost?: number;
  wallet_cost_inr?: number;
  reward_type?: string;
  discount_value?: number;
  image_url?: string;
  active: boolean;
}

export interface PublicReview {
  id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  photo_url?: string;
  review_date?: string;
  featured?: boolean;
}

export interface PublicPass {
  id: string;
  title: string;
  total_sessions: number;
  remaining_sessions: number;
  expires_at?: string | null;
}

export interface RatingSummary {
  average: number | null;
  count: number;
}

export interface PublicCustomer {
  id: string;
  name: string;
  card_token: string;
  marketing_opt_in: boolean;
  opted_out_at?: string | null;
  points_balance?: number;
  stamps_balance?: number;
  wallet_balance_inr?: number;
  current_tier?: string;
  referral_code?: string;
}

export interface PublicWebsite {
  published: boolean;
  config_version?: number;
  template: 'warm' | 'clean' | 'bold';
  sections: Array<{ id: string; title: string; enabled: boolean; type?: string }>;
  services: Array<{ id: string; name: string; price_inr?: number; photo_url?: string }>;
  gallery: string[];
  seo_title: string;
  seo_description: string;
  google_review_url: string;
  favicon_url?: string;
  share_image_url?: string;
  draft_config?: Record<string, unknown> | null;
  published_config?: Record<string, unknown> | null;
  config?: WebsiteConfigV2 | Record<string, unknown> | null;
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

export function renderNotFoundPage(lang: LangCode = 'en', headExtra = ''): string {
  const m = getMessages(lang);
  return pageShell({
    title: `${m.notFoundTitle} — Lustre`,
    lang,
    headExtra,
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
  clearCache?: boolean;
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
  const autoLoginScript = buildAutoLoginHeadScript({
    shopId: opts.shop.id,
    handle,
    lang: opts.lang,
    clearCache: opts.clearCache,
  });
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
    headExtra: `${autoLoginScript}${turnstileHead}`,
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
  stampsBalance?: number;
  walletBalance?: number;
  passes?: PublicPass[];
  recentLedger?: Array<{ points: number; stamps_delta?: number; wallet_delta?: number; type: string; note: string; created_at: string; expires_at?: string | null }>;
  rewards: PublicReward[];
  baseUrl: string;
  lang: LangCode;
  notice?: string;
}): Promise<string> {
  const m = getMessages(opts.lang);
  const firstName = opts.customer.name.trim().split(/\s+/)[0] || opts.customer.name;
  const stamps = opts.stampsBalance ?? 0;
  const wallet = opts.walletBalance ?? 0;
  const lcfg = opts.shop.loyalty_config;
  const stampEnabled = Boolean(lcfg?.stampCard?.enabled);
  const totalStamps = Math.max(3, Math.min(30, Number(lcfg?.stampCard?.totalStamps ?? 8)));
  const stampColor = lcfg?.stampCard?.cardColor || opts.shop.settings?.accent || opts.shop.theme?.primary || '#0B6B5D';
  const activeRewards = opts.rewards
    .filter((r) => r.active !== false)
    .sort((a, b) => a.points_cost - b.points_cost);

  const nextReward = activeRewards.find((r) => (r.cost_type === 'stamps' ? (r.stamps_cost ?? 0) > stamps : r.points_cost > opts.pointsBalance)) ?? activeRewards[0];
  const progressPct = nextReward
    ? nextReward.cost_type === 'stamps'
      ? Math.min(100, Math.round((stamps / Math.max(1, nextReward.stamps_cost ?? 1)) * 100))
      : Math.min(100, Math.round((opts.pointsBalance / Math.max(1, nextReward.points_cost)) * 100))
    : 100;
  const cardUrl = `${opts.baseUrl.replace(/\/$/, '')}/c/${encodeURIComponent(opts.customer.card_token)}`;
  const qrSvg = await renderQrSvg(cardUrl);
  const handle = getShopHandle(opts.shop);
  const waNumber = opts.shop.whatsapp_number || opts.shop.phone;
  const waLink = waNumber
    ? buildWhatsAppLink(waNumber, `Hi ${opts.shop.name}! (${handle}) My name is ${firstName}.`)
    : '#';
  const refParam = opts.customer.referral_code || opts.customer.card_token;
  const refUrl = `${opts.baseUrl.replace(/\/$/, '')}/${encodeURIComponent(handle)}/join?ref=${encodeURIComponent(refParam)}`;
  const referWaLink = `https://wa.me/?text=${encodeURIComponent(`Join ${opts.shop.name} rewards and earn bonus points: ${refUrl}`)}`;

  const progressText = nextReward
    ? nextReward.cost_type === 'stamps'
      ? stamps >= (nextReward.stamps_cost ?? 1)
        ? m.rewardUnlocked
        : `${(nextReward.stamps_cost ?? 1) - stamps} stamps left for ${nextReward.title}`
      : opts.pointsBalance >= nextReward.points_cost
        ? m.rewardUnlocked
        : `${nextReward.points_cost - opts.pointsBalance} ${m.pointsNeeded} ${nextReward.title}`
    : '';

  const expiringSoon = (opts.recentLedger ?? []).find(
    (l) => l.points > 0 && l.expires_at && new Date(l.expires_at).getTime() - Date.now() < 30 * 86400 * 1000 && new Date(l.expires_at).getTime() > Date.now(),
  );

  const stampGridHtml = stampEnabled
    ? `<div class="card" style="border-top:4px solid ${escapeHtml(stampColor)}">
        <div class="row" style="margin-bottom:10px">
          <h2 style="margin:0">Stamp Card</h2>
          <span class="pill pill-primary">${stamps % totalStamps} / ${totalStamps}</span>
        </div>
        <div class="stamp-grid">
          ${Array.from({ length: totalStamps }, (_, idx) => {
            const filled = idx < (stamps >= totalStamps && stamps % totalStamps === 0 ? totalStamps : stamps % totalStamps);
            return `<div class="stamp-dot${filled ? ' filled' : ''}" style="${filled ? `background:${escapeHtml(stampColor)};border-color:${escapeHtml(stampColor)};color:#fff` : ''}">${filled ? '★' : idx + 1}</div>`;
          }).join('')}
        </div>
      </div>`
    : '';

  const passesHtml = (opts.passes ?? []).length > 0
    ? `<div class="card">
        <h2>Active Session Passes</h2>
        ${(opts.passes ?? []).map((p) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)">
          <strong>${escapeHtml(p.title)}</strong>
          <span class="pill pill-success">${p.remaining_sessions} / ${p.total_sessions} left</span>
        </div>`).join('')}
      </div>`
    : '';

  const historyHtml = (opts.recentLedger ?? []).length > 0
    ? `<div class="card">
        <h2>Recent Activity</h2>
        ${(opts.recentLedger ?? []).map((row) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--border);font-size:14px">
          <div>
            <strong>${escapeHtml(row.note || row.type)}</strong>
            <div class="caption">${escapeHtml(row.created_at.slice(0, 10))}</div>
          </div>
          <span class="pill ${row.points >= 0 ? 'pill-success' : 'pill-neutral'}">${row.points >= 0 ? '+' : ''}${row.points} pts${row.stamps_delta ? ` · +${row.stamps_delta} ★` : ''}${row.wallet_delta ? ` · ₹${row.wallet_delta}` : ''}</span>
        </div>`).join('')}
      </div>`
    : '';

  const cacheScript = buildPersistCardHeadScript({
    shopId: opts.shop.id,
    handle,
    token: opts.customer.card_token,
  });

  return pageShell({
    title: `${firstName} — ${opts.shop.name}`,
    lang: opts.lang,
    accentColor: stampColor,
    headExtra: cacheScript,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: `
      <div class="row" style="margin-bottom:12px">
        <a class="badge" href="/${encodeURIComponent(handle)}?lang=${escapeHtml(opts.lang)}">← ${escapeHtml(opts.shop.name)}</a>
        ${langLinks(`/c/${encodeURIComponent(opts.customer.card_token)}`, opts.lang)}
      </div>
      ${opts.notice ? `<div class="warn">${escapeHtml(opts.notice)}</div>` : ''}
      ${expiringSoon ? `<div class="warn">Heads up: ${expiringSoon.points} points expire on ${escapeHtml(expiringSoon.expires_at!.slice(0, 10))}.</div>` : ''}
      <div class="card">
        <div class="row">
          <p class="muted" style="margin:0">${escapeHtml(m.hiCustomer)}, ${escapeHtml(firstName)}</p>
          ${opts.customer.current_tier ? `<span class="pill pill-primary">${escapeHtml(opts.customer.current_tier)} Member</span>` : ''}
        </div>
        <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:baseline;margin-top:6px">
          <div class="points">${opts.pointsBalance} <span style="font-size:18px;font-weight:600">pts</span></div>
          ${wallet > 0 ? `<div class="pill pill-success" style="font-size:16px">Wallet: &#8377;${Math.round(wallet)}</div>` : ''}
        </div>
        <p class="muted" style="margin:4px 0">${escapeHtml(m.pointsBalance)}</p>
        ${nextReward ? `
          <div style="margin-top:12px">
            <div class="row"><strong style="font-size:14px">${escapeHtml(m.nextRewardProgress)}</strong><span class="muted">${progressPct}%</span></div>
            <div class="bar"><span style="width:${progressPct}%"></span></div>
            <p class="muted" style="margin:4px 0">${escapeHtml(progressText)}</p>
          </div>` : ''}
        <div style="margin-top:14px;display:grid;gap:10px">
          ${waNumber ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(m.sayHiWhatsapp)}</a>` : ''}
          <a class="btn btn-outline" href="${escapeHtml(referWaLink)}" rel="noopener noreferrer">${escapeHtml(m.referFriend)} (${escapeHtml(refParam)})</a>
        </div>
      </div>
      ${stampGridHtml}
      ${passesHtml}
      <div class="card" style="text-align:center">
        <h2>${escapeHtml(m.personalQrTitle)}</h2>
        <div class="qr-box">${qrSvg}</div>
        <p class="muted" style="margin:10px 0 0">${escapeHtml(m.personalQrHint)}</p>
      </div>
      ${activeRewards.length > 0 ? `<div class="card">
        <h2>${escapeHtml(m.rewardsList)}</h2>
        ${activeRewards.map((r) => {
          const costBadge = r.cost_type === 'stamps'
            ? `${r.stamps_cost ?? 1} stamps`
            : r.cost_type === 'wallet'
              ? `₹${r.wallet_cost_inr ?? 0}`
              : `${r.points_cost} pts`;
          return `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)">
            <div><strong>${escapeHtml(r.title)}</strong>${r.description ? `<div class="caption">${escapeHtml(r.description)}</div>` : ''}</div>
            <span class="badge">${escapeHtml(costBadge)}</span>
          </div>`;
        }).join('')}
      </div>` : ''}
      ${historyHtml}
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
          <a class="btn btn-outline btn-sm" href="/${encodeURIComponent(handle)}/join?logout=1&amp;lang=${escapeHtml(opts.lang)}">Switch account / Log out</a>
        </div>
      </div>`,
  });
}

export function renderReviewSubmissionPage(opts: {
  shop: PublicShop;
  lang: LangCode;
  submitted?: boolean;
}): string {
  const m = getMessages(opts.lang);
  const handle = getShopHandle(opts.shop);
  return pageShell({
    title: `Rate ${opts.shop.name}`,
    lang: opts.lang,
    accentColor: opts.shop.settings?.accent ?? opts.shop.theme?.primary,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: `
      <div style="margin-bottom:12px">
        <a class="badge" href="/${encodeURIComponent(handle)}?lang=${escapeHtml(opts.lang)}">← ${escapeHtml(opts.shop.name)}</a>
      </div>
      <div class="card">
        <h1>Rate ${escapeHtml(opts.shop.name)}</h1>
        ${opts.submitted
          ? `<div class="pill pill-success" style="margin-bottom:12px">Thank you! Your review has been received and will appear once approved by the owner.</div>
             <a class="btn" href="/${encodeURIComponent(handle)}?lang=${escapeHtml(opts.lang)}">Back to ${escapeHtml(opts.shop.name)}</a>`
          : `<p class="muted">Share your experience with future customers. Reviews appear on the website after owner approval.</p>
             <form method="post" action="/api/review">
               <input type="hidden" name="shop_id" value="${escapeHtml(opts.shop.id)}">
               <input type="hidden" name="shop_handle" value="${escapeHtml(handle)}">
               <input type="hidden" name="lang" value="${escapeHtml(opts.lang)}">
               <input type="text" name="website_url" style="display:none" tabindex="-1" autocomplete="off">
               <label for="rv-rating">Your Rating (1 to 5 stars)</label>
               <select id="rv-rating" name="rating">
                 <option value="5">★★★★★ (5) Excellent</option>
                 <option value="4">★★★★☆ (4) Great</option>
                 <option value="3">★★★☆☆ (3) Good</option>
                 <option value="2">★★☆☆☆ (2) Fair</option>
                 <option value="1">★☆☆☆☆ (1) Needs improvement</option>
               </select>
               <label for="rv-name">${escapeHtml(m.yourName)}</label>
               <input id="rv-name" name="name" type="text" required maxlength="80" placeholder="Your name">
               <label for="rv-comment">Review details (optional)</label>
               <textarea id="rv-comment" name="comment" rows="3" maxlength="600" placeholder="What did you love most?"></textarea>
               <div style="margin-top:14px">
                 <button type="submit" class="btn">Submit Review</button>
               </div>
             </form>`}
      </div>`,
  });
}

export async function renderShopRewardsPortalPage(opts: {
  shop: PublicShop;
  rewards: PublicReward[];
  baseUrl: string;
  lang: LangCode;
  notice?: string;
  clearCache?: boolean;
}): Promise<string> {
  const m = getMessages(opts.lang);
  const handle = getShopHandle(opts.shop);
  const lcfg = opts.shop.loyalty_config;
  const joinUrl = `${opts.baseUrl.replace(/\/$/, '')}/${encodeURIComponent(handle)}/join`;
  const qrSvg = await renderQrSvg(joinUrl);
  const autoLoginScript = buildAutoLoginHeadScript({
    shopId: opts.shop.id,
    handle,
    lang: opts.lang,
    clearCache: opts.clearCache,
  });
  const ptDesc = lcfg?.points?.mode === 'spend'
    ? `Earn ${lcfg.points.pointsPer100Inr ?? 10} points per ₹100 spent`
    : `Earn ${lcfg?.points?.pointsPerVisit ?? 1} point(s) every visit`;
  const stampDesc = lcfg?.stampCard?.enabled
    ? `Collect ${lcfg.stampCard.totalStamps ?? 8} stamps on your card for milestone treats`
    : '';
  const cashbackDesc = lcfg?.cashback?.enabled
    ? `Get ${lcfg.cashback.percent ?? 3}% cashback wallet credit on eligible bills`
    : '';

  return pageShell({
    title: `${opts.shop.name} — Loyalty & Rewards`,
    lang: opts.lang,
    accentColor: opts.shop.settings?.accent ?? opts.shop.theme?.primary,
    headExtra: autoLoginScript,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: `
      <div style="margin-bottom:12px">
        <a class="badge" href="/${encodeURIComponent(handle)}?lang=${escapeHtml(opts.lang)}">← ${escapeHtml(opts.shop.name)}</a>
      </div>
      ${opts.notice ? `<div class="warn">${escapeHtml(opts.notice)}</div>` : ''}
      <div class="card">
        <h1>${escapeHtml(opts.shop.name)} Rewards</h1>
        <p class="muted">${escapeHtml([ptDesc, stampDesc, cashbackDesc].filter(Boolean).join(' · '))}</p>
        <div class="qr-box" style="margin:10px 0">${qrSvg}</div>
        <a class="btn" href="${escapeHtml(joinUrl)}">${escapeHtml(m.joinRewardsCta)}</a>
      </div>
      <div class="card">
        <h2>Already a member? View your card</h2>
        <form method="post" action="/${encodeURIComponent(handle)}/rewards">
          <label for="rw-phone">10-digit Mobile Number</label>
          <input id="rw-phone" name="phone" type="tel" required inputmode="tel" maxlength="16" placeholder="98300 11223">
          <div style="margin-top:12px"><button class="btn btn-outline" type="submit">Open My Digital Card</button></div>
        </form>
      </div>
      ${opts.rewards.length > 0 ? `<div class="card">
        <h2>Rewards Catalogue</h2>
        ${opts.rewards.map((r) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)">
          <strong>${escapeHtml(r.title)}</strong>
          <span class="pill pill-primary">${r.cost_type === 'stamps' ? `${r.stamps_cost ?? 1} stamps` : `${r.points_cost} pts`}</span>
        </div>`).join('')}
      </div>` : ''}`,
  });
}

export function renderLegalPage(opts: {
  doc: 'privacy' | 'terms';
  lang: LangCode;
}): string {
  const isPrivacy = opts.doc === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions';
  const contactEmail = 'connectlustre@gmail.com';
  const contactWa = '+91 98315 41520';
  const contactWaUrl = 'https://wa.me/919831541520';
  const navSwitch = `<div class="row" style="margin-bottom:14px;gap:12px;flex-wrap:wrap">
    <a href="/">&larr; Back to Lustre</a>
    <span style="display:flex;gap:14px;font-size:14px">
      <a href="/privacy"${isPrivacy ? ' style="font-weight:700;text-decoration:underline"' : ''}>Privacy Policy</a>
      <a href="/terms"${!isPrivacy ? ' style="font-weight:700;text-decoration:underline"' : ''}>Terms &amp; Conditions</a>
    </span>
  </div>`;

  return pageShell({
    title: `${title} — Lustre`,
    lang: opts.lang,
    body: isPrivacy
      ? `${navSwitch}<div class="card">
          <h1>Privacy Policy</h1>
          <p class="caption">Effective &amp; last updated: 26 December 2026 &middot; Platform: <code>connectlustre.pages.dev</code> &amp; <code>dev.uselustre.lustre</code> &middot; Contact: <a href="mailto:${contactEmail}">${contactEmail}</a> &middot; WhatsApp: <a href="${contactWaUrl}" rel="noopener noreferrer">${contactWa}</a></p>

          <h2>1. Scope &amp; Who We Are</h2>
          <p>This Privacy Policy explains how <strong>Lustre</strong> collects, uses, stores, shares, and protects personal data across <code>connectlustre.pages.dev</code>, public shop websites, QR menus, digital loyalty cards, and the Lustre Android app (<code>dev.uselustre.lustre</code>). It aligns with India&apos;s DPDP Act, 2023 &amp; DPDP Rules, 2025, the IT Act, 2000 &amp; applicable rules, and—where residents of those regions access Lustre—the EU/UK GDPR and California CCPA/CPRA.</p>

          <h2>2. Our Legal Role (Data Fiduciary vs. Data Processor)</h2>
          <p>For <strong>shop owner accounts</strong>, subscriptions, security logs, and direct support messages, Lustre is a <strong>Data Fiduciary / Controller / Business</strong>. For <strong>end-customer records</strong> collected on behalf of a shop (loyalty points, orders, enquiries, reviews, optional birthdays, opt-ins, blocklists), <strong>that Shop Owner is the Data Fiduciary / Controller</strong> and Lustre acts solely as a <strong>Data Processor / Service Provider</strong> on the Shop Owner&apos;s instructions. Lustre does <strong>not</strong> sell, rent, or independently market to a shop&apos;s customers.</p>

          <h2>3. Data We Collect &amp; Purposes</h2>
          <p>We process: (a) <strong>Owner account data</strong> (email, display name, avatar via Google Sign-In, plan validity); (b) <strong>Shop &amp; storefront content</strong> (business name, <code>@username</code>, category, phone/WhatsApp, address, hours, compliance/licence disclosures, menus, tables, media metadata); (c) <strong>End-customer records for shops</strong> (name, mobile number, optional birthday day/month—disabled for Tuition businesses—visit/point/stamp/wallet ledger, orders, enquiries, moderated reviews, consent/opt-out &amp; blocklist flags); (d) <strong>Security &amp; device telemetry</strong> (IP for rate limiting, user-agent, health/error logs, AI quota counts, local Android offline storage, optional on-device camera for QR scanning/menu capture). We do <strong>not</strong> collect or store card numbers, CVV, bank credentials, or UPI PINs.</p>
          <p>Lawful bases include contract performance, user/customer consent (DPDP &sect;6 / GDPR Art. 6(1)(a),(b)), legitimate interests for security and abuse prevention, and legal compliance. We do <strong>not</strong> sell personal data, run ad networks, or conduct automated profiling producing legal effects.</p>

          <h2>4. Cookies, Local Storage &amp; QR Auto-Login</h2>
          <p>Digital loyalty cards use an essential <code>HttpOnly; Secure; SameSite=Lax</code> session cookie (<code>lustre_card_&lt;shopId&gt;</code>) and browser <code>localStorage</code> preferences/references so returning customers scanning a shop QR code return straight to their card. Optional Cloudflare Turnstile tokens prevent automated abuse. Lustre uses no advertising cookies.</p>

          <h2>5. Google Sign-In &amp; Restricted Google Drive (<code>drive.file</code>)</h2>
          <p>Continue with Google requests only basic identity scopes (<code>openid</code>, <code>email</code>, <code>profile</code>). When connecting Google Drive for optional backups, Lustre requests only the restricted <code>https://www.googleapis.com/auth/drive.file</code> scope to manage a dedicated <code>Lustre - &lt;Shop name&gt;</code> folder. Lustre cannot browse or modify your other Drive files and <strong>never stores Google OAuth access or refresh tokens on our servers</strong>. Public media is served through sandboxed <code>/media/&lt;id&gt;</code> links only when enabled. Disconnect anytime in <strong>Storage &amp; Media Library</strong> or revoke access at <a href="https://myaccount.google.com/permissions" rel="noopener noreferrer">myaccount.google.com/permissions</a>.</p>
          <p><strong>Google API Limited Use Disclosure:</strong> Lustre&apos;s use and transfer to any other app of information received from Google APIs adheres strictly to the <a href="https://developers.google.com/terms/api-data-user-policy" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the <strong>Limited Use</strong> requirements. Google data and Drive files are never sold, used for ads, read by humans except with explicit consent or for security/law, or used to train generalized AI/ML models.</p>

          <h2>6. AI Features (Menu Scanner &amp; Business Insights Chatbot)</h2>
          <p>For business insights, our database function (<code>ai_get_skill_payload</code>) sends only compact <strong>aggregated counts and sums</strong> (sales totals, order counts, menu item names/prices, table labels, loyalty totals, and setup flags)—never customer names, phone numbers, emails, addresses, or birthdays. Chat prompts and the last 3 trimmed turns pass through automated PII redaction (masking emails, phone numbers, and 12–16 digit card/ID-like numbers) before reaching any model. Menu photo scans are routed transiently for OCR extraction and are not permanently stored on Lustre servers or in logs.</p>
          <p>Requests load-balance with automatic fallback across configured backend providers: <strong>Menu OCR:</strong> Gemini &rarr; Groq &rarr; Mistral &rarr; OpenRouter &rarr; Cloudflare Workers AI; <strong>Business Insights:</strong> Gemini &rarr; Groq &rarr; SambaNova &rarr; NVIDIA &rarr; OpenRouter &rarr; Cloudflare Workers AI; <strong>Setup Q&amp;A:</strong> Gemini &rarr; Groq &rarr; Cohere &rarr; Mistral &rarr; Cloudflare Workers AI &rarr; OpenRouter. Usage logs (<code>ai_usage_log</code>) store only operational metadata (provider, model, hashed key prefix, tokens, latency, status), never prompt text or images. OpenRouter requests specify <code>data_collection: &quot;deny&quot;</code>, and Cloudflare Workers AI applies zero data retention without training on customer content; however, <strong>some free or developer-tier third-party AI endpoints may temporarily log inputs for abuse monitoring (up to 30 days) or, outside the EEA/UK/Switzerland, use inputs/outputs to improve models</strong>. Core menu/QR/loyalty features work without AI. <strong>Do NOT upload human faces, customer PII, IDs, payment details, medical records, or confidential documents to AI features.</strong></p>

          <h2>7. Subprocessors &amp; Cross-Border Transfers</h2>
          <p>Key subprocessors: <a href="https://supabase.com/privacy" rel="noopener noreferrer">Supabase</a> (Auth, Postgres RLS, Tokyo <code>ap-northeast-1</code>, <a href="https://supabase.com/legal/dpa" rel="noopener noreferrer">DPA</a>); Cloudflare (Pages, Functions, <code>lustre-cron</code> Worker, CDN, Turnstile, Workers AI); Google (OAuth, Drive <code>drive.file</code>, Fonts); backend AI inference pool; and WhatsApp / Meta (<code>wa.me</code> links opened directly on the user&apos;s device as an independent third party). Transfers comply with DPDP Act &sect;16 (no transfers to restricted notified jurisdictions) and rely on vendor DPAs/SCCs where GDPR/UK GDPR applies.</p>

          <h2>8. Children &amp; Minors</h2>
          <p>Lustre accounts are for operators aged <strong>18+</strong>. We do not knowingly collect data directly from children under 13 (COPPA) or under 18 without verifiable parental/guardian consent (DPDP Act &sect;9). <code>Tuition</code> profiles have birthday collection disabled in software. Shop Owners must obtain verifiable parental consent before storing minor data or publishing photos of minors.</p>

          <h2>9. Data Retention &amp; Automated Deletion</h2>
          <p>Active account/shop data is kept while the account stays open. Prior <code>@username</code> redirect aliases expire after <strong>90 days</strong>. AI response caches expire after <strong>15 minutes</strong> (insights) or <strong>24 hours</strong> (setup Q&amp;A). AI usage logs are auto-purged after <strong>30 days</strong> and rate-limit records after <strong>3 days</strong> by daily <code>lustre-cron</code> housekeeping. Deleted accounts are removed immediately from live tables; encrypted vendor backups cycle out within standard windows (typically 30–90 days).</p>

          <h2>10. Security, Admin Access &amp; Breach Notification</h2>
          <p>We apply TLS in transit, Supabase Postgres RLS tenant isolation, server-only secrets, automated chat PII redaction, atomic rate/quota limits, strict upload validation, sandboxed <code>/media/[id]</code> headers, and <code>HttpOnly</code> cookies. <strong>Transparency on Admin Access:</strong> Records in Supabase are not end-to-end encrypted against Lustre; authorised Lustre operator(s)/administrators have console and service-role access strictly as needed for security, abuse/fraud prevention, billing verification, debugging, support, data export/deletion, maintenance, or legal compliance—never to sell or independently market to a shop&apos;s customers. Confirmed personal data breaches will be investigated promptly and notified without undue delay in accordance with applicable statutory timelines (including CERT-In 6-hour incident reporting where triggered, DPDP Act &sect;8(6) / Rule 7 72-hour reporting upon commencement, and GDPR Art. 33 where applicable).</p>

          <h2>11. Your Rights &amp; Self-Serve Controls</h2>
          <p>Shop Owners can <strong>export all data (JSON)</strong>, submit a <strong>deletion request</strong>, or <strong>permanently delete their account</strong> (typing <code>DELETE</code>) anytime in <strong>Settings / More &rarr; Privacy &amp; data</strong>, and disconnect Google Drive under <strong>Storage &amp; Media Library</strong>. Customers may opt out of WhatsApp offers or request deletion directly from their loyalty card (<code>/c/&lt;token&gt;</code>), from the Shop, or via email. You also retain applicable rights to access, correction, consent withdrawal, DPDP &sect;14 nomination, non-discrimination (no sale/sharing of personal information), and to complain to the Data Protection Board of India, EU/UK supervisory authorities, or California CPPA/AG.</p>

          <h2>12. Grievance Officer &amp; Changes</h2>
          <p>Grievance Desk: <a href="mailto:${contactEmail}">${contactEmail}</a> &middot; WhatsApp: <a href="${contactWaUrl}" rel="noopener noreferrer">${contactWa}</a>. Timelines: acknowledged within <strong>24 hours</strong> (24-hour removal review for IT Rules Rule 3(2)(b) intimate/impersonation claims); resolved within <strong>15 days</strong> (IT Rules, 2021) or <strong>30 days</strong> (consumer/data requests). Material policy updates will be posted with a revised date and notified where required by law.</p>
        </div>`
      : `${navSwitch}<div class="card">
          <h1>Terms and Conditions</h1>
          <p class="caption">Effective &amp; last updated: 26 December 2026 &middot; Platform: <code>connectlustre.pages.dev</code> &amp; <code>dev.uselustre.lustre</code> &middot; Contact: <a href="mailto:${contactEmail}">${contactEmail}</a> &middot; WhatsApp: <a href="${contactWaUrl}" rel="noopener noreferrer">${contactWa}</a></p>

          <h2>1. Acceptance &amp; Eligibility</h2>
          <p>These Terms govern your use of Lustre (<code>connectlustre.pages.dev</code>, public shop websites, QR menus, loyalty cards, and Android app <code>dev.uselustre.lustre</code>). By accessing or using Lustre you agree to these Terms and our <a href="/privacy">Privacy Policy</a>. You must be at least <strong>18 years old</strong> (or legal majority) and authorised to bind any business you register.</p>

          <h2>2. Service Scope &amp; Explicit Exclusions</h2>
          <p>Lustre is a SaaS platform and technology intermediary (IT Act, 2000 &sect;79) providing digital menus, QR codes, loyalty tracking, enquiries, reviews, optional Google Drive backups, AI helpers, and WhatsApp link helpers. Lustre is <strong>NOT</strong>: a restaurant, food operator, pharmacy, clinic, school, or seller of goods/services; responsible for food safety, allergens, FSSAI/drug licences, or pricing; a Payment Aggregator, bank, wallet, or escrow service; a GST invoicing, accounting, tax, or legal advisor; or a telecom/bulk-messaging provider. All consumer contracts for food, products, services, and in-store offers are strictly between the <strong>Shop Owner and End Customer</strong>.</p>

          <h2>3. Accounts, Limits &amp; <code>@username</code> Handles</h2>
          <p>Keep login credentials and your Counter Mode PIN confidential. Standard/free accounts are capped at <strong>3 shops per owner</strong>. Claimed <code>@username</code> handles are subject to reserved-word and trademark/anti-impersonation protections. Validly changed handles remain active as a <strong>90-day 301 redirect alias</strong> so printed QR codes continue working.</p>

          <h2>4. Shop Owner Responsibilities &amp; WhatsApp Anti-Spam</h2>
          <p>Shop Owners are solely responsible for accurate shop info, INR pricing, allergens, tax/FSSAI/pharmacy licences, honouring loyalty rewards, lawful review moderation, acting as Data Fiduciary/Controller for customer data (including verifiable parental consent for minors), and obtaining <strong>prior, explicit, documented WhatsApp opt-in</strong> naming their business before opening <code>wa.me</code> links to message customers. Spam, purchased lists, or ignoring STOP/blocklists violate Meta&apos;s WhatsApp Business Policy, DPDP Act, and telecom rules (including TRAI/DLT for any fallback SMS/voice) and are strictly prohibited.</p>

          <h2>5. AI Features Disclaimer</h2>
          <p>AI business insights, charts, and Menu Photo Scanner (OCR) outputs are probabilistic and may contain errors, omissions, or wrong prices. <strong>Always manually verify scanned menu items and prices before publishing</strong> and never rely on AI outputs as legal, tax, medical, or guaranteed financial advice. Do not submit personal data, faces, IDs, or payment details to AI tools. Daily fair-use caps apply; prompt injection or quota abuse may result in suspension.</p>

          <h2>6. Plans, Manual UPI Renewal &amp; Refunds</h2>
          <p>Free trial (30 days full access, up to 3 shops) and optional paid plans (Monthly &#8377;499 / 30 days; Yearly &#8377;4,999 / 365 days) are offered on the <strong>website only</strong>; the Android app displays only plan validity with no in-app payments. Website renewals use direct UPI intent links with <strong>no auto-debit</strong> and manual activation within <strong>24 hours</strong> of receiving your payment screenshot. Expired plans pause public websites/QR ordering read-only while keeping owner data exportable/deletable. Completed digital plan fees are <strong>generally non-refundable once activated</strong>, except for duplicate/overpayments, failed activation, or non-waivable statutory consumer refund/cooling-off rights.</p>

          <h2>7. Content, Google Drive &amp; Acceptable Use</h2>
          <p>You retain ownership of your Shop Content and Google Drive files and grant Lustre a limited licence to host, cache, format, and display published content while operating the Services. You warrant you hold all IP and publicity rights. Prohibited uses include illegal goods, drugs, weapons, fraud, hate speech, defamation, obscenity, CSAM, IP infringement, malware, scraping, XSS/SQLi, and bypassing quotas. Report unlawful/infringing content to <a href="mailto:${contactEmail}">${contactEmail}</a> for IT Act &sect;79 / IT Rules 2021 notice-and-takedown review (24-hour review for Rule 3(2)(b) claims).</p>

          <h2>8. Intellectual Property &amp; Third-Party Services</h2>
          <p>Lustre retains ownership of its software, brand, logo, UI, and QR templates. Lustre integrates independent third parties (Supabase, Cloudflare, Google, AI inference providers, WhatsApp, UPI apps) whose outages or policy changes are outside Lustre&apos;s control.</p>

          <h2>9. Disclaimer of Warranties</h2>
          <p>To the maximum extent permitted by applicable law, the Services are provided <strong>&quot;as is&quot; and &quot;as available&quot;</strong> without implied warranties of uninterrupted uptime, zero errors, revenue outcomes, or AI accuracy, without excluding non-waivable statutory rights.</p>

          <h2>10. Limitation of Liability &amp; Indemnification</h2>
          <p>To the maximum extent permitted by law, Lustre excludes indirect, incidental, special, consequential, and punitive damages (including lost profits or shop-customer disputes). Lustre&apos;s aggregate liability in any 12-month period is capped at the <strong>total fees actually paid by you to Lustre in the preceding 12 months</strong> (or <strong>&#8377;1,000 INR</strong> on a free tier). <strong>Mandatory Carve-Out:</strong> Nothing limits liability for death/personal injury caused by negligence, fraud, wilful misconduct, or any statutory liability that cannot lawfully be excluded (e.g., India Consumer Protection Act, 2019, Contract Act, 1872, UK Consumer Rights Act 2015, EU Directive 93/13/EEC).</p>
          <p>Shop Owners indemnify Lustre from third-party claims, fines, and reasonable legal fees arising from their Shop Content, food/product safety, missing licences, unconsented WhatsApp messaging, unlawful personal/minor data processing, IP infringement, or breach of these Terms (excluding claims caused directly by Lustre&apos;s wilful misconduct or gross negligence).</p>

          <h2>11. Suspension, Termination &amp; Force Majeure</h2>
          <p>You may stop using Lustre and permanently delete your account anytime in <strong>Settings / More &rarr; Privacy &amp; data</strong>. Please periodically download a copy of your data via <strong>Export all my data (JSON)</strong>, as Lustre is not an archival backup vault. Lustre may suspend/terminate for material breach, spam, fraud, security/legal risk, or non-payment. Neither party is liable for delays caused by force majeure events beyond reasonable control.</p>

          <h2>12. Data Processing Terms (DPDP &sect;8(2) &amp; GDPR Art. 28)</h2>
          <p>For End-Customer personal data submitted through a Shop, this section forms a binding processor contract between the Shop Owner (Data Fiduciary / Controller) and Lustre (Data Processor / Service Provider). Lustre processes customer data solely on your documented instructions to deliver and secure the Services under confidentiality, never sells or independently markets to your customers, maintains authorised operator Supabase access strictly for support/security/billing/maintenance/legal compliance (records are not end-to-end encrypted against platform administrators), applies reasonable safeguards and engages the subprocessors disclosed in our <a href="/privacy">Privacy Policy</a>, supports self-serve access/export/erasure, notifies you without undue delay of confirmed breaches affecting your shop, and deletes/returns live data upon termination (subject to legal retention and rolling encrypted backups).</p>

          <h2>13. Governing Law, Disputes &amp; Consumer Rights</h2>
          <p>These Terms are governed by the <strong>laws of India</strong>. Please contact <a href="mailto:${contactEmail}">${contactEmail}</a> first for 30-day good-faith informal resolution (without limiting statutory limitation periods under Contract Act &sect;28). Business disputes are subject to the exclusive jurisdiction of competent courts in <strong>Kolkata, West Bengal, India</strong> (parties may also mutually agree in writing to arbitration seated in Kolkata under the Arbitration and Conciliation Act, 1996). <strong>Nothing deprives an individual consumer of statutory rights to approach a Consumer Disputes Redressal Commission, the Data Protection Board of India, or any mandatory local forum.</strong></p>

          <h2>14. General &amp; Grievance Officer</h2>
          <p>If any clause is held invalid, the rest remain enforceable. Delay in enforcement is not a waiver. These Terms and the <a href="/privacy">Privacy Policy</a> form the entire agreement; the English version governs. Material updates will be notified before taking effect where required by law. Grievance Desk: <a href="mailto:${contactEmail}">${contactEmail}</a> &middot; WhatsApp: <a href="${contactWaUrl}" rel="noopener noreferrer">${contactWa}</a> (24-hour acknowledgment; 15-day IT Rules / 30-day consumer resolution).</p>
        </div>`,
  });
}

export function renderShopPrivacyPage(opts: {
  shop: PublicShop;
  lang: LangCode;
}): string {
  const m = getMessages(opts.lang);
  const spec = getBusinessType(opts.shop.business_type ?? opts.shop.category);
  const isTuition = spec.id === 'tuition';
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
        <p><strong>${escapeHtml(opts.shop.name)}</strong> is the Data Fiduciary / Controller for customer information collected through this storefront and uses <strong>Lustre</strong> (<code>connectlustre.pages.dev</code>) solely as its Data Processor / software provider to manage menus, orders, enquiries, reviews, and loyalty points.</p>
        <p>We save your name, mobile number${isTuition ? '' : ', and optional birthday day/month'} only to track points, orders, enquiries, and rewards. Promotional WhatsApp messages are sent only if you explicitly opt in.</p>${isTuition ? `\n        <p><strong>Minors&apos; privacy:</strong> Birthday collection is disabled for this Tuition profile. Parents or lawful guardians must approve any personal details submitted for a student under 18.</p>` : ''}
        <p>Your data is stored securely via Supabase (Tokyo, Japan, <code>ap-northeast-1</code>) and delivered via Cloudflare. Stored records are not end-to-end encrypted against platform administrators; authorised Lustre operator(s) may access records only for security, support, abuse prevention, maintenance, or legal compliance. Lustre does not sell your data or send you independent marketing.</p>
        <p>You can opt out of offers or request data deletion anytime from your digital loyalty card, by contacting <strong>${escapeHtml(opts.shop.phone || opts.shop.whatsapp_number || opts.shop.name)}</strong>, or by escalating unresolved platform privacy concerns to <a href="mailto:connectlustre@gmail.com">connectlustre@gmail.com</a>. Read the full <a href="/privacy">Lustre Privacy Policy</a> and <a href="/terms">Terms &amp; Conditions</a>.</p>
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
  reviews?: PublicReview[];
  ratingSummary?: RatingSummary;
  baseUrl: string;
  lang: LangCode;
  subPageFocus?: string;
}): Promise<string> {
  const m = getMessages(opts.lang);
  const base = opts.baseUrl.replace(/\/$/, '');
  const handle = getShopHandle(opts.shop);
  const joinUrl = `${base}/${encodeURIComponent(handle)}/join`;
  const qrSvg = await renderQrSvg(joinUrl);
  const openNow = isShopOpenNow(opts.shop.hours);

  const rendered = renderShopBodyV2({
    shop: opts.shop,
    website: opts.website,
    rewards: opts.rewards,
    groups: opts.groups ?? [],
    items: opts.items ?? [],
    media: opts.media ?? [],
    reviews: opts.reviews ?? [],
    ratingSummary: opts.ratingSummary ?? { average: null, count: 0 },
    baseUrl: opts.baseUrl,
    lang: opts.lang,
    qrSvg,
    openNow,
    subPageFocus: opts.subPageFocus,
  });

  return pageShell({
    title: rendered.seoTitle,
    description: rendered.seoDesc,
    lang: opts.lang,
    accentColor: rendered.accentColor,
    faviconUrl: rendered.faviconUrl,
    wrapClass: 'wrap wrap-wide',
    bodyClass: rendered.bodyClass,
    headExtra: rendered.headExtra,
    footerExtra: rendered.footerExtra,
    footerRefSlug: handle,
    madeWithText: m.madeWithLustre,
    body: rendered.html,
  });
}

export function renderPublicItemsPage(opts: {
  shop: PublicShop;
  groups: PublicItemGroup[];
  items: PublicItem[];
  baseUrl: string;
  lang: LangCode;
  tableNumber?: string | null;
  tableLabel?: string | null;
  tableToken?: string | null;
  tableNotice?: string | null;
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
  const activeTableLabel = opts.tableLabel || opts.tableNumber || null;
  const activeTableToken = opts.tableToken || null;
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
      const rawPointsCost = (item as { points_cost?: number | null }).points_cost ?? attrs.points_cost;
      const pointsCost = typeof rawPointsCost === 'number' && rawPointsCost > 0 ? Math.trunc(rawPointsCost) : 0;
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
          ? `<div class="stepper" data-item-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.name)}" data-price="${itemPrice}" data-points-cost="${pointsCost}" data-variant="${escapeHtml(variants[0]?.label ? String(variants[0].label) : '')}">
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
        ${img ? `<img class="item-img" src="${escapeHtml(img)}" alt="${escapeHtml(item.name)}" width="72" height="72" loading="lazy" decoding="async">` : ''}
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            ${veg ? `<span class="diet-dot ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : ''}"></span>` : ''}
            <strong>${escapeHtml(item.name)}</strong>
            ${tags.includes('bestseller') ? '<span class="pill" style="padding:3px 9px;font-size:11px">Bestseller</span>' : ''}
            ${pointsCost > 0 ? `<span class="pill" style="padding:3px 9px;font-size:11px;background:#fef3c7;color:#92400e">Free with ${pointsCost} pts</span>` : ''}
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

  const tableBannerHtml = activeTableLabel
    ? `<div class="card" style="margin:0 0 12px;padding:12px 14px;background:rgba(11,107,93,0.10);border:1px solid rgba(11,107,93,0.28)">
        <strong style="color:${escapeHtml(accent)}">You are ordering from ${escapeHtml(activeTableLabel)}</strong>
      </div>`
    : opts.tableNotice
      ? `<div class="card" style="margin:0 0 12px;padding:12px 14px;background:rgba(217,119,6,0.10);border:1px solid rgba(217,119,6,0.3)">
          <p style="margin:0;font-size:14px">${escapeHtml(opts.tableNotice)}</p>
        </div>`
      : '';

  const orderSheetHtml = isOrderMode
    ? `<div id="cart-bar" class="floating-cart" style="display:none">
        <button id="view-cart-btn" type="button" class="btn">View basket · <span id="cart-count">0</span> items · &#8377;<span id="cart-total">0</span></button>
      </div>
      <div id="sheet-bd" class="sheet-backdrop">
        <div class="sheet" style="max-height:92vh;overflow-y:auto">
          <div class="row">
            <h2 style="margin:0">Your order</h2>
            <button id="close-sheet" type="button" class="cat-pill">✕</button>
          </div>
          <div id="order-form-view">
            <div id="cart-lines" style="margin:12px 0"></div>
            ${activeTableLabel ? `<p class="pill pill-primary" style="margin-bottom:10px">You are ordering from ${escapeHtml(activeTableLabel)}</p>` : ''}
            <label for="c-name">Your name *</label>
            <input id="c-name" type="text" maxlength="60" placeholder="Enter your name" required autocomplete="name">
            <label for="c-phone" style="margin-top:10px;display:block">10-digit mobile number *</label>
            <input id="c-phone" type="tel" inputmode="numeric" maxlength="14" placeholder="9876543210" required autocomplete="tel">
            <p class="caption" style="margin:4px 0 0">Used only to send your order, track loyalty points, and contact you about this order. <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a></p>
            <label for="c-note" style="margin-top:10px;display:block">Note (optional)</label>
            <textarea id="c-note" rows="2" maxlength="200" placeholder="Less spicy, extra chutney..."></textarea>
            <div style="margin-top:10px;padding:10px 12px;border:1px solid rgba(0,0,0,0.08);border-radius:12px">
              <div style="display:flex;gap:8px;align-items:center">
                <span style="font-size:13px;font-weight:600">Birthday (optional)</span>
                <select id="c-bday-day" aria-label="Birthday day" style="padding:6px 8px;border-radius:8px;border:1px solid rgba(0,0,0,0.16);width:auto">
                  <option value="">Day</option>
                  ${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}
                </select>
                <select id="c-bday-month" aria-label="Birthday month" style="padding:6px 8px;border-radius:8px;border:1px solid rgba(0,0,0,0.16);width:auto">
                  <option value="">Month</option>
                  ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((mn, i) => `<option value="${i + 1}">${mn}</option>`).join('')}
                </select>
              </div>
              <label style="display:flex;gap:8px;align-items:flex-start;margin-top:6px;font-weight:400;font-size:12.5px">
                <input id="c-bday-consent" type="checkbox" style="width:auto;margin-top:2px">
                <span>We give a treat on birthdays. May we note your birthday?</span>
              </label>
            </div>
            <label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-weight:400;font-size:13.5px">
              <input id="c-optin" type="checkbox" style="width:auto;margin-top:2px">
              <span>Send me offers from ${escapeHtml(opts.shop.name)}</span>
            </label>
            <div style="position:absolute;left:-9999px;top:-9999px" aria-hidden="true">
              <input id="c-hp" type="text" tabindex="-1" autocomplete="off">
            </div>
            <p id="order-error" class="caption" style="color:#b91c1c;margin:8px 0 0;display:none"></p>
            <div style="margin-top:14px">
              <button id="place-order-btn" type="button" class="btn btn-wa" style="width:100%">Place order</button>
            </div>
          </div>
          <div id="order-success-view" style="display:none;padding:12px 0;text-align:center">
            <h3 style="margin:0 0 6px">Order sent to the shop</h3>
            <p id="order-success-meta" class="muted" style="margin:0 0 14px"></p>
            <a id="retry-wa-btn" class="btn btn-wa" href="#" rel="noopener noreferrer" style="display:inline-flex;justify-content:center;width:100%">Open WhatsApp</a>
            <button id="new-order-btn" type="button" class="cat-pill" style="margin-top:12px">Back to menu</button>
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
var wa="${escapeHtml(waNum)}",shop=${JSON.stringify(opts.shop.name).replace(/</g, '\\u003c')},shopId=${JSON.stringify(opts.shop.id).replace(/</g, '\\u003c')},tableToken=${JSON.stringify(activeTableToken ?? '').replace(/</g, '\\u003c')};
var vegOnly=false,grp="",q="",cart={},idemKey="",submitting=false;
try{
  var sn=localStorage.getItem("lustre_cust_name"),sp=localStorage.getItem("lustre_cust_phone");
  var nEl=document.getElementById("c-name"),pEl=document.getElementById("c-phone");
  if(nEl&&sn)nEl.value=sn;
  if(pEl&&sp)pEl.value=sp;
}catch(_){}
function newIdem(){return "ord-"+Date.now()+"-"+Math.random().toString(36).slice(2,10);}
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
  Object.keys(cart).forEach(function(k){var it=cart[k];if(it.qty>0){cnt+=it.qty;if(!it.usePoints)tot+=it.qty*it.price;}else{delete cart[k];}});
  var bar=document.getElementById("cart-bar");
  if(bar){bar.style.display=cnt>0?"block":"none";document.getElementById("cart-count").textContent=String(cnt);document.getElementById("cart-total").textContent=String(Math.round(tot));}
}
document.querySelectorAll(".stepper").forEach(function(st){
  var qEl=st.querySelector(".qty");
  function upd(d){
    var key=st.dataset.itemId+"|"+(st.dataset.variant||"");
    var cur=cart[key]||{itemId:st.dataset.itemId,name:st.dataset.name,variant:st.dataset.variant||"",price:Number(st.dataset.price||0),pointsCost:Number(st.dataset.pointsCost||0),usePoints:false,qty:0};
    cur.qty=Math.max(0,cur.qty+d);cart[key]=cur;idemKey=newIdem();qEl.textContent=String(cur.qty);syncCart();
  }
  st.querySelector(".inc").addEventListener("click",function(){upd(1);});
  st.querySelector(".dec").addEventListener("click",function(){upd(-1);});
});
function renderCartLines(){
  var box=document.getElementById("cart-lines");if(!box)return;box.textContent="";
  Object.keys(cart).forEach(function(k){
    var it=cart[k];if(!it||it.qty<=0)return;
    var wrap=document.createElement("div");wrap.style.cssText="padding:6px 0;border-bottom:1px solid rgba(0,0,0,0.06)";
    var r=document.createElement("div");r.className="row";
    var s1=document.createElement("span");s1.textContent=it.qty+" \\u00D7 "+it.name+(it.variant?" ("+it.variant+")":"");
    var s2=document.createElement("strong");s2.textContent=it.usePoints?(it.pointsCost*it.qty+" pts req"):"\\u20B9"+Math.round(it.qty*it.price);
    r.appendChild(s1);r.appendChild(s2);wrap.appendChild(r);
    if(it.pointsCost>0){
      var lb=document.createElement("label");lb.style.cssText="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:4px;font-weight:400;color:#92400e";
      var cb=document.createElement("input");cb.type="checkbox";cb.style.width="auto";cb.checked=Boolean(it.usePoints);
      cb.addEventListener("change",function(){it.usePoints=cb.checked;idemKey=newIdem();syncCart();renderCartLines();});
      var tx=document.createElement("span");tx.textContent="Use points ("+(it.pointsCost*it.qty)+" pts)";
      lb.appendChild(cb);lb.appendChild(tx);wrap.appendChild(lb);
    }
    box.appendChild(wrap);
  });
}
var vBtn=document.getElementById("view-cart-btn");
if(vBtn){
  vBtn.addEventListener("click",function(){
    var fv=document.getElementById("order-form-view"),sv=document.getElementById("order-success-view"),er=document.getElementById("order-error");
    if(fv)fv.style.display="block";if(sv)sv.style.display="none";if(er){er.style.display="none";er.textContent="";}
    if(!idemKey)idemKey=newIdem();
    renderCartLines();bd.classList.add("open");
  });
}
var poBtn=document.getElementById("place-order-btn");
if(poBtn){
  poBtn.addEventListener("click",function(){
    if(submitting)return;
    var errEl=document.getElementById("order-error");
    function showErr(m){if(errEl){errEl.textContent=m;errEl.style.display="block";}}
    var nm=((document.getElementById("c-name")||{}).value||"").trim();
    var ph=((document.getElementById("c-phone")||{}).value||"").replace(/\\D/g,"");
    if(ph.length===12&&ph.indexOf("91")===0)ph=ph.slice(2);
    if(ph.length===11&&ph.indexOf("0")===0)ph=ph.slice(1);
    var nt=((document.getElementById("c-note")||{}).value||"").trim();
    var optIn=Boolean((document.getElementById("c-optin")||{}).checked);
    var hp=((document.getElementById("c-hp")||{}).value||"").trim();
    var bDay=Number((document.getElementById("c-bday-day")||{}).value||0);
    var bMon=Number((document.getElementById("c-bday-month")||{}).value||0);
    var bConsent=Boolean((document.getElementById("c-bday-consent")||{}).checked);
    if(!nm){showErr("Please enter your name.");return;}
    if(!/^[6-9]\\d{9}$/.test(ph)){showErr("Please enter a valid 10-digit mobile number.");return;}
    var items=[];
    Object.keys(cart).forEach(function(k){var it=cart[k];if(it&&it.qty>0)items.push({menu_item_id:it.itemId,variant:it.variant||"",qty:it.qty,use_points:Boolean(it.usePoints)});});
    if(items.length===0){showErr("Your basket is empty.");return;}
    try{localStorage.setItem("lustre_cust_name",nm);localStorage.setItem("lustre_cust_phone",ph);}catch(_){}
    if(!idemKey)idemKey=newIdem();
    submitting=true;poBtn.disabled=true;poBtn.textContent="Saving order...";
    if(errEl)errEl.style.display="none";
    fetch("/api/order",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        shop_id:shopId,table_token:tableToken||null,
        customer_name:nm,phone:ph,note:nt,
        marketing_opt_in:optIn,company_hp:hp,
        birthday_day:bConsent&&bDay>0?bDay:null,
        birthday_month:bConsent&&bMon>0?bMon:null,
        birthday_consent:bConsent&&bDay>0&&bMon>0,
        idempotency_key:idemKey,items:items
      })
    }).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});})
    .then(function(res){
      if(!res.ok||!res.d||!res.d.ok){showErr((res.d&&res.d.error)||"Could not place order. Please try again.");return;}
      var d=res.d;
      var fv=document.getElementById("order-form-view"),sv=document.getElementById("order-success-view"),mt=document.getElementById("order-success-meta"),rw=document.getElementById("retry-wa-btn");
      if(fv)fv.style.display="none";if(sv)sv.style.display="block";
      if(mt)mt.textContent="Order "+d.order_number+(d.table_label?" \\u00B7 "+d.table_label:"")+" \\u00B7 \\u20B9"+d.total_inr+(d.estimated_points>0?" \\u00B7 "+d.estimated_points+" pts pending":"");
      if(rw&&d.whatsapp_url){rw.href=d.whatsapp_url;rw.style.display="inline-flex";}else if(rw){rw.style.display="none";}
      cart={};document.querySelectorAll(".stepper .qty").forEach(function(q){q.textContent="0";});syncCart();idemKey="";
      if(d.whatsapp_url){try{var w=window.open(d.whatsapp_url,"_blank","noopener");if(!w){/* blocked popup: user taps Retry WhatsApp button */}}catch(_){}}
    }).catch(function(){showErr("Network error. Please tap Place order again — duplicate orders are prevented.");})
    .finally(function(){submitting=false;poBtn.disabled=false;poBtn.textContent="Place order";});
  });
}
var noBtn=document.getElementById("new-order-btn");
if(noBtn)noBtn.addEventListener("click",function(){bd.classList.remove("open");});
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
        ${activeTableLabel ? `<span class="pill pill-primary">${escapeHtml(activeTableLabel)}</span>` : langLinks(`/${encodeURIComponent(handle)}/${encodeURIComponent(spec.itemsPage ?? 'catalog')}`, opts.lang, opts.tableNumber ? `t=${encodeURIComponent(opts.tableNumber)}` : '')}
      </div>
      ${tableBannerHtml}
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
