import { escapeHtml, safeExternalUrl } from './html.ts';
import { getShopHandle } from './public_id.ts';
import type { PublicItem, PublicItemGroup, PublicShop, PublicWebsite } from './render_public.ts';

function isValidHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const safe = safeExternalUrl(raw.trim());
  return safe ?? '';
}

function cleanStr(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

const DEFAULT_HERO_SVG = `<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dish illustration" style="width:100%;height:100%;display:block">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="48%" r="50%">
      <stop offset="0%" stop-color="#fff4e8"/>
      <stop offset="100%" stop-color="#f3dfc9"/>
    </radialGradient>
  </defs>
  <rect width="360" height="360" fill="url(#bgGlow)"/>
  <circle cx="180" cy="180" r="126" fill="#ffffff" stroke="#ebd4bc" stroke-width="5"/>
  <circle cx="180" cy="180" r="96" fill="#fffaf3" stroke="#f0dcc6" stroke-width="2"/>
  <circle cx="155" cy="164" r="34" fill="#d95f3b" opacity="0.9"/>
  <circle cx="204" cy="172" r="28" fill="#e59a38" opacity="0.88"/>
  <circle cx="176" cy="208" r="24" fill="#4f7a4e" opacity="0.88"/>
  <ellipse cx="180" cy="148" rx="18" ry="8" fill="#fff7ec" opacity="0.85"/>
  <path d="M118 228 Q180 258 242 228" fill="none" stroke="#c8432f" stroke-width="4" stroke-linecap="round" opacity="0.35"/>
</svg>`;

/**
 * Original, minimal, mobile-first restaurant & café website renderer.
 * Shows ONLY what the owner enabled and entered — zero invented stats,
 * ratings, reviews, chef bios, countdowns, offers, or sample copy.
 */
export function renderRestaurantSimpleWebsite(opts: {
  shop: PublicShop;
  website: PublicWebsite;
  groups: PublicItemGroup[];
  items: PublicItem[];
  baseUrl: string;
  tableLabel?: string | null;
  tableToken?: string | null;
  tableNotice?: string | null;
  orderingDisabled?: boolean;
}): string {
  const { shop, website } = opts;
  const orderingDisabled = opts.orderingDisabled === true;
  const handle = getShopHandle(shop);
  const rawLoyalty = ((shop as { loyalty_config?: Record<string, unknown> | null }).loyalty_config ?? {}) as Record<string, unknown>;
  const simpleFromShop = (rawLoyalty.websiteSimple && typeof rawLoyalty.websiteSimple === 'object')
    ? (rawLoyalty.websiteSimple as Record<string, unknown>)
    : null;
  const cfg = simpleFromShop ?? ((website.published_config ?? website.config ?? website.draft_config ?? {}) as Record<string, unknown>);
  const toggles = ((cfg.simpleToggles ?? {}) as Record<string, unknown>);
  const rawAccent = cleanStr(shop.settings?.accent);
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(rawAccent) ? rawAccent : '#C8432F';
  const menuUrl = `/${encodeURIComponent(handle)}/menu`;

  // Strictly require toggle ON AND a valid non-empty value
  const about = toggles.about === true ? cleanStr(cfg.simpleAbout || shop.description) : '';
  const hours = toggles.hours === true ? cleanStr(cfg.simpleHours) : '';
  const address = toggles.address === true ? cleanStr(cfg.simpleAddress || shop.address) : '';
  const mapsUrl = toggles.maps === true ? isValidHttpUrl(cfg.mapsUrl) : '';
  const phone = toggles.phone === true ? cleanStr(cfg.simplePhone || shop.phone) : '';
  const rawEmail = toggles.email === true ? cleanStr(cfg.email) : '';
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : '';
  const whatsappRaw = toggles.whatsapp === true ? cleanStr(cfg.simpleWhatsapp || shop.whatsapp_number) : '';
  const whatsappDigits = whatsappRaw.replace(/[^\d]/g, '');
  const instagramUrl = toggles.instagram === true ? isValidHttpUrl(cfg.instagramUrl) : '';
  const facebookUrl = toggles.facebook === true ? isValidHttpUrl(cfg.facebookUrl) : '';
  const otherSocialUrl = toggles.otherSocial === true ? isValidHttpUrl(cfg.otherSocialUrl) : '';

  const logoUrl = isValidHttpUrl(shop.logo_url);
  const heroPhotoUrl = isValidHttpUrl(cfg.heroPhotoUrl);
  const galleryList = toggles.photos === true && Array.isArray(cfg.simpleGallery)
    ? (cfg.simpleGallery as unknown[]).map(isValidHttpUrl).filter(Boolean)
    : [];

  const activeGroups = [...opts.groups]
    .filter((g) => g.active !== false)
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));
  const availableItems = opts.items
    .filter((it) => it.is_available !== false && it.available !== false)
    .sort((a, b) => (a.sort_order ?? a.sort ?? 0) - (b.sort_order ?? b.sort ?? 0));

  const countByGroup = new Map<string, number>();
  for (const it of availableItems) {
    const gid = it.category_id ?? it.group_id ?? '';
    countByGroup.set(gid, (countByGroup.get(gid) ?? 0) + 1);
  }
  const nonEmptyGroups = activeGroups.filter((g) => (countByGroup.get(g.id) ?? 0) > 0);

  const hasTopBar = Boolean(phone || address || instagramUrl || facebookUrl || otherSocialUrl);
  const hasContact = Boolean(phone || email || whatsappDigits || address || mapsUrl || hours);
  const waForOrders = (shop.whatsapp_number || shop.phone || '').replace(/[^\d]/g, '');

  const navLinks: string[] = ['<a href="#menu">Menu</a>'];
  if (about) navLinks.push('<a href="#about">About</a>');
  if (galleryList.length > 0) navLinks.push('<a href="#photos">Photos</a>');
  if (hours) navLinks.push('<a href="#hours">Hours</a>');
  if (hasContact) navLinks.push('<a href="#contact">Contact</a>');

  const foodCards = availableItems.map((it) => {
    const img = isValidHttpUrl(it.photo_url);
    const attrs = (it.attrs ?? {}) as Record<string, unknown>;
    const veg = cleanStr(attrs.veg);
    const variants = Array.isArray(attrs.variants)
      ? (attrs.variants as Array<{ label?: unknown; price?: unknown }>).filter(
          (v) => v && typeof v.label === 'string' && typeof v.price === 'number',
        )
      : [];
    const basePrice = variants.length > 0 ? Math.round(Number(variants[0].price)) : Math.round(Number(it.price) || 0);
    const rawPts = (it as { points_cost?: number | null }).points_cost ?? attrs.points_cost;
    const pts = typeof rawPts === 'number' && rawPts > 0 ? Math.trunc(rawPts) : 0;
    const gid = it.category_id ?? it.group_id ?? '';
    const grpName = activeGroups.find((g) => g.id === gid)?.name ?? '';

    return `<article class="dish-card" data-group="${escapeHtml(gid)}" data-veg="${veg === 'veg' ? '1' : '0'}" data-name="${escapeHtml(it.name.toLowerCase())}">
      ${img ? `<div class="dish-img-wrap"><img src="${escapeHtml(img)}" alt="${escapeHtml(it.name)}" width="84" height="84" loading="lazy" decoding="async"></div>` : ''}
      <div class="dish-body">
        <div class="dish-top">
          ${grpName ? `<span class="dish-cat">${escapeHtml(grpName)}</span>` : '<span></span>'}
          ${!orderingDisabled && pts > 0 ? `<span class="pts-pill">Free with ${pts} pts</span>` : ''}
        </div>
        <h3 class="dish-title">
          ${veg ? `<span class="diet-mark ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : 'veg'}" aria-label="${escapeHtml(veg)}"></span>` : ''}
          ${escapeHtml(it.name)}
        </h3>
        ${it.description ? `<p class="dish-desc">${escapeHtml(it.description)}</p>` : ''}
        ${variants.length > 0 ? `<div class="var-row">${variants
          .map(
            (v, idx) =>
              `<button type="button" class="var-btn${idx === 0 ? ' active' : ''}" data-item="${escapeHtml(it.id)}" data-label="${escapeHtml(String(v.label))}" data-price="${Math.round(Number(v.price))}">${escapeHtml(String(v.label))} · ₹${Math.round(Number(v.price))}</button>`,
          )
          .join('')}</div>` : ''}
        <div class="dish-foot">
          <span class="dish-price" id="dp-${escapeHtml(it.id)}">₹${basePrice}</span>
          ${orderingDisabled
            ? ''
            : `<div class="qty-ctl" data-id="${escapeHtml(it.id)}" data-name="${escapeHtml(it.name)}" data-price="${basePrice}" data-pts="${pts}" data-variant="${escapeHtml(variants[0]?.label ? String(variants[0].label) : '')}">
            <button type="button" class="q-dec" aria-label="Remove one">−</button>
            <span class="q-val">0</span>
            <button type="button" class="q-inc" aria-label="Add one">+</button>
          </div>`}
        </div>
      </div>
    </article>`;
  }).join('\n');

  const safeShopName = escapeHtml(shop.name);
  const initialLetter = escapeHtml((shop.name.trim()[0] ?? 'L').toUpperCase());
  const canonicalUrl = `${opts.baseUrl.replace(/\/+$/, '')}/${encodeURIComponent(handle)}`;
  const metaDesc = about
    ? about.slice(0, 155)
    : `${shop.name} — view the live menu, order on WhatsApp, and check rewards on Lustre.`;
  const ogImage = heroPhotoUrl || logoUrl || `${opts.baseUrl.replace(/\/+$/, '')}/images/hero-atmosphere.jpg`;
  const shopJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: shop.name,
    url: canonicalUrl,
    description: metaDesc,
    ...(logoUrl || heroPhotoUrl ? { image: heroPhotoUrl || logoUrl } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(address
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: address,
            ...(shop.city ? { addressLocality: shop.city } : {}),
            ...(shop.pincode ? { postalCode: shop.pincode } : {}),
            addressCountry: 'IN',
          },
        }
      : {}),
    hasMenu: `${opts.baseUrl.replace(/\/+$/, '')}${menuUrl}`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Lustre',
      url: 'https://connectlustre.pages.dev/',
    },
    publisher: {
      '@type': 'Organization',
      name: 'UNENDLESS Global',
      url: 'https://unendless.pages.dev',
    },
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<title>${safeShopName}</title>
<meta name="description" content="${escapeHtml(metaDesc)}">
<link rel="canonical" href="${escapeHtml(canonicalUrl)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Lustre">
<meta property="og:title" content="${safeShopName}">
<meta property="og:description" content="${escapeHtml(metaDesc)}">
<meta property="og:url" content="${escapeHtml(canonicalUrl)}">
<meta property="og:image" content="${escapeHtml(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeShopName}">
<meta name="twitter:description" content="${escapeHtml(metaDesc)}">
<script type="application/ld+json">${shopJsonLd}</script>
<style>
:root{--cream:#FFF8F1;--white:#FFFFFF;--ink:#1C1B1A;--muted:#665F58;--line:#ECE3D8;--accent:${escapeHtml(accent)};--dark:#1B1918;--dark-soft:#282523;--radius:16px;--pill:9999px;--shadow:0 10px 28px rgba(28,27,26,0.06)}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--ink);background:var(--white);line-height:1.55;-webkit-font-smoothing:antialiased}
h1,h2,h3,.serif{font-family:Georgia,'Times New Roman',serif;margin:0;letter-spacing:-0.015em}
a{color:inherit;text-decoration:none}
.wrap{max-width:1160px;margin:0 auto;padding:0 20px}
.topbar{background:var(--dark);color:#EDE7DF;font-size:13px}
.topbar .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 20px;flex-wrap:wrap}
.tb-group{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.tb-social a{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--dark-soft);font-size:12px;transition:background .2s}
.tb-social a:hover{background:var(--accent);color:#fff}
.nav{position:sticky;top:0;z-index:40;background:rgba(255,255,255,0.96);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:74px}
.brand{display:flex;align-items:center;gap:11px;min-width:0}
.brand-mark{width:40px;height:40px;border-radius:50%;object-fit:cover;background:var(--accent);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;flex-shrink:0}
.brand-name{font-size:21px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nav-links{display:flex;align-items:center;gap:24px;font-size:14.5px;font-weight:500;color:var(--muted)}
.nav-links a:hover{color:var(--accent)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 22px;border-radius:var(--pill);background:var(--accent);color:#fff;font-weight:600;font-size:14.5px;border:none;cursor:pointer;white-space:nowrap;transition:transform .18s,filter .18s}
.btn:hover{transform:translateY(-1px);filter:brightness(0.95)}
.btn-outline{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
.btn-outline:hover{border-color:var(--accent);color:var(--accent)}
.hero{background:var(--cream);padding:56px 0 64px;border-bottom:1px solid var(--line)}
.hero-grid{display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center}
.table-chip{display:inline-block;margin-bottom:16px;padding:7px 14px;border-radius:var(--pill);background:#fff;border:1.5px solid var(--accent);color:var(--accent);font-weight:700;font-size:13.5px}
.notice-chip{display:inline-block;margin-bottom:16px;padding:9px 14px;border-radius:12px;background:#fef3c7;color:#92400e;font-size:13.5px;font-weight:500}
.hero h1{font-size:clamp(34px,5vw,56px);line-height:1.08;margin-bottom:16px}
.hero p.lead{color:var(--muted);font-size:17px;max-width:520px;margin:0 0 26px}
.hero-cta{display:flex;gap:12px;flex-wrap:wrap}
.hero-visual{position:relative;max-width:400px;margin:0 auto;padding:14px;border-radius:50%;background:rgba(200,67,47,0.08)}
.hero-circle{width:100%;aspect-ratio:1/1;border-radius:50%;overflow:hidden;box-shadow:var(--shadow);background:#fff}
.hero-circle img{width:100%;height:100%;object-fit:cover;display:block}
section{padding:64px 0}
section.cream{background:var(--cream)}
.sec-head{text-align:center;max-width:600px;margin:0 auto 32px}
.sec-head h2{font-size:clamp(26px,3.6vw,38px)}
.sec-rule{width:46px;height:3px;background:var(--accent);margin:12px auto 0;border-radius:3px}
.cat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;margin-bottom:32px}
.cat-card{background:var(--white);border:1.5px solid var(--line);border-radius:var(--radius);padding:16px 12px;text-align:center;cursor:pointer;transition:border-color .2s,transform .2s;box-shadow:0 4px 14px rgba(0,0,0,0.03)}
.cat-card:hover,.cat-card.active{border-color:var(--accent);transform:translateY(-2px)}
.cat-card strong{display:block;font-size:15px}
.cat-card span{font-size:12.5px;color:var(--muted)}
.filter-row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:28px}
.pill-btn{padding:9px 18px;border-radius:var(--pill);border:1.5px solid var(--line);background:var(--white);color:var(--ink);font-weight:600;font-size:13.5px;cursor:pointer;transition:all .18s}
.pill-btn.active,.pill-btn:hover{background:var(--accent);border-color:var(--accent);color:#fff}
.menu-search{display:block;max-width:360px;width:100%;margin:0 auto 18px;padding:11px 16px;border-radius:var(--pill);border:1.5px solid var(--line);font-size:14.5px;background:var(--white)}
.dish-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.dish-card{background:var(--white);border-radius:var(--radius);border:1px solid var(--line);box-shadow:var(--shadow);overflow:hidden;display:flex;flex-direction:column;transition:transform .22s,box-shadow .22s}
.dish-card:hover{transform:translateY(-4px);box-shadow:0 16px 34px rgba(28,27,26,0.09)}
.dish-img-wrap{aspect-ratio:16/10;overflow:hidden;background:var(--cream)}
.dish-img-wrap img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}
.dish-card:hover .dish-img-wrap img{transform:scale(1.04)}
.dish-body{padding:16px;display:flex;flex-direction:column;flex:1}
.dish-top{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:18px;margin-bottom:6px}
.dish-cat{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--accent)}
.pts-pill{font-size:11px;font-weight:700;padding:3px 9px;border-radius:var(--pill);background:#fef3c7;color:#92400e}
.dish-title{font-size:18px;line-height:1.25;display:flex;align-items:center;gap:7px;margin-bottom:6px}
.diet-mark{width:11px;height:11px;border-radius:2px;border:1.5px solid #16a34a;background:#16a34a;display:inline-block;flex-shrink:0}
.diet-mark.nonveg{border-color:#b91c1c;background:#b91c1c}
.diet-mark.egg{border-color:#d97706;background:#d97706}
.dish-desc{margin:0 0 10px;color:var(--muted);font-size:13.5px}
.var-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.var-btn{padding:4px 10px;border-radius:var(--pill);border:1px solid var(--line);background:var(--cream);font-size:12px;font-weight:600;cursor:pointer}
.var-btn.active{background:var(--ink);color:#fff;border-color:var(--ink)}
.dish-foot{margin-top:auto;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.dish-price{font-family:Georgia,serif;font-size:20px;font-weight:700;color:var(--accent)}
.qty-ctl{display:inline-flex;align-items:center;gap:6px}
.qty-ctl button{width:34px;height:34px;border-radius:50%;border:1.5px solid var(--line);background:var(--white);font-size:18px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:all .15s}
.qty-ctl .q-inc{background:var(--accent);color:#fff;border-color:var(--accent)}
.q-val{min-width:18px;text-align:center;font-weight:700;font-size:14px}
.photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
.photo-grid img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--radius);display:block;border:1px solid var(--line)}
.info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.info-card{background:var(--white);border:1px solid var(--line);border-radius:var(--radius);padding:20px}
.info-card h3{font-size:18px;margin-bottom:6px}
.info-card p{margin:0;color:var(--muted);white-space:pre-line}
footer{background:var(--dark);color:#EAE3DA;padding:48px 0 32px}
.foot-grid{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:32px;padding-bottom:28px;border-bottom:1px solid rgba(255,255,255,0.1)}
footer h3{font-size:20px;margin-bottom:10px;color:#fff}
footer p,footer a{color:#BDB3A8;font-size:14px;display:block;margin:4px 0}
footer a:hover{color:#fff}
.foot-bottom{padding-top:18px;font-size:12.5px;color:#948B82;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}
.cart-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:50;display:none}
.modal-bd{position:fixed;inset:0;background:rgba(0,0,0,0.52);z-index:60;display:none;align-items:flex-end;justify-content:center;padding:12px}
.modal-bd.open{display:flex}
.modal{background:#fff;border-radius:20px;padding:20px;max-width:480px;width:100%;max-height:92vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,0.25)}
.modal label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}
.modal input,.modal textarea,.modal select{width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid var(--line);font-size:14.5px;font-family:inherit}
@media(max-width:960px){.hero-grid{grid-template-columns:1fr;text-align:center}.hero p.lead{margin-left:auto;margin-right:auto}.hero-cta{justify-content:center}.dish-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.nav-links{display:none}.foot-grid{grid-template-columns:1fr}}
@media(max-width:600px){.hero{padding:36px 0 44px}.dish-grid{grid-template-columns:1fr}.brand-name{font-size:18px}.nav .btn{padding:10px 16px;font-size:13.5px}}
</style>
</head>
<body>
${hasTopBar ? `<div class="topbar"><div class="wrap">
  <div class="tb-group">
    ${phone ? `<a href="tel:${escapeHtml(phone)}">☎ ${escapeHtml(phone)}</a>` : ''}
    ${address ? `<span>${escapeHtml(address)}</span>` : ''}
  </div>
  <div class="tb-group tb-social">
    ${instagramUrl ? `<a href="${escapeHtml(instagramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">IG</a>` : ''}
    ${facebookUrl ? `<a href="${escapeHtml(facebookUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook">FB</a>` : ''}
    ${otherSocialUrl ? `<a href="${escapeHtml(otherSocialUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Social">↗</a>` : ''}
  </div>
</div></div>` : ''}

<header class="nav"><div class="wrap">
  <a href="#top" class="brand">
    ${logoUrl ? `<img class="brand-mark" src="${escapeHtml(logoUrl)}" alt="${safeShopName}">` : `<span class="brand-mark">${initialLetter}</span>`}
    <span class="brand-name serif">${safeShopName}</span>
  </a>
  <nav class="nav-links" aria-label="Primary">${navLinks.join('')}</nav>
  <a href="#menu" class="btn">${orderingDisabled ? 'View menu' : 'Order menu'}</a>
</div></header>

<main id="top">
  <section class="hero"><div class="wrap hero-grid">
    <div>
      ${!orderingDisabled && opts.tableLabel ? `<div class="table-chip">You are ordering from ${escapeHtml(opts.tableLabel)}</div>` : ''}
      ${orderingDisabled
        ? `<div class="notice-chip">${escapeHtml(opts.tableNotice || 'Online ordering is currently unavailable. Menu is shown for viewing only.')}</div>`
        : (opts.tableNotice ? `<div class="notice-chip">${escapeHtml(opts.tableNotice)}</div>` : '')}
      <h1>${safeShopName}</h1>
      ${about ? `<p class="lead">${escapeHtml(about)}</p>` : ''}
      <div class="hero-cta">
        <a href="#menu" class="btn">View menu</a>
        ${mapsUrl ? `<a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Open in Google Maps</a>` : ''}
      </div>
    </div>
    <div class="hero-visual">
      <div class="hero-circle">
        ${heroPhotoUrl ? `<img src="${escapeHtml(heroPhotoUrl)}" alt="${safeShopName}">` : DEFAULT_HERO_SVG}
      </div>
    </div>
  </div></section>

  <section id="menu"><div class="wrap">
    <div class="sec-head">
      <h2>Menu</h2>
      <div class="sec-rule"></div>
    </div>
    ${nonEmptyGroups.length > 1 ? `<div class="cat-grid">${nonEmptyGroups
      .map(
        (g) =>
          `<button type="button" class="cat-card" data-grp="${escapeHtml(g.id)}"><strong>${escapeHtml(g.name)}</strong><span>${countByGroup.get(g.id) ?? 0} items</span></button>`,
      )
      .join('')}</div>` : ''}
    <input id="m-search" class="menu-search" type="search" placeholder="Search menu...">
    <div class="filter-row">
      <button type="button" class="pill-btn grp-btn active" data-grp="">All</button>
      <button type="button" class="pill-btn" id="veg-btn">Veg only</button>
      ${nonEmptyGroups.map((g) => `<button type="button" class="pill-btn grp-btn" data-grp="${escapeHtml(g.id)}">${escapeHtml(g.name)}</button>`).join('')}
    </div>
    ${availableItems.length === 0
      ? `<p style="text-align:center;color:var(--muted)">Menu items will appear here soon.</p>`
      : `<div class="dish-grid">${foodCards}</div>`}
  </div></section>

  ${about ? `<section id="about" class="cream"><div class="wrap" style="max-width:760px;text-align:center">
    <div class="sec-head"><h2>About</h2><div class="sec-rule"></div></div>
    <p style="font-size:17px;color:var(--muted);margin:0;white-space:pre-line">${escapeHtml(about)}</p>
  </div></section>` : ''}

  ${galleryList.length > 0 ? `<section id="photos"><div class="wrap">
    <div class="sec-head"><h2>Photos</h2><div class="sec-rule"></div></div>
    <div class="photo-grid">${galleryList.map((u) => `<img src="${escapeHtml(u)}" alt="${safeShopName}" loading="lazy" decoding="async">`).join('')}</div>
  </div></section>` : ''}

  ${hasContact ? `<section id="contact" class="cream"><div class="wrap">
    <div class="sec-head"><h2 id="hours">Visit &amp; Contact</h2><div class="sec-rule"></div></div>
    <div class="info-grid">
      ${hours ? `<div class="info-card"><h3>Opening hours</h3><p>${escapeHtml(hours)}</p></div>` : ''}
      ${address || mapsUrl ? `<div class="info-card"><h3>Address</h3>${address ? `<p>${escapeHtml(address)}</p>` : ''}${mapsUrl ? `<p style="margin-top:10px"><a class="btn btn-outline" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a></p>` : ''}</div>` : ''}
      ${phone || email || whatsappDigits ? `<div class="info-card"><h3>Contact</h3>${phone ? `<p><a href="tel:${escapeHtml(phone)}">${escapeHtml(phone)}</a></p>` : ''}${email ? `<p><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>` : ''}${whatsappDigits ? `<p style="margin-top:10px"><a class="btn" href="https://wa.me/${escapeHtml(whatsappDigits)}" target="_blank" rel="noopener noreferrer">WhatsApp</a></p>` : ''}</div>` : ''}
    </div>
  </div></section>` : ''}
</main>

<footer><div class="wrap">
  <div class="foot-grid">
    <div>
      <h3 class="serif">${safeShopName}</h3>
      ${address ? `<p>${escapeHtml(address)}</p>` : ''}
      ${hours ? `<p>${escapeHtml(hours)}</p>` : ''}
    </div>
    <div>
      <h3 style="font-size:15px">Links</h3>
      <a href="#menu">Menu</a>
      ${about ? '<a href="#about">About</a>' : ''}
      ${galleryList.length > 0 ? '<a href="#photos">Photos</a>' : ''}
      <a href="${escapeHtml(menuUrl)}">Full menu page</a>
      <a href="/privacy">Privacy</a>
    </div>
    <div>
      ${hasContact || instagramUrl || facebookUrl || otherSocialUrl ? `<h3 style="font-size:15px">Connect</h3>` : ''}
      ${phone ? `<a href="tel:${escapeHtml(phone)}">${escapeHtml(phone)}</a>` : ''}
      ${email ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>` : ''}
      ${whatsappDigits ? `<a href="https://wa.me/${escapeHtml(whatsappDigits)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}
      ${instagramUrl ? `<a href="${escapeHtml(instagramUrl)}" target="_blank" rel="noopener noreferrer">Instagram</a>` : ''}
      ${facebookUrl ? `<a href="${escapeHtml(facebookUrl)}" target="_blank" rel="noopener noreferrer">Facebook</a>` : ''}
      ${otherSocialUrl ? `<a href="${escapeHtml(otherSocialUrl)}" target="_blank" rel="noopener noreferrer">Social link</a>` : ''}
    </div>
  </div>
  <div class="foot-bottom">
    <span>${safeShopName}</span>
    <span>Powered by Lustre</span>
  </div>
</div></footer>

<div id="cart-bar" class="cart-bar">
  <button type="button" id="open-cart" class="btn">View basket · <span id="cb-cnt">0</span> · ₹<span id="cb-tot">0</span></button>
</div>

<div id="ord-modal" class="modal-bd" role="dialog" aria-modal="true" aria-label="Your order">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h2 class="serif" style="font-size:24px">Your order</h2>
      <button type="button" id="cls-modal" class="pill-btn" style="padding:5px 12px">✕</button>
    </div>
    <div id="ord-form">
      ${opts.tableLabel ? `<p class="table-chip" style="margin:10px 0 0">You are ordering from ${escapeHtml(opts.tableLabel)}</p>` : ''}
      <div id="cart-list" style="margin:10px 0"></div>
      <label for="o-name">Your name *</label>
      <input id="o-name" type="text" maxlength="60" placeholder="Enter your name" required autocomplete="name">
      <label for="o-phone">10-digit mobile number *</label>
      <input id="o-phone" type="tel" inputmode="numeric" maxlength="14" placeholder="9876543210" required autocomplete="tel">
      <p style="font-size:12px;color:var(--muted);margin:4px 0 0">Used only for this order and loyalty points. <a href="/privacy" target="_blank" rel="noopener" style="text-decoration:underline">Privacy policy</a></p>
      <label for="o-note">Note (optional)</label>
      <textarea id="o-note" rows="2" maxlength="200" placeholder="Less spicy, extra chutney..."></textarea>
      <div style="margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:12px">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span style="font-size:13px;font-weight:600">Birthday (optional)</span>
          <select id="o-bday-d" style="width:auto;padding:6px 8px"><option value="">Day</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select>
          <select id="o-bday-m" style="width:auto;padding:6px 8px"><option value="">Month</option>${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((mn, i) => `<option value="${i + 1}">${mn}</option>`).join('')}</select>
        </div>
        <label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin-top:6px;font-size:12.5px">
          <input id="o-bday-ok" type="checkbox" style="width:auto;margin-top:2px">
          <span>We give a treat on birthdays. May we note your birthday?</span>
        </label>
      </div>
      <label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin-top:10px;font-size:13px">
        <input id="o-optin" type="checkbox" style="width:auto;margin-top:2px">
        <span>Send me offers from ${safeShopName}</span>
      </label>
      <div style="position:absolute;left:-9999px" aria-hidden="true"><input id="o-hp" type="text" tabindex="-1" autocomplete="off"></div>
      <p id="o-err" style="color:#b91c1c;font-size:13px;display:none;margin:8px 0 0"></p>
      <button type="button" id="place-btn" class="btn" style="width:100%;margin-top:14px">Place order</button>
    </div>
    <div id="ord-done" style="display:none;text-align:center;padding:16px 0">
      <h3 class="serif" style="font-size:24px;margin-bottom:6px">Order sent to the shop</h3>
      <p id="done-meta" style="color:var(--muted);margin:0 0 14px"></p>
      ${waForOrders ? `<a id="wa-retry" class="btn" href="#" target="_blank" rel="noopener noreferrer" style="width:100%">Open WhatsApp</a>` : ''}
      <button type="button" id="done-close" class="pill-btn" style="margin-top:12px">Back to menu</button>
    </div>
  </div>
</div>

<script>(function(){
var shopId=${JSON.stringify(shop.id)},tableToken=${JSON.stringify(orderingDisabled ? '' : (opts.tableToken ?? ''))},orderingDisabled=${orderingDisabled ? 'true' : 'false'},cart={},grp="",veg=false,q="",idem="",busy=false;
try{var sn=localStorage.getItem("lustre_cust_name"),sp=localStorage.getItem("lustre_cust_phone");if(sn)document.getElementById("o-name").value=sn;if(sp)document.getElementById("o-phone").value=sp;}catch(_){}
function mkIdem(){return "ord-"+Date.now()+"-"+Math.random().toString(36).slice(2,10);}
function applyFilter(){
  document.querySelectorAll(".dish-card").forEach(function(el){
    var ok=true;
    if(grp&&el.dataset.group!==grp)ok=false;
    if(veg&&el.dataset.veg!=="1")ok=false;
    if(q&&el.dataset.name.indexOf(q)===-1)ok=false;
    el.style.display=ok?"flex":"none";
  });
}
function setGrp(g){
  grp=g;
  document.querySelectorAll(".grp-btn,.cat-card").forEach(function(b){b.classList.toggle("active",b.dataset.grp===g);});
  applyFilter();
}
document.querySelectorAll(".grp-btn,.cat-card").forEach(function(b){b.addEventListener("click",function(){setGrp(b.dataset.grp||"");if(b.classList.contains("cat-card"))document.getElementById("menu").scrollIntoView({behavior:"smooth"});});});
var vb=document.getElementById("veg-btn");if(vb)vb.addEventListener("click",function(){veg=!veg;vb.classList.toggle("active",veg);applyFilter();});
var si=document.getElementById("m-search");if(si)si.addEventListener("input",function(){q=this.value.trim().toLowerCase();applyFilter();});
document.querySelectorAll(".var-btn").forEach(function(b){
  b.addEventListener("click",function(){
    var id=b.dataset.item;
    document.querySelectorAll('.var-btn[data-item="'+id+'"]').forEach(function(x){x.classList.remove("active");});
    b.classList.add("active");
    var c=document.querySelector('.qty-ctl[data-id="'+id+'"]');if(c){c.dataset.variant=b.dataset.label;c.dataset.price=b.dataset.price;}
    var dp=document.getElementById("dp-"+id);if(dp)dp.textContent="\\u20B9"+b.dataset.price;
  });
});
function sync(){
  var cnt=0,tot=0;
  Object.keys(cart).forEach(function(k){var it=cart[k];if(it.qty>0){cnt+=it.qty;if(!it.usePoints)tot+=it.qty*it.price;}else delete cart[k];});
  var bar=document.getElementById("cart-bar");bar.style.display=cnt>0?"block":"none";
  document.getElementById("cb-cnt").textContent=String(cnt);document.getElementById("cb-tot").textContent=String(Math.round(tot));
}
document.querySelectorAll(".qty-ctl").forEach(function(c){
  var v=c.querySelector(".q-val");
  function ch(d){
    var k=c.dataset.id+"|"+(c.dataset.variant||"");
    var it=cart[k]||{id:c.dataset.id,name:c.dataset.name,variant:c.dataset.variant||"",price:Number(c.dataset.price||0),pts:Number(c.dataset.pts||0),usePoints:false,qty:0};
    it.qty=Math.max(0,it.qty+d);cart[k]=it;idem=mkIdem();v.textContent=String(it.qty);sync();
  }
  c.querySelector(".q-inc").addEventListener("click",function(){ch(1);});
  c.querySelector(".q-dec").addEventListener("click",function(){ch(-1);});
});
function drawCart(){
  var el=document.getElementById("cart-list");el.textContent="";
  Object.keys(cart).forEach(function(k){
    var it=cart[k];if(!it||it.qty<=0)return;
    var row=document.createElement("div");row.style.cssText="padding:6px 0;border-bottom:1px solid #ece3d8";
    var top=document.createElement("div");top.style.cssText="display:flex;justify-content:space-between";
    var l=document.createElement("span");l.textContent=it.qty+" \\u00D7 "+it.name+(it.variant?" ("+it.variant+")":"");
    var r=document.createElement("strong");r.textContent=it.usePoints?(it.pts*it.qty+" pts"):"\\u20B9"+Math.round(it.qty*it.price);
    top.appendChild(l);top.appendChild(r);row.appendChild(top);
    if(it.pts>0){
      var lb=document.createElement("label");lb.style.cssText="display:flex;gap:6px;align-items:center;font-weight:400;font-size:12.5px;color:#92400e;margin:4px 0 0";
      var cb=document.createElement("input");cb.type="checkbox";cb.style.width="auto";cb.checked=Boolean(it.usePoints);
      cb.addEventListener("change",function(){it.usePoints=cb.checked;idem=mkIdem();sync();drawCart();});
      lb.appendChild(cb);lb.appendChild(document.createTextNode("Use points ("+(it.pts*it.qty)+" pts)"));row.appendChild(lb);
    }
    el.appendChild(row);
  });
}
var md=document.getElementById("ord-modal");
document.getElementById("open-cart").addEventListener("click",function(){
  document.getElementById("ord-form").style.display="block";document.getElementById("ord-done").style.display="none";
  document.getElementById("o-err").style.display="none";if(!idem)idem=mkIdem();drawCart();md.classList.add("open");
});
document.getElementById("cls-modal").addEventListener("click",function(){md.classList.remove("open");});
document.getElementById("done-close").addEventListener("click",function(){md.classList.remove("open");});
document.getElementById("place-btn").addEventListener("click",function(){
  if(busy||orderingDisabled)return;
  var err=document.getElementById("o-err");function bad(m){err.textContent=m;err.style.display="block";}
  var nm=document.getElementById("o-name").value.trim();
  var ph=document.getElementById("o-phone").value.replace(/\\D/g,"");
  if(ph.length===12&&ph.indexOf("91")===0)ph=ph.slice(2);
  if(ph.length===11&&ph.indexOf("0")===0)ph=ph.slice(1);
  if(!nm){bad("Please enter your name.");return;}
  if(!/^[6-9]\\d{9}$/.test(ph)){bad("Enter a valid 10-digit mobile number.");return;}
  var items=[];Object.keys(cart).forEach(function(k){var it=cart[k];if(it&&it.qty>0)items.push({menu_item_id:it.id,variant:it.variant||"",qty:it.qty,use_points:Boolean(it.usePoints)});});
  if(!items.length){bad("Your basket is empty.");return;}
  var bd=Number(document.getElementById("o-bday-d").value||0),bm=Number(document.getElementById("o-bday-m").value||0),bc=document.getElementById("o-bday-ok").checked;
  try{localStorage.setItem("lustre_cust_name",nm);localStorage.setItem("lustre_cust_phone",ph);}catch(_){}
  busy=true;var btn=document.getElementById("place-btn");btn.disabled=true;btn.textContent="Saving...";err.style.display="none";
  fetch("/api/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    shop_id:shopId,table_token:tableToken||null,customer_name:nm,phone:ph,
    note:document.getElementById("o-note").value.trim(),
    marketing_opt_in:document.getElementById("o-optin").checked,
    company_hp:document.getElementById("o-hp").value.trim(),
    birthday_day:bc&&bd>0?bd:null,birthday_month:bc&&bm>0?bm:null,birthday_consent:bc&&bd>0&&bm>0,
    idempotency_key:idem,items:items
  })}).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});})
  .then(function(res){
    if(!res.ok||!res.d||!res.d.ok){bad((res.d&&res.d.error)||"Could not save order.");return;}
    var d=res.d;
    document.getElementById("ord-form").style.display="none";document.getElementById("ord-done").style.display="block";
    document.getElementById("done-meta").textContent="Order "+d.order_number+(d.table_label?" \\u00B7 "+d.table_label:"")+" \\u00B7 \\u20B9"+d.total_inr;
    var wr=document.getElementById("wa-retry");if(wr&&d.whatsapp_url){wr.href=d.whatsapp_url;try{window.open(d.whatsapp_url,"_blank","noopener");}catch(_){}}
    cart={};document.querySelectorAll(".q-val").forEach(function(q){q.textContent="0";});sync();idem="";
  }).catch(function(){bad("Network error. Tap Place order again — duplicates are prevented.");})
  .finally(function(){busy=false;btn.disabled=false;btn.textContent="Place order";});
});
})();</script>
</body></html>`;
}
