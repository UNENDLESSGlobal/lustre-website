import { getBusinessType } from './business_registry.ts';
import { escapeHtml, safeExternalUrl } from './html.ts';
import { getMessages, type LangCode } from './i18n.ts';
import { buildWhatsAppLink } from './phone.ts';
import { getShopHandle } from './public_id.ts';
import { getContrastInk, getHeroIllustrationSvg, svgIcon } from './svg_art.ts';
import {
  sanitizeWebsiteConfig,
  type WebsiteConfigV2,
  type WebsiteCustomSection,
} from './website_config.ts';
import type {
  PublicItem,
  PublicItemGroup,
  PublicMediaItem,
  PublicReview,
  PublicReward,
  PublicShop,
  PublicWebsite,
  RatingSummary,
} from './render_public.ts';

const NEUTRAL_MEDIA_PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'400'%20height%3D'300'%3E%3Crect%20width%3D'400'%20height%3D'300'%20fill%3D'%23F2EFE8'%2F%3E%3C%2Fsvg%3E";

function safeAssetUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/media/')) return trimmed;
  return safeExternalUrl(trimmed);
}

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

function getClosingTimeLabel(hours: Record<string, string> | undefined): string | null {
  if (!hours || Object.keys(hours).length === 0) return null;
  const nowIst = new Date(Date.now() + 330 * 60 * 1000);
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const key = days[nowIst.getUTCDay()] ?? 'mon';
  const raw = hours[key] ?? hours[key.toUpperCase()] ?? hours.daily;
  if (!raw) return null;
  const match = raw.match(/[-–]\s*([0-2]?\d:\d{2}(?:\s*[ap]m)?)/i);
  return match ? match[1].trim() : null;
}

function schemaTypeFor(tpl: string): string {
  switch (tpl) {
    case 'restaurant':
      return 'Restaurant';
    case 'cafe':
      return 'CafeOrCoffeeShop';
    case 'salon':
      return 'BeautySalon';
    case 'gym':
      return 'ExerciseGym';
    case 'grocery':
      return 'GroceryStore';
    case 'boutique':
      return 'ClothingStore';
    case 'tuition':
      return 'EducationalOrganization';
    case 'pharmacy':
      return 'Pharmacy';
    default:
      return 'LocalBusiness';
  }
}

function formatItemPrice(price: number, isFrom: boolean): string {
  return `${isFrom ? 'From ' : ''}&#8377;${Math.round(price)}`;
}

export function renderShopBodyV2(opts: {
  shop: PublicShop;
  website: PublicWebsite;
  rewards: PublicReward[];
  groups: PublicItemGroup[];
  items: PublicItem[];
  media: PublicMediaItem[];
  reviews?: PublicReview[];
  ratingSummary?: RatingSummary;
  baseUrl: string;
  lang: LangCode;
  qrSvg: string;
  openNow: boolean | null;
  subPageFocus?: string;
}): {
  html: string;
  headExtra: string;
  footerExtra: string;
  seoTitle: string;
  seoDesc: string;
  accentColor: string;
  faviconUrl: string;
  bodyClass: string;
  wrapClass: string;
} {
  const m = getMessages(opts.lang);
  const spec = getBusinessType(opts.shop.business_type ?? opts.shop.category);
  const fallbackAccent =
    opts.shop.settings?.accent ??
    opts.shop.theme?.primary ??
    spec.websiteTheme.accent ??
    '#0B6B5D';
  const rawCfg =
    opts.website.config ??
    opts.website.published_config ??
    opts.website.draft_config ?? {
      businessTemplate: opts.shop.business_type ?? spec.id,
      theme: {
        stylePreset: opts.website.template ?? 'warm',
        accentColor: fallbackAccent,
      },
      branding: {
        logoUrl: opts.shop.logo_url ?? '',
        faviconUrl: opts.website.favicon_url ?? '',
        shareImageUrl: opts.website.share_image_url ?? '',
      },
      sections: opts.website.sections,
    };

  const cfg: WebsiteConfigV2 = sanitizeWebsiteConfig(
    rawCfg,
    opts.shop.business_type ?? spec.id,
    fallbackAccent,
  );
  const tpl = cfg.businessTemplate;
  const tplSpec = getBusinessType(tpl);
  const base = opts.baseUrl.replace(/\/$/, '');
  const handle = getShopHandle(opts.shop);
  const siteUrl = `${base}/${encodeURIComponent(handle)}`;
  const joinUrl = `${base}/${encodeURIComponent(handle)}/join`;
  const rewardsUrl = `${base}/${encodeURIComponent(handle)}/rewards`;
  const rateUrl = `${base}/${encodeURIComponent(handle)}/rate`;
  const sizeGuideUrl = `${base}/${encodeURIComponent(handle)}/size-guide`;
  const itemsPageUrl = tplSpec.itemsPage
    ? `${base}/${encodeURIComponent(handle)}/${encodeURIComponent(tplSpec.itemsPage)}`
    : null;

  const hiddenSet = new Set(cfg.hiddenItemIds);
  const isTuition = tpl === 'tuition';
  const isPharmacy = tpl === 'pharmacy';
  const isFood = tpl === 'restaurant' || tpl === 'cafe';
  const isRepair = tpl === 'repair';
  const focus = (opts.subPageFocus ?? '').toLowerCase();

  const visibleMedia = (opts.media ?? [])
    .filter((mf) => !hiddenSet.has(mf.id))
    .filter(
      (mf) =>
        !isTuition ||
        mf.kind !== 'image' ||
        mf.section === 'logo' ||
        cfg.tuitionConsentConfirmed,
    )
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const visibleItems = (opts.items ?? [])
    .filter(
      (it) =>
        it.is_available !== false &&
        it.available !== false &&
        !hiddenSet.has(it.id),
    )
    .sort(
      (a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0),
    );

  const sortedGroups = [...(opts.groups ?? [])]
    .filter((g) => g.active !== false)
    .sort(
      (a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0),
    );

  const showPhone =
    cfg.contact.showPhone &&
    opts.shop.settings?.showPhone !== false &&
    Boolean(opts.shop.phone);
  const addressString = [
    opts.shop.address,
    opts.shop.city,
    opts.shop.pincode,
  ]
    .filter(Boolean)
    .join(', ');
  const showAddress = cfg.contact.showAddress && Boolean(addressString);
  const showHours =
    cfg.contact.showHours &&
    Boolean(opts.shop.hours && Object.keys(opts.shop.hours).length > 0);
  const rawWa =
    opts.shop.whatsapp_number || (showPhone ? opts.shop.phone : '');
  const waNum = cfg.contact.showWhatsApp ? rawWa.replace(/[^\d]/g, '') : '';
  const defaultCta =
    cfg.branding.ctaLabel ||
    (isPharmacy
      ? 'Order OTC on WhatsApp'
      : tpl === 'tuition'
        ? 'Book Free Demo'
        : tpl === 'gym'
          ? 'Start Free Trial'
          : tpl === 'repair'
            ? 'Get Repair Quote'
            : tplSpec.ctaLabel[opts.lang] || m.whatsappShop);
  const waLink = waNum ? buildWhatsAppLink(waNum, `Hi ${opts.shop.name}!`) : '';
  const mapsQuery = encodeURIComponent(
    [opts.shop.name, opts.shop.address, opts.shop.city, opts.shop.pincode]
      .filter(Boolean)
      .join(' '),
  );
  const mapsUrl =
    cfg.contact.mapUrl ||
    `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const googleReviewUrl = safeExternalUrl(opts.website.google_review_url);
  const logoUrl = safeAssetUrl(cfg.branding.logoUrl || opts.shop.logo_url);
  const faviconUrl =
    safeExternalUrl(cfg.branding.faviconUrl || opts.website.favicon_url) ||
    safeExternalUrl(opts.shop.logo_url) ||
    '';

  const heroImage =
    visibleMedia.find(
      (mf) =>
        mf.id === cfg.branding.heroCoverMediaId &&
        mf.kind === 'image' &&
        mf.source_type !== 'youtube',
    ) ||
    visibleMedia.find(
      (mf) =>
        mf.section === 'hero' &&
        mf.kind === 'image' &&
        mf.source_type !== 'youtube',
    );
  const heroVideo = visibleMedia.find(
    (mf) => mf.kind === 'video' && mf.section === 'hero',
  );
  const heroCoverSrc = heroImage
    ? `/media/${encodeURIComponent(heroImage.id)}`
    : safeAssetUrl(cfg.branding.heroCoverUrl);

  const shareImage =
    safeExternalUrl(
      cfg.branding.shareImageUrl || opts.website.share_image_url,
    ) ||
    (heroCoverSrc
      ? heroCoverSrc.startsWith('/')
        ? `${base}${heroCoverSrc}`
        : heroCoverSrc
      : '') ||
    (logoUrl
      ? logoUrl.startsWith('/')
        ? `${base}${logoUrl}`
        : logoUrl
      : '') ||
    `${base}/og-default.png`;

  const subTitleSuffix = focus
    ? ` — ${focus.charAt(0).toUpperCase() + focus.slice(1).replace('-', ' ')}`
    : '';
  const seoTitle =
    (opts.website.seo_title ||
      `${opts.shop.name}${opts.shop.city ? ` — ${opts.shop.city}` : ''}`) +
    subTitleSuffix;
  const seoDesc =
    opts.website.seo_description ||
    cfg.branding.heroTagline ||
    opts.shop.description ||
    `${opts.shop.name} — ${tplSpec.label[opts.lang]}`;

  const approvedReviews = (opts.reviews ?? []).filter((r) => r.rating >= 1);
  const ratingCount = opts.ratingSummary?.count ?? approvedReviews.length;
  const ratingAvg =
    opts.ratingSummary?.average ??
    (ratingCount > 0
      ? Number(
          (
            approvedReviews.reduce((s, r) => s + r.rating, 0) / ratingCount
          ).toFixed(1),
        )
      : null);

  const canonicalUrl = focus
    ? `${siteUrl}/${encodeURIComponent(focus)}`
    : siteUrl;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': schemaTypeFor(tpl),
    name: opts.shop.name,
    description: seoDesc,
    url: canonicalUrl,
    ...(showPhone ? { telephone: opts.shop.phone } : {}),
    ...(shareImage ? { image: shareImage } : {}),
    ...(showAddress
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: opts.shop.address,
            addressLocality: opts.shop.city,
            postalCode: opts.shop.pincode,
            addressCountry: 'IN',
          },
        }
      : {}),
    ...(ratingAvg !== null && ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: ratingAvg,
            reviewCount: ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  }).replace(/</g, '\\u003c');

  const primaryInk = getContrastInk(cfg.theme.accentColor);
  const cardRadius =
    cfg.theme.cornerStyle === 'sharp'
      ? '8px'
      : cfg.theme.cornerStyle === 'pill'
        ? '26px'
        : '18px';
  const btnRadius =
    cfg.theme.cornerStyle === 'sharp'
      ? '6px'
      : cfg.theme.cornerStyle === 'rounded'
        ? '12px'
        : '9999px';

  const headExtra = `
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
    <meta name="robots" content="${opts.website.published ? 'index,follow' : 'noindex,nofollow'}">
    <meta property="og:title" content="${escapeHtml(seoTitle)}">
    <meta property="og:description" content="${escapeHtml(seoDesc)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
    ${shareImage ? `<meta property="og:image" content="${escapeHtml(shareImage)}">` : ''}
    <meta name="twitter:card" content="${shareImage ? 'summary_large_image' : 'summary'}">
    <meta name="twitter:title" content="${escapeHtml(seoTitle)}">
    <meta name="twitter:description" content="${escapeHtml(seoDesc)}">
    ${shareImage ? `<meta name="twitter:image" content="${escapeHtml(shareImage)}">` : ''}
    <style>:root{--primary:${escapeHtml(cfg.theme.accentColor)};--primary-ink:${primaryInk};--radius-card:${cardRadius};--radius-btn:${btnRadius}}</style>
    <script type="application/ld+json">${jsonLd}</script>`;

  const langs: Array<[LangCode, string]> = [
    ['en', 'EN'],
    ['hi', 'हिन्दी'],
    ['bn', 'বাংলা'],
  ];
  const langTargetBase = focus
    ? `/${encodeURIComponent(handle)}/${encodeURIComponent(focus)}`
    : `/${encodeURIComponent(handle)}`;
  const langBar = `<div class="lang" aria-label="Language switcher">${langs
    .map(
      ([code, label]) =>
        `<a class="${code === opts.lang ? 'active' : ''}" href="${escapeHtml(`${langTargetBase}?lang=${code}`)}">${label}</a>`,
    )
    .join('')}</div>`;

  const social = cfg.contact.socialLinks;
  const socialLinksHtml = [
    social.instagram
      ? `<a class="pill pill-neutral" href="${escapeHtml(social.instagram.startsWith('http') ? social.instagram : `https://instagram.com/${social.instagram.replace(/^@/, '')}`)}" target="_blank" rel="noopener noreferrer">Instagram</a>`
      : '',
    social.facebook
      ? `<a class="pill pill-neutral" href="${escapeHtml(social.facebook.startsWith('http') ? social.facebook : `https://facebook.com/${social.facebook}`)}" target="_blank" rel="noopener noreferrer">Facebook</a>`
      : '',
    social.youtube
      ? `<a class="pill pill-neutral" href="${escapeHtml(social.youtube)}" target="_blank" rel="noopener noreferrer">YouTube</a>`
      : '',
    social.website
      ? `<a class="pill pill-neutral" href="${escapeHtml(social.website)}" target="_blank" rel="noopener noreferrer">Website</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const closingLabel = getClosingTimeLabel(opts.shop.hours);
  const customById = new Map<string, WebsiteCustomSection>(
    cfg.customSections.map((c) => [c.id, c]),
  );

  // Announcement Bar
  const announcementHtml =
    cfg.announcementBar.enabled && cfg.announcementBar.text
      ? `<div class="announce-bar" id="lustre-announce" role="region" aria-label="Shop announcement">
          <div class="announce-inner">
            <span>${escapeHtml(cfg.announcementBar.text)}</span>
            ${cfg.announcementBar.linkLabel && cfg.announcementBar.linkUrl ? `<a class="announce-link" href="${escapeHtml(cfg.announcementBar.linkUrl)}">${escapeHtml(cfg.announcementBar.linkLabel)}</a>` : ''}
          </div>
          <button type="button" class="announce-close" aria-label="Dismiss announcement" onclick="this.parentElement.hidden=true">&times;</button>
        </div>`
      : '';

  // Sticky Top Navbar
  const navAnchorIds = new Set(
    cfg.sections.filter((s) => s.enabled && s.id !== 'hero').map((s) => s.id),
  );
  const navLinks: Array<{ href: string; label: string }> = [
    { href: `/${encodeURIComponent(handle)}?lang=${encodeURIComponent(opts.lang)}`, label: 'Home' },
  ];
  if (itemsPageUrl && (navAnchorIds.has('items') || navAnchorIds.has('services'))) {
    navLinks.push({
      href: focus ? `${itemsPageUrl}?lang=${encodeURIComponent(opts.lang)}` : '#catalog',
      label: tplSpec.itemsLabel[opts.lang],
    });
  }
  if (navAnchorIds.has('gallery') || visibleMedia.some((mf) => mf.kind === 'image')) {
    navLinks.push({
      href: focus ? `/${encodeURIComponent(handle)}/gallery?lang=${encodeURIComponent(opts.lang)}` : '#sec-gallery',
      label: 'Gallery',
    });
  }
  if (tpl === 'boutique' && cfg.sizeGuideNote) {
    navLinks.push({ href: `${sizeGuideUrl}?lang=${encodeURIComponent(opts.lang)}`, label: 'Size Guide' });
  }
  if (navAnchorIds.has('reviews') || ratingCount > 0) {
    navLinks.push({
      href: focus ? `/${encodeURIComponent(handle)}/reviews?lang=${encodeURIComponent(opts.lang)}` : '#sec-reviews',
      label: 'Reviews',
    });
  }
  navLinks.push({ href: `${rewardsUrl}?lang=${encodeURIComponent(opts.lang)}`, label: 'Rewards' });
  navLinks.push({
    href: focus ? `/${encodeURIComponent(handle)}/contact?lang=${encodeURIComponent(opts.lang)}` : '#sec-contact',
    label: 'Contact',
  });

  const navPrimaryBtn = isRepair && showPhone
    ? `<a class="btn btn-sm" href="tel:${escapeHtml(opts.shop.phone)}">${svgIcon('phone')} Call Now</a>`
    : waLink
      ? `<a class="btn btn-sm" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(defaultCta)}</a>`
      : showPhone
        ? `<a class="btn btn-sm" href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(m.callShop)}</a>`
        : `<a class="btn btn-sm" href="${escapeHtml(joinUrl)}">${escapeHtml(m.joinRewardsCta)}</a>`;

  const stickyNavbar = `<nav class="site-nav" id="lustre-nav" aria-label="Primary navigation">
    <div class="site-nav-inner">
      <a class="nav-brand" href="${escapeHtml(`/${encodeURIComponent(handle)}?lang=${encodeURIComponent(opts.lang)}`)}">
        ${logoUrl ? `<img class="nav-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(opts.shop.name)} logo" width="36" height="36">` : `<span class="nav-monogram" aria-hidden="true">${escapeHtml(opts.shop.name.slice(0, 1).toUpperCase())}</span>`}
        <span class="nav-name">${escapeHtml(opts.shop.name)}</span>
      </a>
      <div class="nav-links" role="menubar">
        ${navLinks.map((nl) => `<a class="nav-link" href="${escapeHtml(nl.href)}">${escapeHtml(nl.label)}</a>`).join('')}
      </div>
      <div class="nav-actions">
        ${navPrimaryBtn}
        <button type="button" class="nav-toggle" id="lustre-menu-btn" aria-expanded="false" aria-controls="lustre-drawer" aria-label="Open menu">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
    <div class="nav-drawer" id="lustre-drawer" hidden>
      ${navLinks.map((nl) => `<a class="drawer-link" href="${escapeHtml(nl.href)}">${escapeHtml(nl.label)}</a>`).join('')}
      <div style="padding-top:8px">${langBar}</div>
    </div>
  </nav>`;

  // Hero builder (4 distinct variants + original SVG art fallback)
  const renderHero = () => {
    const pills: string[] = [];
    if (showAddress && opts.shop.city) {
      pills.push(`<span class="badge">${escapeHtml(opts.shop.city)}</span>`);
    }
    if (showHours && opts.openNow === true) {
      pills.push(
        `<span class="pill pill-success">Open now${closingLabel ? ` · Closes ${escapeHtml(closingLabel)}` : ''}</span>`,
      );
    } else if (showHours && opts.openNow === false) {
      pills.push('<span class="pill pill-neutral">Closed now</span>');
    }
    if (ratingAvg !== null && ratingCount > 0) {
      pills.push(
        `<span class="pill pill-primary">&#9733; ${ratingAvg} (${ratingCount})</span>`,
      );
    }
    if (isPharmacy) {
      if (cfg.is24x7) pills.push('<span class="pill pill-success">24&times;7 Service</span>');
      pills.push('<span class="pill pill-primary">OTC Only</span>');
    }
    if (tpl === 'grocery' && cfg.deliveryMinOrder) {
      pills.push(`<span class="pill pill-neutral">Free delivery &gt; ${escapeHtml(cfg.deliveryMinOrder)}</span>`);
    }

    const heroVisual = (() => {
      if (cfg.branding.heroVariant === 'video' && heroVideo) {
        const embed =
          heroVideo.source_type === 'youtube'
            ? parseYoutubeEmbedUrl(heroVideo.external_url)
            : heroVideo.drive_file_id
              ? `https://drive.google.com/file/d/${encodeURIComponent(heroVideo.drive_file_id)}/preview`
              : null;
        if (embed) {
          return `<div class="hero-media-frame"><div class="video-ratio"><iframe loading="eager" src="${escapeHtml(embed)}" title="${escapeHtml(heroVideo.name)}" allowfullscreen></iframe></div></div>`;
        }
      }
      if (heroCoverSrc) {
        return `<div class="hero-media-frame"><img loading="eager" fetchpriority="high" class="hero-cover" src="${escapeHtml(heroCoverSrc)}" alt="${escapeHtml(heroImage?.alt_text || opts.shop.name)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'"></div>`;
      }
      return `<div class="hero-media-frame hero-svg-wrap">${getHeroIllustrationSvg(tpl, cfg.theme.accentColor)}</div>`;
    })();

    const ctaAnchorForType =
      tpl === 'gym' || tpl === 'tuition' || tpl === 'salon'
        ? '#sec-enquiry'
        : isRepair
          ? '#quote'
          : '';

    const actions = `<div class="hero-actions">
      ${isRepair && showPhone ? `<a class="btn btn-primary-cta" href="tel:${escapeHtml(opts.shop.phone)}">${svgIcon('phone')} Call Now</a>` : ''}
      ${waLink ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(defaultCta)}</a>` : ''}
      ${!isRepair && showPhone ? `<a class="btn btn-outline" href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(m.callShop)}</a>` : ''}
      ${ctaAnchorForType ? `<a class="btn btn-secondary" href="${ctaAnchorForType}">${tpl === 'gym' ? 'Start Free Trial' : tpl === 'tuition' ? 'Book Demo Class' : tpl === 'salon' ? 'Book Service' : 'Request Quote'}</a>` : itemsPageUrl ? `<a class="btn btn-secondary" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">${escapeHtml(tplSpec.itemsLabel[opts.lang])}</a>` : ''}
      ${isFood ? `<a class="btn btn-outline" href="${escapeHtml(`/${encodeURIComponent(handle)}/menu?t=1&lang=${encodeURIComponent(opts.lang)}`)}">Table QR Order</a>` : ''}
    </div>`;

    const statsStrip =
      tpl === 'gym'
        ? `<div class="gym-stats-strip">
            <div class="gym-stat"><strong data-count>${visibleItems.length || 'Flexible'}</strong><div class="caption">${visibleItems.length ? 'Membership Plans' : 'Custom Coaching'}</div></div>
            <div class="gym-stat"><strong data-count>${cfg.team.length || 'Certified'}</strong><div class="caption">Trainers &amp; Coaches</div></div>
            <div class="gym-stat"><strong data-count>${cfg.timetable.length || 'Daily'}</strong><div class="caption">Weekly Sessions</div></div>
          </div>`
        : '';

    const heroVariantClass = `hero-v-${cfg.branding.heroVariant}`;
    return `<header class="shop-hero ${heroVariantClass}${heroCoverSrc ? ' has-cover' : ''}" id="sec-hero">
      <div class="hero-content">
        <div class="hero-top-meta">
          <div style="display:flex;gap:6px;flex-wrap:wrap">${pills.join('')}</div>
          ${langBar}
        </div>
        ${tpl === 'boutique' ? `<div class="eyebrow">${escapeHtml(opts.shop.category || 'Boutique Collection')}</div>` : ''}
        <div class="hero-title-row">
          ${logoUrl ? `<img class="shop-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(opts.shop.name)} logo" width="60" height="60" loading="eager">` : ''}
          <div>
            <h1>${escapeHtml(opts.shop.name)}</h1>
            ${cfg.branding.heroTagline || opts.shop.description ? `<p class="muted" style="margin:4px 0 0">${escapeHtml(cfg.branding.heroTagline || opts.shop.description)}</p>` : ''}
          </div>
        </div>
        ${statsStrip}
        ${actions}
      </div>
      ${heroVisual}
    </header>`;
  };

  // Owner-entered Trust Strip (zero fabricated numbers!)
  const trustItems: Array<{ value: string; label: string }> = [
    ...cfg.trustMetrics,
  ];
  if (ratingAvg !== null && ratingCount > 0 && !trustItems.some((t) => t.label.toLowerCase().includes('rating'))) {
    trustItems.unshift({ value: `${ratingAvg} / 5`, label: `${ratingCount} Approved Reviews` });
  }
  if (isFood && opts.shop.settings?.fssai) {
    trustItems.push({ value: 'FSSAI', label: `Lic. ${opts.shop.settings.fssai}` });
  }
  if (isPharmacy && cfg.pharmacyLicence) {
    trustItems.push({ value: 'Licensed', label: `Drug Lic. ${cfg.pharmacyLicence}` });
  }
  const trustStripHtml =
    trustItems.length > 0
      ? `<section class="trust-strip reveal" aria-label="Shop highlights">
          ${trustItems.slice(0, 4).map((tm) => `<div class="trust-cell"><strong data-count>${escapeHtml(tm.value)}</strong><span>${escapeHtml(tm.label)}</span></div>`).join('')}
        </section>`
      : '';

  // Pharmacy mandatory compliance card
  const renderPharmacyCompliance = () => {
    if (!isPharmacy) return '';
    const hasCompliance =
      cfg.pharmacyLicence ||
      cfg.pharmacistName ||
      cfg.pharmacistRegNo ||
      cfg.grievanceContact ||
      showAddress;
    return `<section class="card sec-full pharmacy-compliance reveal" id="sec-compliance">
      <div class="row" style="margin-bottom:8px">
        <h2 style="margin:0">Licensed Pharmacy &amp; Compliance Details</h2>
        ${cfg.is24x7 ? '<span class="pill pill-success">24&times;7 Open</span>' : ''}
      </div>
      ${hasCompliance ? `<div class="cards-2up">
        ${cfg.pharmacyLicence ? `<div class="subcard"><div class="caption">Drug Licence Number</div><strong>${escapeHtml(cfg.pharmacyLicence)}</strong></div>` : ''}
        ${cfg.pharmacistName ? `<div class="subcard"><div class="caption">Registered Pharmacist</div><strong>${escapeHtml(cfg.pharmacistName)}</strong>${cfg.pharmacistRegNo ? `<div class="caption">Reg. ${escapeHtml(cfg.pharmacistRegNo)}</div>` : ''}</div>` : ''}
        ${showAddress ? `<div class="subcard"><div class="caption">Licensed Premises</div><strong>${escapeHtml(addressString)}</strong></div>` : ''}
        ${cfg.grievanceContact ? `<div class="subcard"><div class="caption">Grievance / Consumer Contact</div><strong>${escapeHtml(cfg.grievanceContact)}</strong></div>` : ''}
      </div>` : ''}
      <div class="disclaimer-banner" role="note" style="margin:12px 0 0">
        <strong>Medical &amp; Privacy Disclaimer:</strong> Information on this website is for general wellness and Over-the-Counter (OTC) availability only. It is not medical advice, diagnosis, or prescription dispensing. Please consult a qualified doctor or our registered pharmacist in person. We do not collect prescriptions or health records online.
      </div>
    </section>`;
  };

  // Cafe stamp showcase + general rewards section
  const renderLoyaltySection = (secTitle: string) => {
    const lc = opts.shop.loyalty_config;
    const sc = lc?.stampCard;
    const pts = lc?.points;
    const totalStamps = Math.min(30, Math.max(3, sc?.totalStamps ?? 8));
    const stampPreview = sc?.enabled
      ? `<div class="stamp-showcase" style="--card-tint:${escapeHtml(sc.cardColor || cfg.theme.accentColor)}">
          <div class="row" style="margin-bottom:8px"><strong>${totalStamps}-Stamp Card</strong><span class="pill pill-primary">${escapeHtml(sc.earnRule === 'min_bill' && sc.minBillInr ? `Bills ₹${sc.minBillInr}+` : '1 Stamp / Visit')}</span></div>
          <div class="stamp-dots-mini">${Array.from({ length: Math.min(totalStamps, 12) }, (_, i) => `<span class="stamp-dot${i < 3 ? ' filled' : ''}">${i < 3 ? '&#9733;' : i + 1}</span>`).join('')}</div>
        </div>`
      : '';
    const programLine = [
      pts?.enabled !== false
        ? pts?.mode === 'spend'
          ? `Earn ${pts.pointsPer100Inr ?? 10} pts per ₹100`
          : `Earn ${pts?.pointsPerVisit ?? 1} pt per visit`
        : '',
      lc?.cashback?.enabled ? `${lc.cashback.percent ?? 3}% Wallet Cashback` : '',
      lc?.occasions?.welcomeBonus ? `${lc.occasions.welcomeBonus} Welcome Bonus` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    return `<section class="card sec-side reveal" id="sec-rewards" style="text-align:center">
      <h2>${escapeHtml(secTitle.toLowerCase() === 'rewards' ? m.joinRewardsTitle : (secTitle || m.joinRewardsTitle))}</h2>
      ${programLine ? `<p class="caption" style="margin:0 0 10px">${escapeHtml(programLine)}</p>` : ''}
      ${stampPreview}
      <div class="qr-box" style="margin:10px auto">${opts.qrSvg}</div>
      <div style="margin-top:12px;display:grid;gap:8px">
        <a class="btn" href="${escapeHtml(joinUrl)}">${escapeHtml(m.joinRewardsCta)}</a>
        <a class="btn btn-outline btn-sm" href="${escapeHtml(rewardsUrl)}">Already a Member? View Card</a>
      </div>
    </section>`;
  };

  // Interactive Enquiry / Booking / Demo form section (never for Pharmacy medical data!)
  const renderEnquirySection = () => {
    if (isPharmacy) return '';
    const hasCustomFormType =
      tpl === 'salon' ||
      tpl === 'gym' ||
      tpl === 'tuition' ||
      tpl === 'restaurant' ||
      tpl === 'boutique';
    if (!hasCustomFormType && !waLink) return '';
    const formTitle =
      tpl === 'salon'
        ? 'Book an Appointment'
        : tpl === 'gym'
          ? 'Book Your Free Trial'
          : tpl === 'tuition'
            ? 'Book a Free Demo Class'
            : tpl === 'restaurant'
              ? 'Book a Table or Catering Enquiry'
              : 'Send an Enquiry';
    const enquiryType =
      tpl === 'salon'
        ? 'booking'
        : tpl === 'tuition'
          ? 'demo'
          : 'enquiry';
    const placeholderNote =
      tpl === 'salon'
        ? 'Preferred service, stylist & preferred date/time'
        : tpl === 'gym'
          ? 'Fitness goal & preferred slot (morning/evening)'
          : tpl === 'tuition'
            ? 'Student class / subject / preferred batch'
            : tpl === 'restaurant'
              ? 'Number of guests, date & time'
              : 'How can we help you?';

    return `<section class="card sec-half reveal" id="sec-enquiry">
      <h2>${escapeHtml(formTitle)}</h2>
      <form class="lustre-enquiry-form" data-shop-id="${escapeHtml(opts.shop.id)}" data-shop-name="${escapeHtml(opts.shop.name)}" data-wa="${escapeHtml(waNum)}" data-type="${enquiryType}">
        <input type="text" name="company_hp" style="display:none" tabindex="-1" autocomplete="off">
        <label for="enq-name">Your Name</label>
        <input id="enq-name" name="customer_name" type="text" required maxlength="80" placeholder="Full name">
        <label for="enq-phone">Mobile Number (10 digits)</label>
        <input id="enq-phone" name="phone" type="tel" required inputmode="tel" maxlength="16" placeholder="98300 11223">
        <label for="enq-note">Details</label>
        <textarea id="enq-note" name="note" rows="2" maxlength="400" placeholder="${escapeHtml(placeholderNote)}"></textarea>
        <label class="consent-row" style="display:flex;align-items:flex-start;gap:8px;font-weight:400;font-size:13px;margin-top:10px">
          <input type="checkbox" name="consent_granted" value="true" required style="width:18px;height:18px;margin-top:2px;flex:0 0 auto">
          <span>I agree to let ${escapeHtml(opts.shop.name)} contact me about this request via call or WhatsApp.</span>
        </label>
        <div class="enq-status caption" aria-live="polite" style="margin-top:8px"></div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn">Submit Request</button>
        </div>
      </form>
    </section>`;
  };

  const renderSection = (
    secId: string,
    secTitle: string,
    secType: string,
    variant?: string,
  ): string => {
    if (secType === 'custom') {
      const cs = customById.get(secId);
      if (!cs) return '';
      if (cs.kind === 'text') {
        if (!cs.body) return '';
        return `<section class="card sec-half reveal"><h2>${escapeHtml(cs.title)}</h2><p style="margin:0;white-space:pre-line">${escapeHtml(cs.body)}</p></section>`;
      }
      if (cs.kind === 'gallery') {
        const imgs = visibleMedia.filter(
          (mf) =>
            mf.kind === 'image' &&
            (cs.mediaIds.length === 0 || cs.mediaIds.includes(mf.id)),
        );
        if (imgs.length === 0) return '';
        return `<section class="card sec-full reveal"><h2>${escapeHtml(cs.title)}</h2><div class="media-grid">${imgs.map((mf) => `<button type="button" class="media-zoom-btn" data-zoom-src="/media/${escapeHtml(mf.id)}" data-zoom-alt="${escapeHtml(mf.alt_text || mf.name)}"><img loading="lazy" class="media-tile" src="/media/${escapeHtml(mf.id)}" alt="${escapeHtml(mf.alt_text || mf.name)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'"></button>`).join('')}</div></section>`;
      }
      if (cs.kind === 'video') {
        const vids = visibleMedia.filter(
          (mf) =>
            mf.kind === 'video' &&
            (cs.mediaIds.length === 0 || cs.mediaIds.includes(mf.id)),
        );
        if (vids.length === 0) return '';
        return `<section class="card sec-half reveal"><h2>${escapeHtml(cs.title)}</h2>${vids
          .map((vf) => {
            const embed =
              vf.source_type === 'youtube'
                ? parseYoutubeEmbedUrl(vf.external_url)
                : vf.drive_file_id
                  ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview`
                  : null;
            if (!embed) return '';
            return `<div style="margin-bottom:12px"><div class="video-ratio"><iframe loading="lazy" src="${escapeHtml(embed)}" title="${escapeHtml(vf.alt_text || vf.name)}" allowfullscreen></iframe></div><p class="caption">${escapeHtml(vf.name)}</p></div>`;
          })
          .join('')}</section>`;
      }
      if (cs.kind === 'downloads') {
        const docs = visibleMedia.filter(
          (mf) =>
            mf.kind === 'document' &&
            (cs.mediaIds.length === 0 || cs.mediaIds.includes(mf.id)),
        );
        if (docs.length === 0) return '';
        return `<section class="card sec-half reveal"><h2>${escapeHtml(cs.title)}</h2>${docs.map((df) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(df.name)}</strong><a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a></div>`).join('')}</section>`;
      }
      if (cs.kind === 'links') {
        if (cs.links.length === 0) return '';
        return `<section class="card sec-half reveal"><h2>${escapeHtml(cs.title)}</h2><div style="display:grid;gap:8px">${cs.links.map((lk) => `<a class="btn btn-outline" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)}</a>`).join('')}</div></section>`;
      }
      if (cs.kind === 'faq') {
        if (cs.faqItems.length === 0) return '';
        return `<section class="card sec-half reveal"><h2>${escapeHtml(cs.title)}</h2>${cs.faqItems.map((f) => `<details class="faq-item"><summary>${escapeHtml(f.question)}</summary><p>${escapeHtml(f.answer)}</p></details>`).join('')}</section>`;
      }
      return '';
    }

    switch (secId) {
      case 'hero':
        return '';
      case 'disclaimer':
        return renderPharmacyCompliance();
      case 'warranty': {
        if (!cfg.warrantyText && cfg.brandsSupported.length === 0 && cfg.processSteps.length === 0) return '';
        return `<section class="card sec-full reveal" id="sec-warranty">
          <h2>${escapeHtml(secTitle || 'Warranty & Supported Brands')}</h2>
          ${cfg.warrantyText ? `<div class="warranty-strip">&#10003; ${escapeHtml(cfg.warrantyText)}</div>` : ''}
          ${cfg.processSteps.length > 0 ? `<div class="process-grid">${cfg.processSteps.map((st, idx) => `<div class="subcard"><span class="step-num">${idx + 1}</span><h3>${escapeHtml(st.title)}</h3>${st.description ? `<p class="caption" style="margin:0">${escapeHtml(st.description)}</p>` : ''}</div>`).join('')}</div>` : ''}
          ${cfg.brandsSupported.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${cfg.brandsSupported.map((b) => `<span class="pill pill-neutral">${escapeHtml(b)}</span>`).join('')}</div>` : ''}
          ${isRepair && showPhone ? `<div class="mid-call-cta"><a class="btn btn-primary-cta" href="tel:${escapeHtml(opts.shop.phone)}">${svgIcon('phone')} Call Technician Now (${escapeHtml(opts.shop.phone)})</a></div>` : ''}
        </section>`;
      }
      case 'specials':
        if (cfg.specials.length === 0) return '';
        return `<section class="card sec-full reveal" id="sec-specials">
          <h2>${escapeHtml(tpl === 'cafe' && secTitle === 'Fresh Today' ? 'Drink & Bites of the Day' : secTitle)}</h2>
          <div class="cards-2up">${cfg.specials.map((sp) => `<div class="subcard">
            <div class="row"><strong>${escapeHtml(sp.title)}</strong>${sp.price ? `<span class="pill pill-primary">&#8377;${escapeHtml(sp.price)}</span>` : ''}</div>
            ${sp.tag ? `<span class="badge" style="margin-top:6px">${escapeHtml(sp.tag)}</span>` : ''}
            ${sp.description ? `<p class="muted" style="margin:6px 0 0">${escapeHtml(sp.description)}</p>` : ''}
          </div>`).join('')}</div>
          ${cfg.features.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">${cfg.features.map((ft) => `<span class="pill pill-neutral">&#10003; ${escapeHtml(ft.title)}</span>`).join('')}</div>` : ''}
        </section>`;
      case 'packages': {
        if (cfg.packages.length === 0) return '';
        const isGymPlans = tpl === 'gym';
        return `<section class="card sec-full reveal" id="sec-packages">
          <div class="row" style="margin-bottom:10px">
            <h2 style="margin:0">${escapeHtml(secTitle)}</h2>
            ${isGymPlans ? `<div class="billing-toggle" role="group" aria-label="Billing period">
              <button type="button" class="pill pill-primary active" data-bill-mode="monthly">Monthly</button>
              <button type="button" class="pill pill-neutral" data-bill-mode="annual">Annual (Save 15%)</button>
            </div>` : ''}
          </div>
          <div class="cards-3up">${cfg.packages.map((pk, idx) => {
            const num = parseFloat(pk.price.replace(/[^\d.]/g, '')) || 0;
            const annual = num > 0 ? Math.round(num * 12 * 0.85) : 0;
            return `<div class="subcard${idx === 1 && isGymPlans ? ' plan-featured' : ''}">
              ${idx === 1 && isGymPlans ? '<span class="badge" style="margin-bottom:6px">Most Popular</span>' : ''}
              <h3>${escapeHtml(pk.title)}</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">
                ${pk.price ? `<span class="pill pill-primary" data-monthly="&#8377;${escapeHtml(pk.price)}" data-annual="${annual > 0 ? `&#8377;${annual}/yr` : `&#8377;${escapeHtml(pk.price)}`}">&#8377;${escapeHtml(pk.price)}</span>` : ''}
                ${pk.duration ? `<span class="pill pill-neutral">${escapeHtml(pk.duration)}</span>` : ''}
              </div>
              ${pk.description ? `<p class="muted" style="margin:4px 0 0">${escapeHtml(pk.description)}</p>` : ''}
              ${waLink ? `<div style="margin-top:10px"><a class="btn btn-sm btn-outline" href="${escapeHtml(buildWhatsAppLink(waNum, `Hi ${opts.shop.name}, I'm interested in ${pk.title}.`))}" rel="noopener noreferrer">Enquire</a></div>` : ''}
            </div>`;
          }).join('')}</div>
        </section>`;
      }
      case 'services':
      case 'items': {
        if (visibleItems.length === 0 && opts.website.services.length === 0) {
          return '';
        }
        if (visibleItems.length > 0) {
          const itemGroupId = (it: PublicItem) =>
            it.category_id ?? it.group_id ?? '';
          const groupedBlocks = sortedGroups
            .map((g) => ({
              id: g.id,
              name: g.name,
              rows: visibleItems.filter((it) => itemGroupId(it) === g.id),
            }))
            .filter((g) => g.rows.length > 0);
          const ungrouped = visibleItems.filter(
            (it) => !sortedGroups.some((g) => g.id === itemGroupId(it)),
          );
          if (ungrouped.length > 0) {
            groupedBlocks.push({
              id: 'other',
              name: secTitle || tplSpec.itemsLabel[opts.lang],
              rows: ungrouped,
            });
          }

          const resolvedTitle =
            secTitle.toLowerCase() === 'items' ||
            secTitle.toLowerCase() === 'services'
              ? tplSpec.itemsLabel[opts.lang]
              : secTitle || tplSpec.itemsLabel[opts.lang];

          const showTabs = groupedBlocks.length > 1 && (variant === 'tabs' || isFood || tpl === 'salon' || tpl === 'grocery');
          const tabBar = showTabs
            ? `<div class="cat-tabs" role="tablist" aria-label="Categories">
                <button type="button" role="tab" aria-selected="true" class="cat-tab active" data-cat-filter="all">All</button>
                ${groupedBlocks.map((gb) => `<button type="button" role="tab" aria-selected="false" class="cat-tab" data-cat-filter="${escapeHtml(gb.id)}">${escapeHtml(gb.name)}</button>`).join('')}
              </div>`
            : '';

          return `<section class="card sec-main reveal" id="catalog">
            <div class="row" style="margin-bottom:10px">
              <h2 style="margin:0">${escapeHtml(resolvedTitle)}</h2>
              ${itemsPageUrl ? `<a class="pill pill-primary" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">Full ${escapeHtml(tplSpec.itemsLabel[opts.lang])}</a>` : ''}
            </div>
            ${tabBar}
            ${groupedBlocks.map((gb) => `<div class="cat-block" data-cat-id="${escapeHtml(gb.id)}" style="margin-top:14px">
              <h3 style="text-transform:uppercase;font-size:12px;letter-spacing:0.06em;color:var(--muted);margin-bottom:8px">${escapeHtml(gb.name)}</h3>
              <div class="${variant === 'list' ? 'catalog-list' : 'catalog-grid'}">${gb.rows.slice(0, 60).map((it) => {
                const img = safeAssetUrl(it.photo_url);
                const veg = (it.attrs?.veg as string | undefined) ?? '';
                const dur = typeof it.attrs?.duration_min === 'number' ? `${it.attrs.duration_min} min` : '';
                const timing = (it.attrs?.timing as string | undefined) ?? '';
                const mode = (it.attrs?.mode as string | undefined) ?? '';
                const tags = Array.isArray(it.attrs?.tags) ? (it.attrs.tags as string[]) : [];
                const bookBtn = tpl === 'salon' && waLink
                  ? `<a class="btn btn-sm btn-outline" style="margin-top:8px" href="${escapeHtml(buildWhatsAppLink(waNum, `Hi ${opts.shop.name}, I would like to book ${it.name}.`))}" rel="noopener noreferrer">Book</a>`
                  : tpl === 'boutique' && waLink
                    ? `<a class="btn btn-sm btn-outline" style="margin-top:8px" href="${escapeHtml(buildWhatsAppLink(waNum, `Hi ${opts.shop.name}, please share size/availability for ${it.name}.`))}" rel="noopener noreferrer">Enquire</a>`
                    : '';
                const qtyCtrl = tpl === 'grocery' && waLink
                  ? `<div class="grocery-qty" data-item-name="${escapeHtml(it.name)}" data-item-price="${Math.round(it.price)}"><button type="button" class="qty-btn" data-qty-delta="-1" aria-label="Decrease ${escapeHtml(it.name)}">-</button><span class="qty-val">0</span><button type="button" class="qty-btn" data-qty-delta="1" aria-label="Increase ${escapeHtml(it.name)}">+</button></div>`
                  : '';

                return `<article class="subcard" style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between">
                  <div style="display:flex;gap:10px;min-width:0;flex:1">
                    ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(it.name)}" loading="lazy" width="60" height="60" style="width:60px;height:60px;border-radius:12px;object-fit:cover;flex:0 0 auto" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">` : ''}
                    <div style="min-width:0">
                      <div style="font-weight:700">${veg ? `<span class="diet-dot ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : ''}" role="img" aria-label="${escapeHtml(veg)}"></span>` : ''}${escapeHtml(it.name)}</div>
                      ${it.description ? `<p class="caption" style="margin:3px 0">${escapeHtml(it.description)}</p>` : ''}
                      ${dur ? `<span class="caption">${escapeHtml(dur)}</span>` : ''}
                      ${timing || mode ? `<div class="caption">${escapeHtml([timing, mode].filter(Boolean).join(' · '))}</div>` : ''}
                      ${tags.length > 0 ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${tags.map((tg) => `<span class="pill pill-neutral" style="font-size:11px;padding:2px 7px">${escapeHtml(tg.replace('_', ' '))}</span>`).join('')}</div>` : ''}
                      ${tpl === 'grocery' ? '<span class="pill pill-success" style="font-size:11px;padding:2px 8px;margin-top:4px">In Stock</span>' : ''}
                      ${bookBtn}
                      ${qtyCtrl}
                    </div>
                  </div>
                  <span class="pill pill-primary" style="flex:0 0 auto">${formatItemPrice(it.price, it.attrs?.from === true)}</span>
                </article>`;
              }).join('')}</div>
            </div>`).join('')}
            ${tpl === 'grocery' && waLink ? `<div class="grocery-basket-bar" id="grocery-basket" data-wa="${escapeHtml(waNum)}" data-shop="${escapeHtml(opts.shop.name)}" hidden><span id="grocery-summary">0 items</span><a class="btn btn-sm btn-wa" id="grocery-wa-btn" href="${escapeHtml(waLink)}" target="_blank" rel="noopener noreferrer">Order on WhatsApp</a></div>` : ''}
            ${itemsPageUrl ? `<div style="margin-top:14px"><a class="btn btn-outline" href="${escapeHtml(itemsPageUrl)}?lang=${escapeHtml(opts.lang)}">Browse full ${escapeHtml(tplSpec.itemsLabel[opts.lang].toLowerCase())}</a></div>` : ''}
          </section>`;
        }
        return `<section class="card sec-main reveal" id="catalog"><h2>${escapeHtml(secTitle)}</h2>${opts.website.services.slice(0, 8).map((sv) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(sv.name)}</strong>${sv.price_inr ? `<span class="pill">&#8377;${sv.price_inr}</span>` : ''}</div>`).join('')}</section>`;
      }
      case 'timetable': {
        const legacyTt = opts.shop.settings?.timetable;
        if (cfg.timetable.length === 0 && !legacyTt) return '';
        const days = Array.from(new Set(cfg.timetable.map((s) => s.day).filter(Boolean)));
        return `<section class="card sec-main reveal" id="sec-timetable">
          <h2>${escapeHtml(secTitle)}</h2>
          ${days.length > 1 ? `<div class="cat-tabs" role="tablist" aria-label="Days">${days.map((d, idx) => `<button type="button" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}" class="cat-tab${idx === 0 ? ' active' : ''}" data-day-filter="${escapeHtml(d)}">${escapeHtml(d)}</button>`).join('')}<button type="button" role="tab" aria-selected="false" class="cat-tab" data-day-filter="all">All</button></div>` : ''}
          ${cfg.timetable.length > 0
            ? `<div style="overflow-x:auto"><table class="timetable-table"><thead><tr><th>Day</th><th>Time</th><th>Session</th><th>Notes</th></tr></thead><tbody>${cfg.timetable.map((slot) => `<tr data-slot-day="${escapeHtml(slot.day)}"><td>${escapeHtml(slot.day)}</td><td><strong>${escapeHtml(slot.time)}</strong></td><td>${escapeHtml(slot.title)}</td><td>${escapeHtml(slot.note)}</td></tr>`).join('')}</tbody></table></div>`
            : `<p style="margin:0;white-space:pre-line">${escapeHtml(legacyTt)}</p>`}
        </section>`;
      }
      case 'team':
        if (cfg.team.length === 0) return '';
        return `<section class="card sec-full reveal" id="sec-team">
          <h2>${escapeHtml(secTitle)}</h2>
          <div class="team-grid">${cfg.team.map((tm) => {
            const mf = tm.mediaId ? visibleMedia.find((mItem) => mItem.id === tm.mediaId && mItem.kind === 'image') : null;
            return `<div class="subcard">
              ${mf ? `<img loading="lazy" src="/media/${escapeHtml(mf.id)}" alt="${escapeHtml(tm.name)}" width="68" height="68" style="width:68px;height:68px;border-radius:9999px;object-fit:cover;margin-bottom:8px" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">` : ''}
              <h3 style="margin-bottom:2px">${escapeHtml(tm.name)}</h3>
              ${tm.role ? `<div class="caption" style="color:var(--primary);font-weight:600">${escapeHtml(tm.role)}</div>` : ''}
              ${tm.bio ? `<p class="muted" style="margin:6px 0 0;font-size:14px">${escapeHtml(tm.bio)}</p>` : ''}
            </div>`;
          }).join('')}</div>
        </section>`;
      case 'delivery': {
        const docs = visibleMedia.filter((mf) => mf.kind === 'document' || mf.is_downloadable);
        if (!cfg.deliveryArea && !cfg.deliveryMinOrder && !cfg.pharmacyLicence && docs.length === 0) return '';
        return `<section class="card sec-side reveal" id="sec-delivery">
          <h2>${escapeHtml(secTitle)}</h2>
          ${cfg.deliveryArea ? `<p style="margin:0 0 8px"><strong>Delivery area:</strong> ${escapeHtml(cfg.deliveryArea)}</p>` : ''}
          ${cfg.deliveryMinOrder ? `<p class="caption" style="margin:0 0 8px">Free / Min order: ${escapeHtml(cfg.deliveryMinOrder)}</p>` : ''}
          ${isPharmacy && cfg.pharmacyLicence ? `<p class="caption" style="margin:0 0 8px"><strong>Drug Licence:</strong> ${escapeHtml(cfg.pharmacyLicence)}</p>` : ''}
          ${docs.slice(0, 3).map((df) => `<div class="row" style="margin-top:8px"><span class="caption">${escapeHtml(df.name)}</span><a class="btn btn-sm btn-secondary" href="/media/${escapeHtml(df.id)}?download=1">Download</a></div>`).join('')}
        </section>`;
      }
      case 'size_guide':
        if (!cfg.sizeGuideNote) return '';
        return `<section class="card sec-side reveal" id="sec-size-guide"><h2>${escapeHtml(secTitle)}</h2><p style="margin:0;white-space:pre-line">${escapeHtml(cfg.sizeGuideNote)}</p><div style="margin-top:10px"><a class="btn btn-sm btn-outline" href="${escapeHtml(sizeGuideUrl)}">Open Full Size Guide</a></div></section>`;
      case 'quote':
        if (tpl !== 'repair') return '';
        return `<section class="card sec-side reveal" id="quote">
          <h2>${escapeHtml(secTitle)}</h2>
          <p class="caption" style="margin:0 0 8px">Share your device and fault for a quick transparent quote.</p>
          <form class="lustre-enquiry-form" data-shop-id="${escapeHtml(opts.shop.id)}" data-shop-name="${escapeHtml(opts.shop.name)}" data-wa="${escapeHtml(waNum)}" data-type="quote">
            <input type="text" name="company_hp" style="display:none" tabindex="-1" autocomplete="off">
            <label for="rq-name">Your Name</label>
            <input id="rq-name" name="customer_name" type="text" required maxlength="80" placeholder="Your name">
            <label for="rq-phone">Mobile Number</label>
            <input id="rq-phone" name="phone" type="tel" required inputmode="tel" maxlength="16" placeholder="98300 11223">
            <label for="rq-device">Device / Model &amp; Issue</label>
            <textarea id="rq-device" name="note" rows="2" required placeholder="e.g. iPhone 13 cracked screen, battery drains fast"></textarea>
            <label style="display:flex;align-items:flex-start;gap:8px;font-weight:400;font-size:13px;margin-top:10px">
              <input type="checkbox" name="consent_granted" value="true" required style="width:18px;height:18px;margin-top:2px;flex:0 0 auto">
              <span>I consent to receive my repair quote via call or WhatsApp.</span>
            </label>
            <div class="enq-status caption" aria-live="polite" style="margin-top:8px"></div>
            <div style="margin-top:12px"><button type="submit" class="btn btn-wa">Request Quote</button></div>
          </form>
        </section>`;
      case 'downloads': {
        const docs = visibleMedia.filter((mf) => mf.source_type !== 'youtube' && (mf.kind === 'document' || mf.is_downloadable || mf.section === 'downloads'));
        if (docs.length === 0) return '';
        return `<section class="card sec-side reveal" id="sec-downloads"><h2>${escapeHtml(secTitle)}</h2>${docs.map((df) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(df.name)}</strong><a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a></div>`).join('')}</section>`;
      }
      case 'testimonials':
      case 'reviews': {
        const manualList = isTuition
          ? cfg.testimonials.filter((t) => t.consentConfirmed)
          : cfg.testimonials;
        const reviewCards = approvedReviews.map((rv) => ({
          author: rv.reviewer_name,
          quote: rv.comment,
          rating: rv.rating,
          date: rv.review_date,
        }));
        const allCards = [
          ...reviewCards,
          ...manualList.map((tm) => ({ author: tm.author, quote: tm.quote, rating: tm.rating, date: undefined })),
        ];
        if (!googleReviewUrl && allCards.length === 0) {
          return `<section class="card sec-full reveal" id="sec-reviews">
            <div class="row"><h2>${escapeHtml(secTitle || m.reviewsTitle)}</h2><a class="btn btn-sm btn-outline" href="${escapeHtml(rateUrl)}">Rate Us</a></div>
            <p class="muted" style="margin:0">Be the first verified customer to review ${escapeHtml(opts.shop.name)}.</p>
          </section>`;
        }
        return `<section class="card sec-full reveal" id="sec-reviews">
          <div class="row" style="flex-wrap:wrap;margin-bottom:12px">
            <div>
              <h2 style="margin:0">${escapeHtml(secTitle || m.reviewsTitle)}</h2>
              ${ratingAvg !== null && ratingCount > 0 ? `<div class="caption">&#9733; ${ratingAvg} average from ${ratingCount} verified Lustre reviews</div>` : ''}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-sm btn-secondary" href="${escapeHtml(rateUrl)}">Leave a Review</a>
              ${googleReviewUrl ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(googleReviewUrl)}" target="_blank" rel="noopener noreferrer">Review us on Google</a>` : ''}
            </div>
          </div>
          ${allCards.length > 0 ? `<div class="cards-2up">${allCards.map((tm) => `<blockquote class="subcard" style="margin:0"><div class="caption">${'&#9733;'.repeat(Math.min(5, Math.max(1, tm.rating)))}</div><p style="margin:6px 0">&ldquo;${escapeHtml(tm.quote || 'Great experience!')}&rdquo;</p><footer style="text-align:left;margin-top:6px">&mdash; <strong>${escapeHtml(tm.author)}</strong>${tm.date ? ` <span class="caption">${escapeHtml(tm.date.slice(0, 10))}</span>` : ''}</footer></blockquote>`).join('')}</div>` : ''}
        </section>`;
      }
      case 'gallery': {
        const imgs = opts.website.gallery.map(safeExternalUrl).filter(Boolean).slice(0, 8) as string[];
        const driveImgs = visibleMedia.filter(
          (mf) => mf.kind === 'image' && mf.section !== 'hero' && mf.section !== 'logo' && mf.source_type !== 'youtube',
        );
        const tiles = [
          ...driveImgs.map((mf) => ({ src: `/media/${encodeURIComponent(mf.id)}`, alt: mf.alt_text || mf.name || opts.shop.name })),
          ...(!isTuition || cfg.tuitionConsentConfirmed ? imgs.map((u) => ({ src: u, alt: opts.shop.name })) : []),
        ].slice(0, 12);

        const baPairs = cfg.beforeAfter.slice(0, 4);
        if (tiles.length === 0 && baPairs.length === 0) return '';

        const baHtml = baPairs
          .map((pair, idx) => {
            const bSrc = pair.beforeMediaId ? `/media/${encodeURIComponent(pair.beforeMediaId)}` : safeAssetUrl(pair.beforeUrl);
            const aSrc = pair.afterMediaId ? `/media/${encodeURIComponent(pair.afterMediaId)}` : safeAssetUrl(pair.afterUrl);
            if (!bSrc || !aSrc) return '';
            return `<div class="ba-card">
              ${pair.label ? `<div class="caption" style="margin-bottom:6px;font-weight:600">${escapeHtml(pair.label)}</div>` : ''}
              <div class="ba-frame" data-ba-idx="${idx}">
                <img loading="lazy" class="ba-img" src="${escapeHtml(aSrc)}" alt="${escapeHtml(pair.label || 'After')}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'">
                <div class="ba-before-wrap" style="width:50%"><img loading="lazy" class="ba-img" src="${escapeHtml(bSrc)}" alt="${escapeHtml(pair.label || 'Before')}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'"></div>
                <input type="range" min="10" max="90" value="50" class="ba-range" aria-label="Before and after comparison">
              </div>
            </div>`;
          })
          .filter(Boolean)
          .join('');

        return `<section class="card sec-full reveal" id="sec-gallery">
          <h2>${escapeHtml(secTitle)}</h2>
          ${baHtml ? `<div class="cards-2up" style="margin-bottom:14px">${baHtml}</div>` : ''}
          ${tiles.length > 0 ? `<div class="media-grid">${tiles.map((t) => `<button type="button" class="media-zoom-btn" data-zoom-src="${escapeHtml(t.src)}" data-zoom-alt="${escapeHtml(t.alt)}"><img loading="lazy" class="media-tile" src="${escapeHtml(t.src)}" alt="${escapeHtml(t.alt)}" onerror="this.onerror=null;this.src='${NEUTRAL_MEDIA_PLACEHOLDER}'"></button>`).join('')}</div>` : ''}
        </section>`;
      }
      case 'about':
        if (!opts.shop.description && !cfg.policiesText) return '';
        return `<section class="card sec-half reveal" id="sec-about">
          <h2>${escapeHtml(secTitle.toLowerCase() === 'about' ? 'About Us' : secTitle)}</h2>
          ${opts.shop.description ? `<p style="margin:0">${escapeHtml(opts.shop.description)}</p>` : ''}
          ${cfg.policiesText ? `<div class="subcard" style="margin-top:12px"><strong>Policies</strong><p class="caption" style="margin:4px 0 0;white-space:pre-line">${escapeHtml(cfg.policiesText)}</p></div>` : ''}
        </section>`;
      case 'hours':
        if (!showAddress && !showHours) return '';
        return `<section class="card sec-side reveal" id="sec-hours">
          <div class="row" style="margin-bottom:8px">
            <h2 style="margin:0">${escapeHtml(secTitle.toLowerCase() === 'hours' ? m.hoursLocationTitle : (secTitle || m.hoursLocationTitle))}</h2>
            ${opts.openNow === true ? '<span class="pill pill-success">Open now</span>' : ''}
          </div>
          ${showAddress ? `<p style="margin-top:0">${escapeHtml(addressString)}</p>` : ''}
          ${showHours ? Object.entries(opts.shop.hours).map(([d, h]) => `<div class="row" style="font-size:14px;padding:3px 0"><span style="text-transform:uppercase">${escapeHtml(d)}</span><span>${escapeHtml(h)}</span></div>`).join('') : ''}
          ${showAddress ? `<div style="margin-top:12px"><a class="btn btn-outline btn-sm" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.openMaps)}</a></div>` : ''}
        </section>`;
      case 'rewards':
        return renderLoyaltySection(secTitle);
      case 'faq':
        if (cfg.faq.length === 0) return '';
        return `<section class="card sec-half reveal" id="sec-faq"><h2>${escapeHtml(secTitle || 'FAQ')}</h2>${cfg.faq.map((f) => `<details class="faq-item"><summary>${escapeHtml(f.question)}</summary><p>${escapeHtml(f.answer)}</p></details>`).join('')}</section>`;
      case 'contact':
        if (!showPhone && !waLink && !socialLinksHtml) return '';
        return `<section class="card sec-half reveal" id="sec-contact">
          <h2>${escapeHtml(secTitle.toLowerCase() === 'contact' ? 'Contact & Social' : secTitle)}</h2>
          ${showPhone ? `<p style="margin:0 0 10px">Phone: <a href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(opts.shop.phone)}</a></p>` : ''}
          ${waLink ? `<a class="btn btn-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${escapeHtml(m.sayHiWhatsapp)}</a>` : ''}
          ${socialLinksHtml ? `<div class="social-row">${socialLinksHtml}</div>` : ''}
        </section>`;
      default:
        return '';
    }
  };

  let sectionEntries = cfg.sections.filter((s) => s.enabled && s.id !== 'hero');
  if (focus === 'gallery') {
    sectionEntries = sectionEntries.sort((a, b) => (a.id === 'gallery' ? -1 : b.id === 'gallery' ? 1 : 0));
  } else if (focus === 'about') {
    sectionEntries = sectionEntries.sort((a, b) => (a.id === 'about' ? -1 : b.id === 'about' ? 1 : 0));
  } else if (focus === 'reviews') {
    sectionEntries = sectionEntries.sort((a, b) => (a.id === 'reviews' || a.id === 'testimonials' ? -1 : b.id === 'reviews' || b.id === 'testimonials' ? 1 : 0));
  } else if (focus === 'contact') {
    sectionEntries = sectionEntries.sort((a, b) => (a.id === 'contact' || a.id === 'hours' ? -1 : b.id === 'contact' || b.id === 'hours' ? 1 : 0));
  }

  const renderedSections = sectionEntries
    .map((s) => renderSection(s.id, s.title, s.type, s.variant))
    .filter(Boolean);

  if (isPharmacy && !sectionEntries.some((s) => s.id === 'disclaimer')) {
    renderedSections.unshift(renderPharmacyCompliance());
  }

  const enquiryHtml = renderEnquirySection();

  const hasCustomVideo = cfg.sections.some(
    (s) => s.enabled && s.type === 'custom' && customById.get(s.id)?.kind === 'video',
  );
  const videoMedia = !hasCustomVideo
    ? visibleMedia.filter((mf) => mf.kind === 'video' && mf.section !== 'hero')
    : [];
  const videoHtml =
    videoMedia.length > 0
      ? `<section class="card sec-half reveal"><h2>Videos</h2>${videoMedia
          .map((vf) => {
            const embed =
              vf.source_type === 'youtube'
                ? parseYoutubeEmbedUrl(vf.external_url)
                : vf.drive_file_id
                  ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview`
                  : null;
            if (!embed) return '';
            return `<div style="margin-bottom:12px"><div class="video-ratio"><iframe loading="lazy" src="${escapeHtml(embed)}" title="${escapeHtml(vf.alt_text || vf.name)}" allowfullscreen></iframe></div><p class="caption">${escapeHtml(vf.name)}</p></div>`;
          })
          .join('')}</section>`
      : '';

  const hasDownloadsSec = cfg.sections.some(
    (s) =>
      s.enabled &&
      (s.id === 'downloads' ||
        s.id === 'delivery' ||
        (s.type === 'custom' && customById.get(s.id)?.kind === 'downloads')),
  );
  const extraDownloads = !hasDownloadsSec
    ? visibleMedia.filter(
        (mf) =>
          mf.source_type !== 'youtube' &&
          (mf.is_downloadable ||
            mf.section === 'downloads' ||
            (mf.kind === 'document' && mf.section === 'menu')),
      )
    : [];
  const downloadsHtml =
    extraDownloads.length > 0
      ? `<section class="card sec-half reveal"><h2>Menus &amp; Downloads</h2>${extraDownloads.map((df) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${escapeHtml(df.name)}</strong><a class="btn btn-sm btn-outline" href="/media/${escapeHtml(df.id)}?download=1" rel="noopener noreferrer">Download</a></div>`).join('')}</section>`
      : '';

  const floatingWa =
    cfg.contact.showWhatsAppButton && waLink
      ? `<a class="fab-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer" aria-label="Chat on WhatsApp">${svgIcon('whatsapp')} <span>${escapeHtml(isPharmacy ? 'Chat on WhatsApp' : 'WhatsApp')}</span></a>`
      : '';

  const mobileBar = `<div class="mobile-sticky-bar" role="region" aria-label="Quick actions">
    ${showPhone ? `<a class="msb-btn" href="tel:${escapeHtml(opts.shop.phone)}">${svgIcon('phone')}<span>Call</span></a>` : ''}
    ${waLink ? `<a class="msb-btn msb-wa" href="${escapeHtml(waLink)}" rel="noopener noreferrer">${svgIcon('whatsapp')}<span>${escapeHtml(isPharmacy ? 'OTC Chat' : 'WhatsApp')}</span></a>` : ''}
    ${showAddress ? `<a class="msb-btn" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">${svgIcon('map')}<span>Directions</span></a>` : ''}
    <a class="msb-btn msb-primary" href="${escapeHtml(itemsPageUrl || joinUrl)}"><span>${escapeHtml(tplSpec.itemsLabel[opts.lang] || 'Rewards')}</span></a>
  </div>`;

  const fssaiNote =
    isFood && opts.shop.settings?.fssai
      ? `<p class="caption">FSSAI Lic. No. ${escapeHtml(opts.shop.settings.fssai)}</p>`
      : '';
  const pharmacyFooter = isPharmacy
    ? `<p class="caption">OTC Info Only · Does not provide medical advice${cfg.pharmacyLicence ? ` · Drug Lic. ${escapeHtml(cfg.pharmacyLicence)}` : ''}${cfg.pharmacistName ? ` · Pharmacist: ${escapeHtml(cfg.pharmacistName)}` : ''}</p>`
    : '';
  const repairFooterCall =
    isRepair && showPhone
      ? `<p class="caption">Quick Support: <a href="tel:${escapeHtml(opts.shop.phone)}">${escapeHtml(opts.shop.phone)}</a></p>`
      : '';

  const shellClasses = [
    'shop-shell',
    `tpl-${tpl}`,
    `style-${cfg.theme.stylePreset}`,
    `font-${cfg.theme.fontPairing}`,
    `btnstyle-${cfg.theme.buttonStyle}`,
    cfg.theme.darkMode ? 'theme-dark' : 'theme-light',
  ].join(' ');

  const bodyClass = cfg.theme.darkMode
    ? 'shop-page-dark'
    : cfg.theme.stylePreset === 'bold'
      ? 'shop-page-bold'
      : cfg.theme.stylePreset === 'clean'
        ? 'shop-page-clean'
        : '';

  const clientScript = `<script>
(function(){
  var nav=document.getElementById('lustre-nav');
  if(nav){window.addEventListener('scroll',function(){nav.classList.toggle('compact',window.scrollY>36);},{passive:true});}
  var mb=document.getElementById('lustre-menu-btn'),dr=document.getElementById('lustre-drawer');
  if(mb&&dr){mb.addEventListener('click',function(){var open=dr.hidden;dr.hidden=!open;mb.setAttribute('aria-expanded',String(open));});}
  document.querySelectorAll('[data-cat-filter]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var parent=btn.closest('section');if(!parent)return;
      parent.querySelectorAll('[data-cat-filter]').forEach(function(b){b.classList.remove('active');});
      btn.classList.add('active');
      var f=btn.getAttribute('data-cat-filter');
      parent.querySelectorAll('[data-cat-id]').forEach(function(blk){
        blk.style.display=(f==='all'||blk.getAttribute('data-cat-id')===f)?'':'none';
      });
    });
  });
  document.querySelectorAll('[data-day-filter]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var parent=btn.closest('section');if(!parent)return;
      parent.querySelectorAll('[data-day-filter]').forEach(function(b){b.classList.remove('active');});
      btn.classList.add('active');
      var d=btn.getAttribute('data-day-filter');
      parent.querySelectorAll('[data-slot-day]').forEach(function(tr){
        tr.style.display=(d==='all'||tr.getAttribute('data-slot-day')===d)?'':'none';
      });
    });
  });
  document.querySelectorAll('[data-bill-mode]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var parent=btn.closest('section');if(!parent)return;
      var mode=btn.getAttribute('data-bill-mode');
      parent.querySelectorAll('[data-bill-mode]').forEach(function(b){b.className=b===btn?'pill pill-primary active':'pill pill-neutral';});
      parent.querySelectorAll('[data-monthly]').forEach(function(el){
        el.innerHTML=mode==='annual'?(el.getAttribute('data-annual')||el.innerHTML):(el.getAttribute('data-monthly')||el.innerHTML);
      });
    });
  });
  document.querySelectorAll('.ba-range').forEach(function(inp){
    inp.addEventListener('input',function(){
      var frame=inp.closest('.ba-frame');if(!frame)return;
      var wrap=frame.querySelector('.ba-before-wrap');if(wrap)wrap.style.width=inp.value+'%';
    });
  });
  var basket={};
  document.querySelectorAll('.grocery-qty').forEach(function(row){
    var name=row.getAttribute('data-item-name'),price=Number(row.getAttribute('data-item-price')||0),valEl=row.querySelector('.qty-val');
    row.querySelectorAll('.qty-btn').forEach(function(b){
      b.addEventListener('click',function(){
        var cur=(basket[name]?basket[name].q:0)+Number(b.getAttribute('data-qty-delta')||0);
        if(cur<=0){delete basket[name];cur=0;}else{basket[name]={q:cur,p:price};}
        if(valEl)valEl.textContent=String(cur);
        var bar=document.getElementById('grocery-basket');if(!bar)return;
        var keys=Object.keys(basket),tot=0,cnt=0;
        keys.forEach(function(k){cnt+=basket[k].q;tot+=basket[k].q*basket[k].p;});
        bar.hidden=cnt===0;
        var sum=document.getElementById('grocery-summary');if(sum)sum.textContent=cnt+' items · ₹'+tot;
        var waBtn=document.getElementById('grocery-wa-btn');
        if(waBtn&&cnt>0){
          var lines=keys.map(function(k){return basket[k].q+'x '+k;});
          waBtn.href='https://wa.me/'+bar.getAttribute('data-wa')+'?text='+encodeURIComponent('Hi '+bar.getAttribute('data-shop')+', Order:\\n'+lines.join('\\n')+'\\nTotal: ₹'+tot);
        }
      });
    });
  });
  var dlg=document.getElementById('lustre-lightbox');
  document.querySelectorAll('[data-zoom-src]').forEach(function(btn){
    btn.addEventListener('click',function(){
      if(!dlg)return;
      var img=dlg.querySelector('img'),cap=dlg.querySelector('figcaption');
      if(img){img.src=btn.getAttribute('data-zoom-src')||'';img.alt=btn.getAttribute('data-zoom-alt')||'';}
      if(cap){cap.textContent=btn.getAttribute('data-zoom-alt')||'';}
      if(dlg.showModal)dlg.showModal();
    });
  });
  document.querySelectorAll('.lustre-enquiry-form').forEach(function(form){
    form.addEventListener('submit',function(ev){
      ev.preventDefault();
      var st=form.querySelector('.enq-status'),btn=form.querySelector('button[type="submit"]');
      if(btn)btn.disabled=true;if(st)st.textContent='Sending...';
      var fd=new FormData(form);
      var payload={shop_id:form.getAttribute('data-shop-id'),enquiry_type:form.getAttribute('data-type')||'enquiry',customer_name:fd.get('customer_name'),phone:fd.get('phone'),consent_granted:fd.get('consent_granted')==='true',company_hp:fd.get('company_hp')||'',details:{note:fd.get('note')||''}};
      fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d};});}).then(function(res){
        if(res.ok){if(st)st.textContent='Request received! The shop will reply shortly.';form.reset();}
        else{if(st)st.textContent=res.d.error||'Could not send. Try WhatsApp.';}
      }).catch(function(){
        var wa=form.getAttribute('data-wa');
        if(wa){window.open('https://wa.me/'+wa+'?text='+encodeURIComponent('Hi '+form.getAttribute('data-shop-name')+', '+String(fd.get('note')||'Enquiry')),'_blank','noopener');}
        if(st)st.textContent='Opened WhatsApp to complete your request.';
      }).finally(function(){if(btn)btn.disabled=false;});
    });
  });
  if('IntersectionObserver'in window&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target);}});},{threshold:0.08});
    document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});
  }else{document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in-view');});}
})();
</script>`;

  return {
    seoTitle,
    seoDesc,
    accentColor: cfg.theme.accentColor,
    faviconUrl,
    headExtra,
    bodyClass,
    wrapClass: 'wrap wrap-wide',
    footerExtra: [fssaiNote, pharmacyFooter, repairFooterCall].filter(Boolean).join(''),
    html: `<div class="${escapeHtml(shellClasses)}">
      ${announcementHtml}
      ${stickyNavbar}
      ${renderHero()}
      ${trustStripHtml}
      <div class="shop-sections-grid">
        ${renderedSections.join('\n')}
        ${enquiryHtml}
        ${videoHtml}
        ${downloadsHtml}
      </div>
      ${floatingWa}
      ${mobileBar}
      <dialog id="lustre-lightbox" class="lustre-lightbox" aria-label="Image preview">
        <figure style="margin:0">
          <img src="" alt="" style="max-height:78vh;width:auto;max-width:100%;border-radius:12px;display:block">
          <figcaption class="caption" style="color:#fff;margin-top:8px;text-align:center"></figcaption>
        </figure>
        <button type="button" class="btn btn-sm" style="margin-top:10px" onclick="this.closest('dialog').close()">Close</button>
      </dialog>
      ${clientScript}
    </div>`,
  };
}
