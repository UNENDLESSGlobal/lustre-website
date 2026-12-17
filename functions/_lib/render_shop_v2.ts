import { escapeHtml, safeExternalUrl } from './html.ts';
import { getMessages, type LangCode } from './i18n.ts';
import { buildWhatsAppLink } from './phone.ts';
import { getShopHandle } from './public_id.ts';
import { getBusinessType } from './business_registry.ts';
import {
  sanitizeWebsiteConfig,
  type WebsiteCustomSection,
} from './website_config.ts';
import type {
  PublicItem,
  PublicItemGroup,
  PublicMediaItem,
  PublicReward,
  PublicShop,
  PublicWebsite,
} from './render_public.ts';

const NEUTRAL_MEDIA_PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'400'%20height%3D'300'%3E%3Crect%20width%3D'400'%20height%3D'300'%20fill%3D'%23F2EFE8'%2F%3E%3C%2Fsvg%3E";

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

export function renderShopBodyV2(opts: {
  shop: PublicShop;
  website: PublicWebsite;
  rewards: PublicReward[];
  groups: PublicItemGroup[];
  items: PublicItem[];
  media: PublicMediaItem[];
  baseUrl: string;
  lang: LangCode;
  qrSvg: string;
  openNow: boolean | null;
}): {
  html: string;
  headExtra: string;
  footerExtra: string;
  seoTitle: string;
  seoDesc: string;
  accentColor: string;
  faviconUrl: string;
  bodyClass: string;
} {
  const m = getMessages(opts.lang);
  const spec = getBusinessType(opts.shop.business_type ?? opts.shop.category);
  const fallbackAccent = opts.shop.settings?.accent ?? opts.shop.theme?.primary ?? spec.websiteTheme.accent ?? '#0B6B5D';
  const rawCfg = opts.website.config ?? opts.website.published_config ?? opts.website.draft_config ?? {
    businessTemplate: opts.shop.business_type ?? spec.id,
    theme: { stylePreset: opts.website.template ?? 'warm', accentColor: fallbackAccent },
    branding: {
      logoUrl: opts.shop.logo_url ?? '',
      faviconUrl: opts.website.favicon_url ?? '',
      shareImageUrl: opts.website.share_image_url ?? '',
    },
    sections: opts.website.sections,
  };
  const cfg = sanitizeWebsiteConfig(rawCfg, opts.shop.business_type ?? spec.id, fallbackAccent);
  const tpl = cfg.businessTemplate;
  const base = opts.baseUrl.replace(/\/$/, '');
  const handle = getShopHandle(opts.shop);
  const siteUrl = `${base}/${encodeURIComponent(handle)}`;
  const joinUrl = `${base}/${encodeURIComponent(handle)}/join`;
  const tplSpec = getBusinessType(tpl);
  const itemsPageUrl = tplSpec.itemsPage
    ? `${base}/${encodeURIComponent(handle)}/${encodeURIComponent(tplSpec.itemsPage)}`
    : null;
  const hiddenSet = new Set(cfg.hiddenItemIds);
  const isTuition = tpl === 'tuition';
  const isPharmacy = tpl === 'pharmacy';
  const isFood = tpl === 'restaurant' || tpl === 'cafe';

  const visibleMedia = (opts.media ?? [])
    .filter((mf) => !hiddenSet.has(mf.id))
    .filter((mf) => !isTuition || mf.kind !== 'image' || mf.section === 'logo' || cfg.tuitionConsentConfirmed)
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const visibleItems = (opts.items ?? [])
    .filter((it) => it.is_available !== false && it.available !== false && !hiddenSet.has(it.id))
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));

  const sortedGroups = [...(opts.groups ?? [])]
    .filter((g) => g.active !== false)
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));

  const showPhone = cfg.contact.showPhone && opts.shop.settings?.showPhone !== false && Boolean(opts.shop.phone);
  const showAddress = cfg.contact.showAddress && Boolean([opts.shop.address, opts.shop.city, opts.shop.pincode].filter(Boolean).length);
  const showHours = cfg.contact.showHours && Boolean(opts.shop.hours && Object.keys(opts.shop.hours).length > 0);
  const waNum = cfg.contact.showWhatsApp ? (opts.shop.whatsapp_number || (showPhone ? opts.shop.phone : '')).replace(/[^\d]/g, '') : '';
  const defaultCta = cfg.branding.ctaLabel || (isPharmacy ? 'Contact on WhatsApp' : tpl === 'tuition' ? 'Book Free Demo Class' : tpl === 'gym' ? 'Claim Free Trial' : tplSpec.ctaLabel[opts.lang] || m.whatsappShop);
  const waLink = waNum ? buildWhatsAppLink(waNum, `Hi ${opts.shop.name}!`) : '';
  const mapsQuery = encodeURIComponent([opts.shop.name, opts.shop.address, opts.shop.city, opts.shop.pincode].filter(Boolean).join(' '));
  const mapsUrl = cfg.contact.mapUrl || `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const reviewUrl = safeExternalUrl(opts.website.google_review_url);
  const logoUrl = safeExternalUrl(cfg.branding.logoUrl || opts.shop.logo_url);
  const faviconUrl = safeExternalUrl(cfg.branding.faviconUrl || opts.website.favicon_url || logoUrl) ?? '';

  const heroImage = visibleMedia.find((mf) => mf.id === cfg.branding.heroCoverMediaId && mf.kind === 'image' && mf.source_type !== 'youtube')
    || visibleMedia.find((mf) => mf.section === 'hero' && mf.kind === 'image' && mf.source_type !== 'youtube');
  const heroCoverSrc = heroImage ? `/media/${encodeURIComponent(heroImage.id)}` : safeExternalUrl(cfg.branding.heroCoverUrl);
  const shareImage = safeExternalUrl(cfg.branding.shareImageUrl || opts.website.share_image_url)
    || (heroCoverSrc ? (heroCoverSrc.startsWith('/') ? `${base}${heroCoverSrc}` : heroCoverSrc) : '')
    || logoUrl
    || `${base}/og-default.png`;

  const seoTitle = opts.website.seo_title || `${opts.shop.name}${opts.shop.city ? ` — ${opts.shop.city}` : ''}`;
  const seoDesc = opts.website.seo_description || cfg.branding.heroTagline || opts.shop.description || `${opts.shop.name} — ${tplSpec.label[opts.lang]}`;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': isFood ? 'Restaurant' : tpl === 'salon' ? 'BeautySalon' : tpl === 'gym' ? 'HealthClub' : tpl === 'pharmacy' ? 'Pharmacy' : 'LocalBusiness',
    name: opts.shop.name,
    description: seoDesc,
    ...(showPhone ? { telephone: opts.shop.phone } : {}),
    ...(shareImage ? { image: shareImage } : {}),
    url: siteUrl,
    ...(showAddress ? {
      address: {
        '@type': 'PostalAddress',
        streetAddress: opts.shop.address,
        addressLocality: opts.shop.city,
        postalCode: opts.shop.pincode,
        addressCountry: 'IN',
      },
    } : {}),
  }).replace(/</g, '\\u003c');

  const headExtra = `
    <meta name="robots" content="${opts.website.published ? 'index,follow' : 'noindex,nofollow'}">
    <meta property="og:title" content="${escapeHtml(seoTitle)}">
    <meta property="og:description" content="${escapeHtml(seoDesc)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${escapeHtml(siteUrl)}">
    ${shareImage ? `<meta property="og:image" content="${escapeHtml(shareImage)}">` : ''}
    <meta name="twitter:card" content="${shareImage ? 'summary_large_image' : 'summary'}">
    <meta name="twitter:title" content="${escapeHtml(seoTitle)}">
    <meta name="twitter:description" content="${escapeHtml(seoDesc)}">
    ${shareImage ? `<meta name="twitter:image" content="${escapeHtml(shareImage)}">` : ''}
    <script type="application/ld+json">${jsonLd}</script>`;

  const langs: Array<[LangCode, string]> = [['en', 'EN'], ['hi', 'हिन्दी'], ['bn', 'বাংলা']];
  const langBar = `<div class="lang" aria-label="Language switcher">${langs.map(([code, label]) => `<a class="${code === opts.lang ? 'active' : ''}" href="${escapeHtml(`/${encodeURIComponent(handle)}?lang=${code}`)}">${label}</a>`).join('')}</div>`;

  const social = cfg.contact.socialLinks;
  const socialLinksHtml = [
    social.instagram ? `<a class="pill pill-neutral" href="${escapeHtml(social.instagram.startsWith('http') ? social.instagram : `https://instagram.com/${social.instagram.replace(/^@/, '')}`)}" target="_blank" rel="noopener noreferrer">Instagram</a>` : '',
    social.facebook ? `<a class="pill pill-neutral" href="${escapeHtml(social.facebook.startsWith('http') ? social.facebook : `https://facebook.com/${social.facebook}`)}" target="_blank" rel="noopener noreferrer">Facebook</a>` : '',
    social.youtube ? `<a class="pill pill-neutral" href="${escapeHtml(social.youtube)}" target="_blank" rel="noopener noreferrer">YouTube</a>` : '',
    social.website ? `<a class="pill pill-neutral" href="${escapeHtml(social.website)}" target="_blank" rel="noopener noreferrer">Website</a>` : '',
  ].filter(Boolean).join('');

  const customById = new Map<string, WebsiteCustomSection>(cfg.customSections.map((c) => [c.id, c]));

  const renderHero = () => {
    const pills: string[] = [];
    if (showAddress && opts.shop.city) pills.push(`<span class="badge">${escapeHtml(opts.shop.city)}</span>`);
    if (showHours && opts.openNow === true) pills.push('<span class="pill pill-success">Open now</span>');
    else if (showHours && opts.openNow === false) pills.push('<span class="pill pill-neutral">Closed now</span>');
    if (isPharmacy) {
      pills.push('<span class="pill pill-primary">OTC Products Only</span>');
      if (cfg.pharmacyLicence) pills.push(`<span class="pill pill-neutral">Lic. ${escapeHtml(cfg.pharmacyLicence)}</span>`);
    }

    const coverEl = heroCoverSrc
      ? `<img loading="eager" fetchpriority="high" class="hero-cover" src="${escapeHtml(heroCoverSrc)}" alt="${escapeHtml(heroImage?.alt_text || opts.shop.name)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">`
      : '';

    const actions = `<div class="hero-actions">
      ${waLink ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(defaultCta)}</a>` : ''}
      ${showPhone ? `<a class="btn btn-outline" href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(m.callShop)}</a>` : ''}
      ${itemsPageUrl ? `<a class="btn btn-secondary" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">${escapeHtml(tplSpec.itemsLabel[opts.lang])}</a>` : ''}
      ${isFood ? `<a class="btn btn-outline" href="${escapeHtml(`/${encodeURIComponent(handle)}/menu?t=1&lang=${encodeURIComponent(opts.lang)}`)}">Table QR Order</a>` : ''}
    </div>`;

    const statsStrip = tpl === 'gym'
      ? `<div class="gym-stats-strip">
          <div class="gym-stat"><strong>${visibleItems.length || 'Flexible'}</strong><div class="caption">${visibleItems.length ? 'Membership Plans' : 'Custom Coaching'}</div></div>
          <div class="gym-stat"><strong>${cfg.team.length || 'Certified'}</strong><div class="caption">Trainers &amp; Coaches</div></div>
          <div class="gym-stat"><strong>${cfg.timetable.length || 'Daily'}</strong><div class="caption">Scheduled Sessions</div></div>
        </div>`
      : '';

    return `<header class="shop-hero${heroCoverSrc ? ' has-cover' : ''}">
      ${tpl === 'restaurant' && heroCoverSrc ? coverEl : ''}
      <div>
        <div class="hero-top-meta">
          <div style="display:flex;gap:6px;flex-wrap:wrap">${pills.join('')}</div>
          ${langBar}
        </div>
        ${tpl === 'boutique' ? `<div class="eyebrow">${escapeHtml(opts.shop.category || 'Boutique Lookbook')}</div>` : ''}
        ${logoUrl ? `<img class="shop-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(opts.shop.name)} logo" loading="lazy">` : ''}
        <h1>${escapeHtml(opts.shop.name)}</h1>
        ${cfg.branding.heroTagline || opts.shop.description ? `<p class="muted" style="margin:6px 0 0">${escapeHtml(cfg.branding.heroTagline || opts.shop.description)}</p>` : ''}
        ${statsStrip}
        ${actions}
      </div>
      ${tpl !== 'restaurant' && heroCoverSrc ? `<div style="margin-top:14px">${coverEl}</div>` : ''}
    </header>`;
  };

  const renderSection = (secId: string, secTitle: string, secType: string): string => {
    if (secType === 'custom') {
      const cs = customById.get(secId);
      if (!cs) return '';
      if (cs.kind === 'text') {
        if (!cs.body) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(cs.title)}</h2><p style="margin:0;white-space:pre-line">${escapeHtml(cs.body)}</p></section>`;
      }
      if (cs.kind === 'gallery') {
        const imgs = visibleMedia.filter((mf) => mf.kind === 'image' && (cs.mediaIds.length === 0 || cs.mediaIds.includes(mf.id)));
        if (imgs.length === 0) return '';
        return `<section class="card sec-full"><h2>${escapeHtml(cs.title)}</h2><div class="media-grid">${imgs.map((mf) => `<img loading="lazy" class="media-tile" src="/media/${escapeHtml(mf.id)}" alt="${escapeHtml(mf.alt_text || mf.name)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">`).join('')}</div></section>`;
      }
      if (cs.kind === 'video') {
        const vids = visibleMedia.filter((mf) => mf.kind === 'video' && (cs.mediaIds.length === 0 || cs.mediaIds.includes(mf.id)));
        if (vids.length === 0) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(cs.title)}</h2>${vids.map((vf) => {
          const embed = vf.source_type === 'youtube' ? parseYoutubeEmbedUrl(vf.external_url) : vf.drive_file_id ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview` : null;
          if (!embed) return '';
          return `<div style="margin-bottom:12px"><div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:14px;background:#111"><iframe loading="lazy" src="${escapeHtml(embed)}" title="${escapeHtml(vf.alt_text || vf.name)}" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen></iframe></div><p class="caption">${escapeHtml(vf.name)}</p></div>`;
        }).join('')}</section>`;
      }
      if (cs.kind === 'downloads') {
        const docs = visibleMedia.filter((mf) => mf.kind === 'document' && (cs.mediaIds.length === 0 || cs.mediaIds.includes(mf.id)));
        if (docs.length === 0) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(cs.title)}</h2>${docs.map((df) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(df.name)}</strong><a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a></div>`).join('')}</section>`;
      }
      if (cs.kind === 'links') {
        if (cs.links.length === 0) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(cs.title)}</h2><div style="display:grid;gap:8px">${cs.links.map((lk) => `<a class="btn btn-outline" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)}</a>`).join('')}</div></section>`;
      }
      if (cs.kind === 'faq') {
        if (cs.faqItems.length === 0) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(cs.title)}</h2>${cs.faqItems.map((f) => `<details class="faq-item"><summary>${escapeHtml(f.question)}</summary><p>${escapeHtml(f.answer)}</p></details>`).join('')}</section>`;
      }
      return '';
    }

    switch (secId) {
      case 'hero':
        return '';
      case 'disclaimer':
        if (!isPharmacy) return '';
        return `<section class="disclaimer-banner sec-full" role="note"><strong>Medical &amp; Privacy Notice:</strong> ${escapeHtml(opts.shop.name)} showcases Over-the-Counter (OTC) wellness products and store offers only. This website does not provide medical advice, diagnosis, or collect prescriptions or personal health data.</section>`;
      case 'warranty':
        if (!cfg.warrantyText && cfg.brandsSupported.length === 0) return '';
        return `<section class="card sec-full">
          <h2>${escapeHtml(secTitle || 'Brands & Warranty')}</h2>
          ${cfg.warrantyText ? `<div class="warranty-strip">✓ ${escapeHtml(cfg.warrantyText)}</div>` : ''}
          ${cfg.brandsSupported.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:8px">${cfg.brandsSupported.map((b) => `<span class="pill pill-neutral">${escapeHtml(b)}</span>`).join('')}</div>` : ''}
        </section>`;
      case 'specials':
        if (cfg.specials.length === 0) return '';
        return `<section class="card sec-full">
          <h2>${escapeHtml(secTitle)}</h2>
          <div class="cards-2up">${cfg.specials.map((sp) => `<div class="subcard">
            <div class="row"><strong>${escapeHtml(sp.title)}</strong>${sp.price ? `<span class="pill pill-primary">&#8377;${escapeHtml(sp.price)}</span>` : ''}</div>
            ${sp.tag ? `<span class="caption">${escapeHtml(sp.tag)}</span>` : ''}
            ${sp.description ? `<p class="muted" style="margin:6px 0 0">${escapeHtml(sp.description)}</p>` : ''}
          </div>`).join('')}</div>
        </section>`;
      case 'packages':
        if (cfg.packages.length === 0) return '';
        return `<section class="card sec-full">
          <h2>${escapeHtml(secTitle)}</h2>
          <div class="cards-3up">${cfg.packages.map((pk) => `<div class="subcard">
            <h3>${escapeHtml(pk.title)}</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">
              ${pk.price ? `<span class="pill pill-primary">&#8377;${escapeHtml(pk.price)}</span>` : ''}
              ${pk.duration ? `<span class="pill pill-neutral">${escapeHtml(pk.duration)}</span>` : ''}
            </div>
            ${pk.description ? `<p class="muted" style="margin:4px 0 0">${escapeHtml(pk.description)}</p>` : ''}
          </div>`).join('')}</div>
        </section>`;
      case 'services':
      case 'items': {
        if (visibleItems.length === 0 && opts.website.services.length === 0) return '';
        if (visibleItems.length > 0) {
          const itemGroupId = (it: PublicItem) => it.category_id ?? it.group_id ?? '';
          const groupedBlocks = sortedGroups
            .map((g) => ({ name: g.name, rows: visibleItems.filter((it) => itemGroupId(it) === g.id) }))
            .filter((g) => g.rows.length > 0);
          const ungrouped = visibleItems.filter((it) => !sortedGroups.some((g) => g.id === itemGroupId(it)));
          if (ungrouped.length > 0) groupedBlocks.push({ name: secTitle || tplSpec.itemsLabel[opts.lang], rows: ungrouped });

          const resolvedTitle = (secTitle.toLowerCase() === 'items' || secTitle.toLowerCase() === 'services')
            ? tplSpec.itemsLabel[opts.lang]
            : (secTitle || tplSpec.itemsLabel[opts.lang]);
          return `<section class="card sec-main" id="catalog">
            <div class="row" style="margin-bottom:10px">
              <h2 style="margin:0">${escapeHtml(resolvedTitle)}</h2>
              ${itemsPageUrl ? `<a class="pill pill-primary" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">View all</a>` : ''}
            </div>
            ${groupedBlocks.map((gb) => `<div style="margin-top:14px">
              <h3 style="text-transform:uppercase;font-size:12px;letter-spacing:0.06em;color:var(--muted);margin-bottom:8px">${escapeHtml(gb.name)}</h3>
              <div class="catalog-grid">${gb.rows.map((it) => {
                const img = safeExternalUrl(it.photo_url);
                const veg = (it.attrs?.veg as string | undefined) ?? '';
                const dur = typeof it.attrs?.duration_min === 'number' ? `${it.attrs.duration_min} min` : '';
                return `<article class="subcard" style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between">
                  <div style="display:flex;gap:10px;min-width:0;flex:1">
                    ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(it.name)}" loading="lazy" style="width:56px;height:56px;border-radius:12px;object-fit:cover;flex:0 0 auto">` : ''}
                    <div style="min-width:0">
                      <div style="font-weight:700">${veg ? `<span class="diet-dot ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : ''}"></span>` : ''}${escapeHtml(it.name)}</div>
                      ${it.description ? `<p class="caption" style="margin:3px 0">${escapeHtml(it.description)}</p>` : ''}
                      ${dur ? `<span class="caption">${escapeHtml(dur)}</span>` : ''}
                      ${tpl === 'grocery' ? '<span class="pill pill-success" style="font-size:11px;padding:2px 8px;margin-top:4px">In Stock</span>' : ''}
                    </div>
                  </div>
                  <span class="pill pill-primary" style="flex:0 0 auto">${it.attrs?.from === true ? 'From ' : ''}&#8377;${Math.round(it.price)}</span>
                </article>`;
              }).join('')}</div>
            </div>`).join('')}
            ${itemsPageUrl ? `<div style="margin-top:14px"><a class="btn btn-outline" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">Browse full ${escapeHtml(tplSpec.itemsLabel[opts.lang].toLowerCase())}</a></div>` : ''}
          </section>`;
        }
        return `<section class="card sec-main"><h2>${escapeHtml(secTitle)}</h2>${opts.website.services.slice(0, 8).map((sv) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(sv.name)}</strong>${sv.price_inr ? `<span class="pill">&#8377;${sv.price_inr}</span>` : ''}</div>`).join('')}</section>`;
      }
      case 'timetable': {
        const legacyTt = opts.shop.settings?.timetable;
        if (cfg.timetable.length === 0 && !legacyTt) return '';
        return `<section class="card sec-main">
          <h2>${escapeHtml(secTitle)}</h2>
          ${cfg.timetable.length > 0
            ? `<div style="overflow-x:auto"><table class="timetable-table"><thead><tr><th>Day</th><th>Time</th><th>Session</th><th>Notes</th></tr></thead><tbody>${cfg.timetable.map((slot) => `<tr><td>${escapeHtml(slot.day)}</td><td><strong>${escapeHtml(slot.time)}</strong></td><td>${escapeHtml(slot.title)}</td><td>${escapeHtml(slot.note)}</td></tr>`).join('')}</tbody></table></div>`
            : `<p style="margin:0;white-space:pre-line">${escapeHtml(legacyTt)}</p>`}
        </section>`;
      }
      case 'team':
        if (cfg.team.length === 0) return '';
        return `<section class="card sec-full">
          <h2>${escapeHtml(secTitle)}</h2>
          <div class="team-grid">${cfg.team.map((tm) => {
            const mf = tm.mediaId ? visibleMedia.find((mItem) => mItem.id === tm.mediaId && mItem.kind === 'image') : null;
            return `<div class="subcard">
              ${mf ? `<img loading="lazy" src="/media/${escapeHtml(mf.id)}" alt="${escapeHtml(tm.name)}" style="width:64px;height:64px;border-radius:9999px;object-fit:cover;margin-bottom:8px" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">` : ''}
              <h3 style="margin-bottom:2px">${escapeHtml(tm.name)}</h3>
              ${tm.role ? `<div class="caption" style="color:var(--primary);font-weight:600">${escapeHtml(tm.role)}</div>` : ''}
              ${tm.bio ? `<p class="muted" style="margin:6px 0 0;font-size:14px">${escapeHtml(tm.bio)}</p>` : ''}
            </div>`;
          }).join('')}</div>
        </section>`;
      case 'delivery': {
        const docs = visibleMedia.filter((mf) => mf.kind === 'document' || mf.is_downloadable);
        if (!cfg.deliveryArea && !cfg.deliveryMinOrder && !cfg.pharmacyLicence && docs.length === 0) return '';
        return `<section class="card sec-side">
          <h2>${escapeHtml(secTitle)}</h2>
          ${cfg.deliveryArea ? `<p style="margin:0 0 8px"><strong>Delivery area:</strong> ${escapeHtml(cfg.deliveryArea)}</p>` : ''}
          ${cfg.deliveryMinOrder ? `<p class="caption" style="margin:0 0 8px">Min order: ${escapeHtml(cfg.deliveryMinOrder)}</p>` : ''}
          ${isPharmacy && cfg.pharmacyLicence ? `<p class="caption" style="margin:0 0 8px"><strong>Drug Licence:</strong> ${escapeHtml(cfg.pharmacyLicence)}</p>` : ''}
          ${docs.slice(0, 3).map((df) => `<div class="row" style="margin-top:8px"><span class="caption">${escapeHtml(df.name)}</span><a class="btn btn-sm btn-secondary" href="/media/${escapeHtml(df.id)}?download=1">Download Flyer</a></div>`).join('')}
        </section>`;
      }
      case 'size_guide':
        if (!cfg.sizeGuideNote) return '';
        return `<section class="card sec-side"><h2>${escapeHtml(secTitle)}</h2><p style="margin:0;white-space:pre-line">${escapeHtml(cfg.sizeGuideNote)}</p></section>`;
      case 'quote':
        if (tpl !== 'repair' || !waNum) return '';
        return `<section class="card sec-side" id="quote">
          <h2>${escapeHtml(secTitle)}</h2>
          <p class="caption" style="margin:0 0 8px">Describe your device and issue for a quick WhatsApp estimate.</p>
          <form onsubmit="var d=this.device.value.trim(),i=this.issue.value.trim();window.open('https://wa.me/${escapeHtml(waNum)}?text='+encodeURIComponent('Hi ${escapeHtml(opts.shop.name)}, Quote Request:\\nDevice: '+d+'\\nIssue: '+i),'_blank','noopener');return false;">
            <label for="rq-device">Device / Model</label>
            <input id="rq-device" name="device" type="text" required placeholder="e.g. iPhone 13 screen">
            <label for="rq-issue">Issue</label>
            <textarea id="rq-issue" name="issue" rows="2" required placeholder="Cracked glass, battery drains fast..."></textarea>
            <div style="margin-top:12px"><button type="submit" class="btn btn-wa">Send Quote on WhatsApp</button></div>
          </form>
        </section>`;
      case 'downloads': {
        const docs = visibleMedia.filter((mf) => mf.source_type !== 'youtube' && (mf.kind === 'document' || mf.is_downloadable || mf.section === 'downloads'));
        if (docs.length === 0) return '';
        return `<section class="card sec-side"><h2>${escapeHtml(secTitle)}</h2>${docs.map((df) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(df.name)}</strong><a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a></div>`).join('')}</section>`;
      }
      case 'testimonials':
      case 'reviews': {
        const list = isTuition ? cfg.testimonials.filter((t) => t.consentConfirmed) : cfg.testimonials;
        if (!reviewUrl && list.length === 0) return '';
        return `<section class="card sec-full">
          <h2>${escapeHtml(secTitle)}</h2>
          ${list.length > 0 ? `<div class="cards-2up" style="margin-bottom:12px">${list.map((tm) => `<blockquote class="subcard" style="margin:0"><div class="caption">${'★'.repeat(tm.rating)}</div><p style="margin:6px 0">"${escapeHtml(tm.quote)}"</p><footer style="text-align:left;margin-top:6px">— <strong>${escapeHtml(tm.author)}</strong></footer></blockquote>`).join('')}</div>` : ''}
          ${reviewUrl ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(reviewUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.reviewsTitle)}</a>` : ''}
        </section>`;
      }
      case 'gallery': {
        const imgs = opts.website.gallery.map(safeExternalUrl).filter(Boolean).slice(0, 8) as string[];
        const driveImgs = visibleMedia.filter((mf) => mf.kind === 'image' && mf.section !== 'hero' && mf.section !== 'logo' && mf.source_type !== 'youtube');
        const tiles = [
          ...driveImgs.map((mf) => ({ src: `/media/${encodeURIComponent(mf.id)}`, alt: mf.alt_text || mf.name || opts.shop.name })),
          ...(!isTuition || cfg.tuitionConsentConfirmed ? imgs.map((u) => ({ src: u, alt: opts.shop.name })) : []),
        ].slice(0, 12);
        if (tiles.length === 0) return '';
        return `<section class="card sec-full"><h2>${escapeHtml(secTitle)}</h2><div class="media-grid">${tiles.map((t) => `<img loading="lazy" class="media-tile" src="${escapeHtml(t.src)}" alt="${escapeHtml(t.alt)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">`).join('')}</div></section>`;
      }
      case 'about':
        if (!opts.shop.description) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(secTitle.toLowerCase() === 'about' ? 'About Us' : secTitle)}</h2><p style="margin:0">${escapeHtml(opts.shop.description)}</p></section>`;
      case 'hours':
        if (!showAddress && !showHours) return '';
        return `<section class="card sec-side">
          <h2>${escapeHtml(secTitle.toLowerCase() === 'hours' ? m.hoursLocationTitle : (secTitle || m.hoursLocationTitle))}</h2>
          ${showAddress ? `<p style="margin-top:0">${escapeHtml([opts.shop.address, opts.shop.city, opts.shop.pincode].filter(Boolean).join(', '))}</p>` : ''}
          ${showHours ? Object.entries(opts.shop.hours).map(([d, h]) => `<div class="row" style="font-size:14px;padding:3px 0"><span style="text-transform:uppercase">${escapeHtml(d)}</span><span>${escapeHtml(h)}</span></div>`).join('') : ''}
          ${showAddress ? `<div style="margin-top:12px"><a class="btn btn-outline btn-sm" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.openMaps)}</a></div>` : ''}
        </section>`;
      case 'rewards':
        return `<section class="card sec-side" style="text-align:center">
          <h2>${escapeHtml(secTitle.toLowerCase() === 'rewards' ? m.joinRewardsTitle : (secTitle || m.joinRewardsTitle))}</h2>
          <div class="qr-box">${opts.qrSvg}</div>
          <div style="margin-top:12px"><a class="btn" href="${escapeHtml(joinUrl)}">${escapeHtml(m.joinRewardsCta)}</a></div>
        </section>`;
      case 'faq':
        if (cfg.faq.length === 0) return '';
        return `<section class="card sec-half"><h2>${escapeHtml(secTitle || 'FAQ')}</h2>${cfg.faq.map((f) => `<details class="faq-item"><summary>${escapeHtml(f.question)}</summary><p>${escapeHtml(f.answer)}</p></details>`).join('')}</section>`;
      case 'contact':
        if (!showPhone && !waLink && !socialLinksHtml) return '';
        return `<section class="card sec-half">
          <h2>${escapeHtml(secTitle.toLowerCase() === 'contact' ? 'Contact & Social' : secTitle)}</h2>
          ${showPhone ? `<p style="margin:0 0 10px">Phone: <a href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(opts.shop.phone)}</a></p>` : ''}
          ${waLink ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(m.sayHiWhatsapp)}</a>` : ''}
          ${socialLinksHtml ? `<div class="social-row">${socialLinksHtml}</div>` : ''}
        </section>`;
      default:
        return '';
    }
  };

  const renderedSections = cfg.sections
    .filter((s) => s.enabled && s.id !== 'hero')
    .map((s) => renderSection(s.id, s.title, s.type))
    .filter(Boolean);

  // Also include public videos and downloadable PDFs automatically if no explicit section covered them.
  const hasCustomVideo = cfg.sections.some((s) => s.enabled && s.type === 'custom' && customById.get(s.id)?.kind === 'video');
  const videoMedia = !hasCustomVideo ? visibleMedia.filter((mf) => mf.kind === 'video') : [];
  const videoHtml = videoMedia.length > 0
    ? `<section class="card sec-half"><h2>Videos</h2>${videoMedia.map((vf) => {
        const embed = vf.source_type === 'youtube' ? parseYoutubeEmbedUrl(vf.external_url) : vf.drive_file_id ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview` : null;
        if (!embed) return '';
        return `<div style="margin-bottom:12px"><div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:14px;background:#111"><iframe loading="lazy" src="${escapeHtml(embed)}" title="${escapeHtml(vf.alt_text || vf.name)}" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen></iframe></div><p class="caption">${escapeHtml(vf.name)}</p></div>`;
      }).join('')}</section>`
    : '';

  const hasDownloadsSec = cfg.sections.some((s) => s.enabled && (s.id === 'downloads' || s.id === 'delivery' || (s.type === 'custom' && customById.get(s.id)?.kind === 'downloads')));
  const extraDownloads = !hasDownloadsSec
    ? visibleMedia.filter((mf) => mf.source_type !== 'youtube' && (mf.is_downloadable || mf.section === 'downloads' || (mf.kind === 'document' && mf.section === 'menu')))
    : [];
  const downloadsHtml = extraDownloads.length > 0
    ? `<section class="card sec-half"><h2>Menus &amp; Downloads</h2>${extraDownloads.map((df) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(df.name)}</strong><a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a></div>`).join('')}</section>`
    : '';

  const floatingWa = cfg.contact.showWhatsAppButton && waLink
    ? `<a class="fab-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer" aria-label="Chat on WhatsApp">${escapeHtml(isPharmacy ? 'Chat on WhatsApp' : 'WhatsApp')}</a>`
    : '';

  const fssaiNote = isFood && opts.shop.settings?.fssai ? `<p class="caption">FSSAI Lic. No. ${escapeHtml(opts.shop.settings.fssai)}</p>` : '';
  const pharmacyFooter = isPharmacy ? `<p class="caption">Over-the-Counter Info Only · Does not provide medical advice${cfg.pharmacyLicence ? ` · Lic. ${escapeHtml(cfg.pharmacyLicence)}` : ''}</p>` : '';

  const shellClasses = [
    'shop-shell',
    `tpl-${tpl}`,
    `style-${cfg.theme.stylePreset}`,
    `font-${cfg.theme.fontPairing}`,
    cfg.theme.darkMode ? 'theme-dark' : 'theme-light',
  ].join(' ');

  const bodyClass = cfg.theme.darkMode
    ? 'shop-page-dark'
    : cfg.theme.stylePreset === 'bold'
      ? 'shop-page-bold'
      : cfg.theme.stylePreset === 'clean'
        ? 'shop-page-clean'
        : '';

  return {
    seoTitle,
    seoDesc,
    accentColor: cfg.theme.accentColor,
    faviconUrl,
    headExtra,
    bodyClass,
    footerExtra: [fssaiNote, pharmacyFooter].filter(Boolean).join(''),
    html: `<div class="${escapeHtml(shellClasses)}">
      ${renderHero()}
      <div class="shop-sections-grid">
        ${renderedSections.join('\n')}
        ${videoHtml}
        ${downloadsHtml}
      </div>
      ${floatingWa}
    </div>`,
  };
}
