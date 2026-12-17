export const VALID_BUSINESS_TEMPLATES = new Set([
  'restaurant',
  'cafe',
  'salon',
  'gym',
  'grocery',
  'boutique',
  'repair',
  'tuition',
  'pharmacy',
  'other',
]);

export const COLOR_PRESET_HEX = {
  terracotta: '#C44536',
  emerald: '#0B6B5D',
  midnight: '#1E293B',
  rose: '#9F1239',
  indigo: '#3730A3',
  amber: '#B45309',
};

function capString(raw, maxLen, fallback = '') {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function sanitizeBool(raw, fallback = false) {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const v = raw.trim().toLowerCase();
    if (v === 'true' || v === '1' || v === 'yes') return true;
    if (v === 'false' || v === '0' || v === 'no') return false;
  }
  if (typeof raw === 'number') return raw !== 0;
  return fallback;
}

export function sanitizeHexColor(raw, fallback = '#0B6B5D') {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9A-Fa-f]{6}$/.test(s) ? s.toUpperCase() : fallback;
}

export function sanitizeSafeUrl(raw) {
  const s = capString(raw, 512);
  if (!s) return '';
  if (s.startsWith('/media/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return '';
}

export function defaultSectionsFor(businessType) {
  switch (businessType) {
    case 'restaurant':
      return [
        { id: 'hero', title: 'Hero Banner', enabled: true, type: 'builtin' },
        { id: 'specials', title: "Today's Specials", enabled: true, type: 'builtin' },
        { id: 'items', title: 'Menu', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Photo Gallery', enabled: true, type: 'builtin' },
        { id: 'about', title: 'Our Story', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Loyalty Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Guest Reviews', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Order & Contact', enabled: true, type: 'builtin' },
      ];
    case 'cafe':
      return [
        { id: 'hero', title: 'Hero Banner', enabled: true, type: 'builtin' },
        { id: 'specials', title: 'Fresh Today', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Café Menu', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Café Gallery', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Our Café', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Café Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Guest Reviews', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Visit & Order', enabled: true, type: 'builtin' },
      ];
    case 'salon':
      return [
        { id: 'hero', title: 'Hero Banner', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Services & Prices', enabled: true, type: 'builtin' },
        { id: 'packages', title: 'Packages & Offers', enabled: true, type: 'builtin' },
        { id: 'team', title: 'Stylists & Experts', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Before & After Gallery', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Salon', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Salon Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Client Reviews', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Book Appointment', enabled: true, type: 'builtin' },
      ];
    case 'gym':
      return [
        { id: 'hero', title: 'Hero & Free Trial', enabled: true, type: 'builtin' },
        { id: 'packages', title: 'Membership Tiers', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Plans & Offerings', enabled: true, type: 'builtin' },
        { id: 'timetable', title: 'Class Timetable', enabled: true, type: 'builtin' },
        { id: 'team', title: 'Trainers & Coaches', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Facility Gallery', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Studio', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Member Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Member Stories', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Join or Enquire', enabled: true, type: 'builtin' },
      ];
    case 'grocery':
      return [
        { id: 'hero', title: 'Hero & Quick Info', enabled: true, type: 'builtin' },
        { id: 'delivery', title: 'Delivery Area & Flyer', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Product Categories', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Store', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Loyalty Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Customer Reviews', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Order on WhatsApp', enabled: true, type: 'builtin' },
      ];
    case 'boutique':
      return [
        { id: 'hero', title: 'Lookbook Hero', enabled: true, type: 'builtin' },
        { id: 'specials', title: 'New Arrivals & Offers', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Collections', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Lookbook Gallery', enabled: true, type: 'builtin' },
        { id: 'size_guide', title: 'Size & Fit Info', enabled: true, type: 'builtin' },
        { id: 'about', title: 'Our Craft', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Store Hours', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Boutique Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Client Notes', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Enquire on WhatsApp', enabled: true, type: 'builtin' },
      ];
    case 'repair':
      return [
        { id: 'hero', title: 'Hero & Quote CTA', enabled: true, type: 'builtin' },
        { id: 'warranty', title: 'Brands & Warranty', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Repair Services', enabled: true, type: 'builtin' },
        { id: 'quote', title: 'Request a Quote', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Workshop Gallery', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Workshop', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Customer Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Customer Reviews', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Contact & Map', enabled: true, type: 'builtin' },
      ];
    case 'tuition':
      return [
        { id: 'hero', title: 'Hero & Demo Class', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Courses & Batches', enabled: true, type: 'builtin' },
        { id: 'timetable', title: 'Batch Timetable', enabled: true, type: 'builtin' },
        { id: 'team', title: 'Faculty & Teachers', enabled: true, type: 'builtin' },
        { id: 'downloads', title: 'Study Material', enabled: true, type: 'builtin' },
        { id: 'testimonials', title: 'Results & Testimonials', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Campus Gallery', enabled: false, type: 'builtin' },
        { id: 'about', title: 'About Centre', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Enquire & Book Demo', enabled: true, type: 'builtin' },
      ];
    case 'pharmacy':
      return [
        { id: 'hero', title: 'Pharmacy Overview', enabled: true, type: 'builtin' },
        { id: 'disclaimer', title: 'OTC & Medical Disclaimer', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Over-the-Counter Categories', enabled: true, type: 'builtin' },
        { id: 'delivery', title: 'Home Delivery & Licence', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Pharmacy', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Wellness Rewards', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Contact & WhatsApp', enabled: true, type: 'builtin' },
      ];
    default:
      return [
        { id: 'hero', title: 'Hero Banner', enabled: true, type: 'builtin' },
        { id: 'items', title: 'Catalog & Offerings', enabled: true, type: 'builtin' },
        { id: 'gallery', title: 'Gallery', enabled: true, type: 'builtin' },
        { id: 'about', title: 'About Us', enabled: true, type: 'builtin' },
        { id: 'hours', title: 'Hours & Location', enabled: true, type: 'builtin' },
        { id: 'rewards', title: 'Loyalty Rewards', enabled: true, type: 'builtin' },
        { id: 'reviews', title: 'Reviews', enabled: true, type: 'builtin' },
        { id: 'faq', title: 'FAQ', enabled: true, type: 'builtin' },
        { id: 'contact', title: 'Contact & WhatsApp', enabled: true, type: 'builtin' },
      ];
  }
}

export function sanitizeWebsiteConfig(raw, businessType = 'other', fallbackAccent = '#0B6B5D') {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const normalizedBiz = VALID_BUSINESS_TEMPLATES.has(String(businessType).trim().toLowerCase())
    ? String(businessType).trim().toLowerCase()
    : 'other';
  const rawTpl = capString(obj.businessTemplate, 24, normalizedBiz).toLowerCase();
  const bizTpl = VALID_BUSINESS_TEMPLATES.has(rawTpl) ? rawTpl : normalizedBiz;

  const themeRaw = obj.theme && typeof obj.theme === 'object' ? obj.theme : {};
  const defaultStyle =
    bizTpl === 'gym'
      ? 'bold'
      : ['grocery', 'repair', 'tuition', 'pharmacy'].includes(bizTpl)
        ? 'clean'
        : 'warm';
  const styleRaw = capString(themeRaw.stylePreset, 16, defaultStyle);
  const stylePreset = ['warm', 'clean', 'bold'].includes(styleRaw) ? styleRaw : defaultStyle;
  const colorPresetRaw = capString(themeRaw.colorPreset, 24, 'default').toLowerCase();
  const colorPreset =
    colorPresetRaw === 'default' || colorPresetRaw === 'custom' || COLOR_PRESET_HEX[colorPresetRaw]
      ? colorPresetRaw
      : 'default';
  const resolvedAccent = COLOR_PRESET_HEX[colorPreset]
    ? COLOR_PRESET_HEX[colorPreset]
    : sanitizeHexColor(themeRaw.accentColor, sanitizeHexColor(fallbackAccent, '#0B6B5D'));

  const defaultFont = ['restaurant', 'cafe', 'boutique'].includes(bizTpl)
    ? 'editorial'
    : ['gym', 'repair'].includes(bizTpl)
      ? 'geometric'
      : 'modern';
  const fontRaw = capString(themeRaw.fontPairing, 24, defaultFont).toLowerCase();
  const fontPairing = ['editorial', 'modern', 'geometric', 'classic', 'compact'].includes(fontRaw)
    ? fontRaw
    : defaultFont;

  const brandingRaw = obj.branding && typeof obj.branding === 'object' ? obj.branding : {};
  const contactRaw = obj.contact && typeof obj.contact === 'object' ? obj.contact : {};
  const socialRaw = contactRaw.socialLinks && typeof contactRaw.socialLinks === 'object' ? contactRaw.socialLinks : {};

  const parsedSections = (Array.isArray(obj.sections) ? obj.sections : [])
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({
      id: capString(s.id, 48),
      title: capString(s.title, 80, capString(s.id, 48, 'Section')),
      enabled: sanitizeBool(s.enabled, true),
      type: s.type === 'custom' ? 'custom' : 'builtin',
      variant: ['grid', 'list', 'tabs', 'carousel', 'wall'].includes(String(s.variant))
        ? String(s.variant)
        : undefined,
    }))
    .filter((s) => s.id.length > 0)
    .slice(0, 24);
  const sections = parsedSections.length > 0 ? parsedSections : defaultSectionsFor(bizTpl);

  const validKinds = new Set(['text', 'gallery', 'video', 'downloads', 'links', 'faq']);
  const customSections = (Array.isArray(obj.customSections) ? obj.customSections : [])
    .filter((c) => c && typeof c === 'object')
    .map((c) => ({
      id: capString(c.id, 48),
      kind: validKinds.has(String(c.kind)) ? String(c.kind) : 'text',
      title: capString(c.title, 80, 'More Info'),
      body: capString(c.body, 2000),
      mediaIds: (Array.isArray(c.mediaIds) ? c.mediaIds : []).map((m) => capString(String(m ?? ''), 64)).filter(Boolean).slice(0, 12),
      links: (Array.isArray(c.links) ? c.links : [])
        .filter((l) => l && typeof l === 'object')
        .map((l) => ({ label: capString(l.label, 60, 'Link'), url: sanitizeSafeUrl(l.url) }))
        .filter((l) => Boolean(l.url))
        .slice(0, 10),
      faqItems: (Array.isArray(c.faqItems) ? c.faqItems : [])
        .filter((f) => f && typeof f === 'object')
        .map((f) => ({ question: capString(f.question, 180), answer: capString(f.answer, 800) }))
        .filter((f) => Boolean(f.question))
        .slice(0, 12),
    }))
    .filter((c) => c.id.length > 0)
    .slice(0, 12);

  const cornerRaw = capString(themeRaw.cornerStyle, 16, bizTpl === 'salon' ? 'pill' : bizTpl === 'repair' || bizTpl === 'boutique' ? 'sharp' : 'rounded');
  const cornerStyle = ['pill', 'rounded', 'sharp'].includes(cornerRaw) ? cornerRaw : 'rounded';
  const btnRaw = capString(themeRaw.buttonStyle, 16, 'solid');
  const buttonStyle = ['solid', 'outline', 'soft'].includes(btnRaw) ? btnRaw : 'solid';
  const annRaw = obj.announcementBar && typeof obj.announcementBar === 'object' ? obj.announcementBar : {};
  const hvRaw = capString(brandingRaw.heroVariant, 16, 'split');
  const heroVariant = ['split', 'full_bleed', 'video', 'gradient'].includes(hvRaw) ? hvRaw : 'split';

  return {
    version: 2,
    businessTemplate: bizTpl,
    theme: {
      stylePreset,
      colorPreset,
      accentColor: resolvedAccent,
      fontPairing,
      darkMode: sanitizeBool(themeRaw.darkMode, false),
      cornerStyle,
      buttonStyle,
    },
    announcementBar: {
      enabled: sanitizeBool(annRaw.enabled, false),
      text: capString(annRaw.text, 140),
      linkLabel: capString(annRaw.linkLabel, 40),
      linkUrl: sanitizeSafeUrl(annRaw.linkUrl),
    },
    branding: {
      logoUrl: sanitizeSafeUrl(brandingRaw.logoUrl),
      faviconUrl: sanitizeSafeUrl(brandingRaw.faviconUrl),
      shareImageUrl: sanitizeSafeUrl(brandingRaw.shareImageUrl),
      heroCoverMediaId: capString(brandingRaw.heroCoverMediaId, 64),
      heroCoverUrl: sanitizeSafeUrl(brandingRaw.heroCoverUrl),
      heroVariant,
      heroTagline: capString(brandingRaw.heroTagline, 160),
      ctaLabel: capString(brandingRaw.ctaLabel, 48),
    },
    contact: {
      showPhone: sanitizeBool(contactRaw.showPhone, true),
      showAddress: sanitizeBool(contactRaw.showAddress, true),
      showHours: sanitizeBool(contactRaw.showHours, true),
      showWhatsApp: sanitizeBool(contactRaw.showWhatsApp, true),
      showWhatsAppButton: sanitizeBool(contactRaw.showWhatsAppButton, true),
      mapUrl: sanitizeSafeUrl(contactRaw.mapUrl),
      socialLinks: {
        instagram: capString(socialRaw.instagram, 120),
        facebook: capString(socialRaw.facebook, 120),
        youtube: sanitizeSafeUrl(socialRaw.youtube),
        website: sanitizeSafeUrl(socialRaw.website),
      },
    },
    sections,
    customSections,
    hiddenItemIds: (Array.isArray(obj.hiddenItemIds) ? obj.hiddenItemIds : []).map((x) => capString(String(x ?? ''), 64)).filter(Boolean).slice(0, 300),
    specials: (Array.isArray(obj.specials) ? obj.specials : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({ title: capString(x.title, 80), price: capString(x.price, 24), tag: capString(x.tag, 24), description: capString(x.description, 200) }))
      .filter((x) => Boolean(x.title))
      .slice(0, 12),
    team: (Array.isArray(obj.team) ? obj.team : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({ name: capString(x.name, 80), role: capString(x.role, 60), bio: capString(x.bio, 240), mediaId: capString(x.mediaId, 64) }))
      .filter((x) => Boolean(x.name))
      .slice(0, 16),
    timetable: (Array.isArray(obj.timetable) ? obj.timetable : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({ day: capString(x.day, 40), time: capString(x.time, 40), title: capString(x.title, 80), note: capString(x.note, 120) }))
      .filter((x) => Boolean(x.title))
      .slice(0, 28),
    packages: (Array.isArray(obj.packages) ? obj.packages : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({ title: capString(x.title, 80), price: capString(x.price, 24), duration: capString(x.duration, 40), description: capString(x.description, 220) }))
      .filter((x) => Boolean(x.title))
      .slice(0, 12),
    brandsSupported: (Array.isArray(obj.brandsSupported) ? obj.brandsSupported : []).map((x) => capString(String(x ?? ''), 40)).filter(Boolean).slice(0, 24),
    warrantyText: capString(obj.warrantyText, 240),
    deliveryArea: capString(obj.deliveryArea, 240),
    deliveryMinOrder: capString(obj.deliveryMinOrder, 80),
    sizeGuideNote: capString(obj.sizeGuideNote, 500),
    pharmacyLicence: capString(obj.pharmacyLicence, 80),
    pharmacistName: capString(obj.pharmacistName, 80),
    pharmacistRegNo: capString(obj.pharmacistRegNo, 80),
    grievanceContact: capString(obj.grievanceContact, 120),
    is24x7: sanitizeBool(obj.is24x7, false),
    policiesText: capString(obj.policiesText, 600),
    trustMetrics: (Array.isArray(obj.trustMetrics) ? obj.trustMetrics : []).filter((x) => x && typeof x === 'object').map((x) => ({ value: capString(x.value, 24), label: capString(x.label, 48) })).filter((x) => Boolean(x.value && x.label)).slice(0, 6),
    features: (Array.isArray(obj.features) ? obj.features : []).filter((x) => x && typeof x === 'object').map((x) => ({ title: capString(x.title, 60), subtitle: capString(x.subtitle, 160) })).filter((x) => Boolean(x.title)).slice(0, 8),
    processSteps: (Array.isArray(obj.processSteps) ? obj.processSteps : []).filter((x) => x && typeof x === 'object').map((x) => ({ title: capString(x.title, 60), description: capString(x.description, 160) })).filter((x) => Boolean(x.title)).slice(0, 6),
    beforeAfter: (Array.isArray(obj.beforeAfter) ? obj.beforeAfter : []).filter((x) => x && typeof x === 'object').map((x) => ({ label: capString(x.label, 60), beforeMediaId: capString(x.beforeMediaId, 64), afterMediaId: capString(x.afterMediaId, 64), beforeUrl: sanitizeSafeUrl(x.beforeUrl), afterUrl: sanitizeSafeUrl(x.afterUrl) })).filter((x) => Boolean((x.beforeMediaId || x.beforeUrl) && (x.afterMediaId || x.afterUrl))).slice(0, 6),
    tuitionConsentConfirmed: sanitizeBool(obj.tuitionConsentConfirmed, false),
    testimonials: (Array.isArray(obj.testimonials) ? obj.testimonials : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({
        author: capString(x.author, 60, 'Customer'),
        quote: capString(x.quote, 320),
        rating: Number.isFinite(Number(x.rating)) ? Math.min(5, Math.max(1, Math.round(Number(x.rating)))) : 5,
        consentConfirmed: sanitizeBool(x.consentConfirmed, false),
      }))
      .filter((x) => Boolean(x.quote) && (bizTpl !== 'tuition' || x.consentConfirmed))
      .slice(0, 12),
    faq: (Array.isArray(obj.faq) ? obj.faq : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({ question: capString(x.question, 180), answer: capString(x.answer, 800) }))
      .filter((x) => Boolean(x.question))
      .slice(0, 16),
  };
}
