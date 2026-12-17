export interface WebsiteSectionConfig {
  id: string;
  title: string;
  enabled: boolean;
  type: 'builtin' | 'custom';
  variant?: 'grid' | 'list' | 'tabs' | 'carousel' | 'wall';
}

export interface WebsiteCustomSection {
  id: string;
  kind: 'text' | 'gallery' | 'video' | 'downloads' | 'links' | 'faq';
  title: string;
  body: string;
  mediaIds: string[];
  links: Array<{ label: string; url: string }>;
  faqItems: Array<{ question: string; answer: string }>;
}

export interface WebsiteSpecialItem {
  title: string;
  price: string;
  tag: string;
  description: string;
}

export interface WebsiteTeamMember {
  name: string;
  role: string;
  bio: string;
  mediaId: string;
}

export interface WebsiteTimetableSlot {
  day: string;
  time: string;
  title: string;
  note: string;
}

export interface WebsitePackageItem {
  title: string;
  price: string;
  duration: string;
  description: string;
}

export interface WebsiteTestimonialItem {
  author: string;
  quote: string;
  rating: number;
  consentConfirmed: boolean;
}

export interface WebsiteFaqItem {
  question: string;
  answer: string;
}

export interface WebsiteConfigV2 {
  version: number;
  businessTemplate:
    | 'restaurant'
    | 'cafe'
    | 'salon'
    | 'gym'
    | 'grocery'
    | 'boutique'
    | 'repair'
    | 'tuition'
    | 'pharmacy'
    | 'other';
  theme: {
    stylePreset: 'warm' | 'clean' | 'bold';
    colorPreset: string;
    accentColor: string;
    fontPairing: 'editorial' | 'modern' | 'geometric' | 'classic' | 'compact';
    darkMode: boolean;
    cornerStyle: 'pill' | 'rounded' | 'sharp';
    buttonStyle: 'solid' | 'outline' | 'soft';
  };
  announcementBar: {
    enabled: boolean;
    text: string;
    linkLabel: string;
    linkUrl: string;
  };
  branding: {
    logoUrl: string;
    faviconUrl: string;
    shareImageUrl: string;
    heroCoverMediaId: string;
    heroCoverUrl: string;
    heroVariant: 'split' | 'full_bleed' | 'video' | 'gradient';
    heroTagline: string;
    ctaLabel: string;
  };
  contact: {
    showPhone: boolean;
    showAddress: boolean;
    showHours: boolean;
    showWhatsApp: boolean;
    showWhatsAppButton: boolean;
    mapUrl: string;
    socialLinks: {
      instagram: string;
      facebook: string;
      youtube: string;
      website: string;
    };
  };
  sections: WebsiteSectionConfig[];
  customSections: WebsiteCustomSection[];
  hiddenItemIds: string[];
  specials: WebsiteSpecialItem[];
  team: WebsiteTeamMember[];
  timetable: WebsiteTimetableSlot[];
  packages: WebsitePackageItem[];
  brandsSupported: string[];
  warrantyText: string;
  deliveryArea: string;
  deliveryMinOrder: string;
  sizeGuideNote: string;
  pharmacyLicence: string;
  pharmacistName: string;
  pharmacistRegNo: string;
  grievanceContact: string;
  is24x7: boolean;
  policiesText: string;
  trustMetrics: Array<{ value: string; label: string }>;
  features: Array<{ title: string; subtitle: string }>;
  processSteps: Array<{ title: string; description: string }>;
  beforeAfter: Array<{ label: string; beforeMediaId: string; afterMediaId: string; beforeUrl: string; afterUrl: string }>;
  tuitionConsentConfirmed: boolean;
  testimonials: WebsiteTestimonialItem[];
  faq: WebsiteFaqItem[];
}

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

export const COLOR_PRESET_HEX: Record<string, string> = {
  terracotta: '#C44536',
  emerald: '#0B6B5D',
  midnight: '#1E293B',
  rose: '#9F1239',
  indigo: '#3730A3',
  amber: '#B45309',
};

function capString(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeBool(raw: unknown, fallback = false): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const v = raw.trim().toLowerCase();
    if (v === 'true' || v === '1' || v === 'yes') return true;
    if (v === 'false' || v === '0' || v === 'no') return false;
  }
  if (typeof raw === 'number') return raw !== 0;
  return fallback;
}

export function sanitizeHexColor(raw: unknown, fallback = '#0B6B5D'): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9A-Fa-f]{6}$/.test(s) ? s.toUpperCase() : fallback;
}

export function sanitizeSafeUrl(raw: unknown): string {
  const s = capString(raw, 512);
  if (!s) return '';
  if (s.startsWith('/media/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return '';
}

export function defaultSectionsFor(businessType: string): WebsiteSectionConfig[] {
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

export function sanitizeWebsiteConfig(
  raw: unknown,
  businessType = 'other',
  fallbackAccent = '#0B6B5D',
): WebsiteConfigV2 {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  const normalizedBiz = VALID_BUSINESS_TEMPLATES.has(businessType.trim().toLowerCase())
    ? businessType.trim().toLowerCase()
    : 'other';
  const rawTpl = capString(obj.businessTemplate, 24, normalizedBiz).toLowerCase();
  const bizTpl = (
    VALID_BUSINESS_TEMPLATES.has(rawTpl) ? rawTpl : normalizedBiz
  ) as WebsiteConfigV2['businessTemplate'];

  const themeRaw =
    obj.theme && typeof obj.theme === 'object' && !Array.isArray(obj.theme)
      ? (obj.theme as Record<string, unknown>)
      : {};
  const defaultStyle =
    bizTpl === 'gym'
      ? 'bold'
      : ['grocery', 'repair', 'tuition', 'pharmacy'].includes(bizTpl)
        ? 'clean'
        : 'warm';
  const styleRaw = capString(themeRaw.stylePreset, 16, defaultStyle);
  const stylePreset = (
    ['warm', 'clean', 'bold'].includes(styleRaw) ? styleRaw : defaultStyle
  ) as WebsiteConfigV2['theme']['stylePreset'];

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
  const fontPairing = (
    ['editorial', 'modern', 'geometric', 'classic', 'compact'].includes(fontRaw)
      ? fontRaw
      : defaultFont
  ) as WebsiteConfigV2['theme']['fontPairing'];

  const brandingRaw =
    obj.branding && typeof obj.branding === 'object' && !Array.isArray(obj.branding)
      ? (obj.branding as Record<string, unknown>)
      : {};
  const contactRaw =
    obj.contact && typeof obj.contact === 'object' && !Array.isArray(obj.contact)
      ? (obj.contact as Record<string, unknown>)
      : {};
  const socialRaw =
    contactRaw.socialLinks &&
    typeof contactRaw.socialLinks === 'object' &&
    !Array.isArray(contactRaw.socialLinks)
      ? (contactRaw.socialLinks as Record<string, unknown>)
      : {};

  const rawSections = Array.isArray(obj.sections) ? obj.sections : [];
  const parsedSections: WebsiteSectionConfig[] = rawSections
    .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
    .map((s) => ({
      id: capString(s.id, 48),
      title: capString(s.title, 80, capString(s.id, 48, 'Section')),
      enabled: sanitizeBool(s.enabled, true),
      type: (s.type === 'custom' ? 'custom' : 'builtin') as 'builtin' | 'custom',
      variant: (['grid', 'list', 'tabs', 'carousel', 'wall'].includes(String(s.variant))
        ? String(s.variant)
        : 'grid') as WebsiteSectionConfig['variant'],
    }))
    .filter((s) => s.id.length > 0)
    .slice(0, 24);
  const sections = parsedSections.length > 0 ? parsedSections : defaultSectionsFor(bizTpl);

  const validKinds = new Set(['text', 'gallery', 'video', 'downloads', 'links', 'faq']);
  const customSections: WebsiteCustomSection[] = (Array.isArray(obj.customSections) ? obj.customSections : [])
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
    .map((c) => ({
      id: capString(c.id, 48),
      kind: (validKinds.has(String(c.kind)) ? String(c.kind) : 'text') as WebsiteCustomSection['kind'],
      title: capString(c.title, 80, 'More Info'),
      body: capString(c.body, 2000),
      mediaIds: (Array.isArray(c.mediaIds) ? c.mediaIds : [])
        .map((m) => capString(String(m ?? ''), 64))
        .filter(Boolean)
        .slice(0, 12),
      links: (Array.isArray(c.links) ? c.links : [])
        .filter((l): l is Record<string, unknown> => Boolean(l) && typeof l === 'object')
        .map((l) => ({
          label: capString(l.label, 60, 'Link'),
          url: sanitizeSafeUrl(l.url),
        }))
        .filter((l) => Boolean(l.url))
        .slice(0, 10),
      faqItems: (Array.isArray(c.faqItems) ? c.faqItems : [])
        .filter((f): f is Record<string, unknown> => Boolean(f) && typeof f === 'object')
        .map((f) => ({
          question: capString(f.question, 180),
          answer: capString(f.answer, 800),
        }))
        .filter((f) => Boolean(f.question))
        .slice(0, 12),
    }))
    .filter((c) => c.id.length > 0)
    .slice(0, 12);

  const hiddenItemIds = (Array.isArray(obj.hiddenItemIds) ? obj.hiddenItemIds : [])
    .map((x) => capString(String(x ?? ''), 64))
    .filter(Boolean)
    .slice(0, 300);

  const specials: WebsiteSpecialItem[] = (Array.isArray(obj.specials) ? obj.specials : [])
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({
      title: capString(x.title, 80),
      price: capString(x.price, 24),
      tag: capString(x.tag, 24),
      description: capString(x.description, 200),
    }))
    .filter((x) => Boolean(x.title))
    .slice(0, 12);

  const team: WebsiteTeamMember[] = (Array.isArray(obj.team) ? obj.team : [])
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({
      name: capString(x.name, 80),
      role: capString(x.role, 60),
      bio: capString(x.bio, 240),
      mediaId: capString(x.mediaId, 64),
    }))
    .filter((x) => Boolean(x.name))
    .slice(0, 16);

  const timetable: WebsiteTimetableSlot[] = (Array.isArray(obj.timetable) ? obj.timetable : [])
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({
      day: capString(x.day, 40),
      time: capString(x.time, 40),
      title: capString(x.title, 80),
      note: capString(x.note, 120),
    }))
    .filter((x) => Boolean(x.title))
    .slice(0, 28);

  const packages: WebsitePackageItem[] = (Array.isArray(obj.packages) ? obj.packages : [])
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({
      title: capString(x.title, 80),
      price: capString(x.price, 24),
      duration: capString(x.duration, 40),
      description: capString(x.description, 220),
    }))
    .filter((x) => Boolean(x.title))
    .slice(0, 12);

  const brandsSupported = (Array.isArray(obj.brandsSupported) ? obj.brandsSupported : [])
    .map((x) => capString(String(x ?? ''), 40))
    .filter(Boolean)
    .slice(0, 24);

  const testimonials: WebsiteTestimonialItem[] = (Array.isArray(obj.testimonials) ? obj.testimonials : [])
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => {
      const n = Number(x.rating);
      const rating = Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 5;
      return {
        author: capString(x.author, 60, 'Customer'),
        quote: capString(x.quote, 320),
        rating,
        consentConfirmed: sanitizeBool(x.consentConfirmed, false),
      };
    })
    .filter((x) => Boolean(x.quote) && (bizTpl !== 'tuition' || x.consentConfirmed))
    .slice(0, 12);

  const faq: WebsiteFaqItem[] = (Array.isArray(obj.faq) ? obj.faq : [])
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({
      question: capString(x.question, 180),
      answer: capString(x.answer, 800),
    }))
    .filter((x) => Boolean(x.question))
    .slice(0, 16);

  const annRaw =
    obj.announcementBar && typeof obj.announcementBar === 'object'
      ? (obj.announcementBar as Record<string, unknown>)
      : {};
  const cornerRaw = capString(themeRaw.cornerStyle, 16, 'rounded').toLowerCase();
  const cornerStyle = (['pill', 'rounded', 'sharp'].includes(cornerRaw) ? cornerRaw : 'rounded') as 'pill' | 'rounded' | 'sharp';
  const btnRaw = capString(themeRaw.buttonStyle, 16, 'solid').toLowerCase();
  const buttonStyle = (['solid', 'outline', 'soft'].includes(btnRaw) ? btnRaw : 'solid') as 'solid' | 'outline' | 'soft';
  const heroVarRaw = capString(brandingRaw.heroVariant, 20, 'split').toLowerCase();
  const heroVariant = (['split', 'full_bleed', 'video', 'gradient'].includes(heroVarRaw) ? heroVarRaw : 'split') as 'split' | 'full_bleed' | 'video' | 'gradient';

  const trustMetrics = (Array.isArray(obj.trustMetrics) ? obj.trustMetrics : [])
    .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object')
    .map((m) => ({ value: capString(m.value, 24), label: capString(m.label, 48) }))
    .filter((m) => Boolean(m.value) && Boolean(m.label))
    .slice(0, 6);

  const features = (Array.isArray(obj.features) ? obj.features : [])
    .filter((f): f is Record<string, unknown> => Boolean(f) && typeof f === 'object')
    .map((f) => ({ title: capString(f.title, 60), subtitle: capString(f.subtitle, 160) }))
    .filter((f) => Boolean(f.title))
    .slice(0, 8);

  const processSteps = (Array.isArray(obj.processSteps) ? obj.processSteps : [])
    .filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object')
    .map((p) => ({ title: capString(p.title, 60), description: capString(p.description, 200) }))
    .filter((p) => Boolean(p.title))
    .slice(0, 6);

  const beforeAfter = (Array.isArray(obj.beforeAfter) ? obj.beforeAfter : [])
    .filter((b): b is Record<string, unknown> => Boolean(b) && typeof b === 'object')
    .map((b) => ({
      label: capString(b.label, 60, 'Transformation'),
      beforeMediaId: capString(b.beforeMediaId, 64),
      afterMediaId: capString(b.afterMediaId, 64),
      beforeUrl: sanitizeSafeUrl(b.beforeUrl),
      afterUrl: sanitizeSafeUrl(b.afterUrl),
    }))
    .filter((b) => (Boolean(b.beforeMediaId) || Boolean(b.beforeUrl)) && (Boolean(b.afterMediaId) || Boolean(b.afterUrl)))
    .slice(0, 6);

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
      text: capString(annRaw.text, 160),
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
    hiddenItemIds,
    specials,
    team,
    timetable,
    packages,
    brandsSupported,
    warrantyText: capString(obj.warrantyText, 240),
    deliveryArea: capString(obj.deliveryArea, 240),
    deliveryMinOrder: capString(obj.deliveryMinOrder, 80),
    sizeGuideNote: capString(obj.sizeGuideNote, 500),
    pharmacyLicence: capString(obj.pharmacyLicence, 80),
    pharmacistName: capString(obj.pharmacistName, 80),
    pharmacistRegNo: capString(obj.pharmacistRegNo, 60),
    grievanceContact: capString(obj.grievanceContact, 120),
    is24x7: sanitizeBool(obj.is24x7, false),
    policiesText: capString(obj.policiesText, 600),
    trustMetrics,
    features,
    processSteps,
    beforeAfter,
    tuitionConsentConfirmed: sanitizeBool(obj.tuitionConsentConfirmed, false),
    testimonials,
    faq,
  };
}
