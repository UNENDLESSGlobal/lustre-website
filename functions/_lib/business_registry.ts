import { z } from 'zod';

export const BUSINESS_TYPE_IDS = [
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
] as const;

export type BusinessTypeId = (typeof BUSINESS_TYPE_IDS)[number];

export type ModuleId =
  | 'loyalty'
  | 'website'
  | 'items'
  | 'whatsapp_order'
  | 'whatsapp_booking'
  | 'whatsapp_enquiry'
  | 'memberships'
  | 'offers_board'
  | 'gallery'
  | 'timetable';

export type ItemKind = 'dish' | 'service' | 'product' | 'plan' | 'course' | 'offer';

export type CtaMode =
  | 'whatsapp_order'
  | 'whatsapp_booking'
  | 'whatsapp_enquiry'
  | 'whatsapp_prescription';

export const DishAttrsSchema = z.object({
  veg: z.enum(['veg', 'nonveg', 'egg']).nullable().optional(),
  jain: z.boolean().optional(),
  spice: z.number().int().min(0).max(3).optional(),
  variants: z
    .array(z.object({ label: z.string().min(1).max(40), price: z.number().nonnegative() }))
    .optional(),
  tags: z.array(z.enum(['bestseller', 'new', 'chefs_special'])).optional(),
  allergens: z.string().max(160).optional(),
});

export const ServiceAttrsSchema = z.object({
  duration_min: z.number().int().positive().max(600).optional(),
  from: z.boolean().optional(),
});

export const ProductAttrsSchema = z.object({
  unit: z.string().max(32).optional(),
  in_stock: z.boolean().optional(),
});

export const PlanAttrsSchema = z.object({
  duration_months: z.number().int().positive().max(60).optional(),
  perks: z.array(z.string().max(80)).optional(),
});

export const CourseAttrsSchema = z.object({
  timing: z.string().max(80).optional(),
  mode: z.enum(['online', 'offline', 'hybrid']).optional(),
  level: z.string().max(60).optional(),
});

export const OfferAttrsSchema = z.object({
  valid_until: z.string().max(40).optional(),
});

export function validateItemAttrs(kind: ItemKind, raw: unknown) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  switch (kind) {
    case 'dish':
      return DishAttrsSchema.safeParse(obj);
    case 'service':
      return ServiceAttrsSchema.safeParse(obj);
    case 'product':
      return ProductAttrsSchema.safeParse(obj);
    case 'plan':
      return PlanAttrsSchema.safeParse(obj);
    case 'course':
      return CourseAttrsSchema.safeParse(obj);
    case 'offer':
      return OfferAttrsSchema.safeParse(obj);
  }
}

export interface LocalizedText {
  en: string;
  hi: string;
  bn: string;
}

export interface LoyaltyPresetOption {
  id: string;
  recommended?: boolean;
  label: LocalizedText;
  rules: {
    mode: 'visit' | 'spend';
    pointsPerVisit: number;
    pointsPer100Inr: number;
    welcomeBonus: number;
    birthdayBonus: number;
    referralBonus: number;
  };
  defaultReward: { title: LocalizedText; pointsCost: number };
}

export interface StarterItemSpec {
  group: string;
  name: LocalizedText;
  description?: string;
  price: number;
  attrs?: Record<string, unknown>;
}

export interface BusinessTypeDef {
  id: BusinessTypeId;
  icon: string;
  label: LocalizedText;
  tagline: LocalizedText;
  modules: ModuleId[];
  itemKind: ItemKind;
  itemsPage: 'menu' | 'services' | 'catalog' | 'plans' | 'courses' | null;
  itemsLabel: LocalizedText;
  words: {
    customerWord: LocalizedText;
    visitWord: LocalizedText;
    renewalLabel?: LocalizedText;
  };
  loyaltyPresets: [LoyaltyPresetOption, LoyaltyPresetOption, LoyaltyPresetOption];
  defaultRules: LoyaltyPresetOption['rules'];
  websiteTheme: { template: 'warm' | 'clean' | 'bold'; accent: string };
  websiteSections: string[];
  starterPacks: StarterItemSpec[];
  messageTemplates: Array<{
    key: string;
    title: LocalizedText;
    body: LocalizedText;
  }>;
  qrPosterCopy: LocalizedText;
  ctaMode: CtaMode;
  ctaLabel: LocalizedText;
  extraFields: string[];
  legalNotes?: LocalizedText;
}

const COMMON_TEMPLATES: BusinessTypeDef['messageTemplates'] = [
  {
    key: 'welcome',
    title: { en: 'Welcome', hi: 'स्वागत', bn: 'স্বাগতম' },
    body: {
      en: 'Namaste {name}! Welcome to {shop}. You have {points} points towards {reward}.',
      hi: 'नमस्ते {name}! {shop} में आपका स्वागत है। आपके पास {points} पॉइंट हैं ({reward})।',
      bn: 'নমস্কার {name}! {shop}-এ স্বাগতম। আপনার {points} পয়েন্ট আছে ({reward})।',
    },
  },
  {
    key: 'miss_you',
    title: { en: 'We miss you', hi: 'वापस आएं', bn: 'ফিরে আসুন' },
    body: {
      en: 'Hi {name}, it has been a while at {shop}! Your {points} points are waiting for you.',
      hi: 'नमस्ते {name}, {shop} आए काफी समय हो गया! आपके {points} पॉइंट इंतज़ार कर रहे हैं।',
      bn: 'নমস্কার {name}, অনেকদিন {shop}-এ আসেননি! আপনার {points} পয়েন্ট অপেক্ষা করছে।',
    },
  },
  {
    key: 'birthday',
    title: { en: 'Birthday', hi: 'जन्मदिन', bn: 'জন্মদিন' },
    body: {
      en: 'Happy Birthday {name}! Visit {shop} this week for a birthday bonus.',
      hi: 'जन्मदिन मुबारक {name}! इस सप्ताह {shop} पर जन्मदिन बोनस पाएं।',
      bn: 'শুভ জন্মদিন {name}! এই সপ্তাহে {shop}-এ জন্মদিনের বোনাস নিন।',
    },
  },
  {
    key: 'festival',
    title: { en: 'Festival offer', hi: 'त्योहार ऑफ़र', bn: 'উৎসবের অফার' },
    body: {
      en: 'Festive greetings {name}! Celebrate at {shop} this week with bonus points.',
      hi: 'त्योहार की शुभकामनाएं {name}! इस सप्ताह {shop} पर बोनस पॉइंट पाएं।',
      bn: 'উৎসবের শুভেচ্ছা {name}! এই সপ্তাহে {shop}-এ বোনাস পয়েন্ট পান।',
    },
  },
];

export const BUSINESS_TYPES: Record<BusinessTypeId, BusinessTypeDef> = {
  restaurant: {
    id: 'restaurant',
    icon: 'utensils',
    label: { en: 'Restaurant', hi: 'रेस्टोरेंट / ढाबा', bn: 'রেস্তোরাঁ / ধাবা' },
    tagline: {
      en: 'QR menu, table orders on WhatsApp, repeat diners',
      hi: 'QR मेनू, टेबल ऑर्डर WhatsApp पर, नियमित ग्राहक',
      bn: 'QR মেনু, WhatsApp-এ টেবিল অর্ডার, নিয়মিত অতিথি',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_order', 'gallery'],
    itemKind: 'dish',
    itemsPage: 'menu',
    itemsLabel: { en: 'Menu', hi: 'मेनू', bn: 'মেনু' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Order', hi: 'ऑर्डर', bn: 'অর্ডার' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: {
          en: 'Every order = 1 point',
          hi: 'हर ऑर्डर = 1 पॉइंट',
          bn: 'প্রতি অর্ডার = ১ পয়েন্ট',
        },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: {
          title: { en: 'Free dessert or chai', hi: 'मुफ़्त मिठाई या चाय', bn: 'ফ্রি মিষ্টি বা চা' },
          pointsCost: 5,
        },
      },
      {
        id: 'spend_5',
        label: {
          en: '₹100 spent = 5 points',
          hi: '₹100 खर्च = 5 पॉइंट',
          bn: '₹১০০ খরচ = ৫ পয়েন্ট',
        },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 10, referralBonus: 10 },
        defaultReward: {
          title: { en: '₹150 off next bill', hi: 'अगले बिल पर ₹150 छूट', bn: 'পরবর্তী বিলে ₹১৫০ ছাড়' },
          pointsCost: 30,
        },
      },
      {
        id: 'fifth_free',
        label: {
          en: 'Every 5th visit free starter',
          hi: 'हर 5वीं विज़िट पर स्टार्टर मुफ़्त',
          bn: 'প্রতি ৫ম ভিজিটে স্টার্টার ফ্রি',
        },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 0, birthdayBonus: 2, referralBonus: 1 },
        defaultReward: {
          title: { en: 'Free starter on your table', hi: 'टेबल पर मुफ़्त स्टार्टर', bn: 'টেবিলে ফ্রি স্টার্টার' },
          pointsCost: 5,
        },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
    websiteTheme: { template: 'warm', accent: '#B45309' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'gallery', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Drinks', name: { en: 'Masala Chai', hi: 'मसाला चाय', bn: 'মশলা চা' }, price: 40, attrs: { veg: 'veg', jain: true } },
      { group: 'Starters', name: { en: 'Punjabi Samosa (2 pcs)', hi: 'पंजाबी समोसा', bn: 'পাঞ্জাবি সিঙ্গাড়া' }, price: 60, attrs: { veg: 'veg', spice: 1, tags: ['bestseller'] } },
      { group: 'South Indian', name: { en: 'Masala Dosa', hi: 'मसाला डोसा', bn: 'মশলা ধোসা' }, price: 140, attrs: { veg: 'veg', spice: 1, tags: ['bestseller'] } },
      { group: 'Thali', name: { en: 'Special Veg Thali', hi: 'स्पेशल वेज थाली', bn: 'স্পেশাল ভেজ থালি' }, price: 240, attrs: { veg: 'veg', spice: 1 } },
      { group: 'Curries', name: { en: 'Paneer Butter Masala', hi: 'पनीर बटर मसाला', bn: 'পনির বাটার মশলা' }, price: 280, attrs: { veg: 'veg', spice: 1, variants: [{ label: 'Half', price: 170 }, { label: 'Full', price: 280 }], tags: ['bestseller'] } },
      { group: 'Breads', name: { en: 'Butter Naan', hi: 'बटर नान', bn: 'বাটার নান' }, price: 55, attrs: { veg: 'veg' } },
      { group: 'Biryani', name: { en: 'Chicken Dum Biryani', hi: 'चिकन दम बिरयानी', bn: 'চিকেন দম বিরিয়ানি' }, price: 290, attrs: { veg: 'nonveg', spice: 2, variants: [{ label: 'Half', price: 180 }, { label: 'Full', price: 290 }], tags: ['bestseller'] } },
      { group: 'Desserts', name: { en: 'Gulab Jamun (2 pcs)', hi: 'गुलाब जामुन', bn: 'গোলাপ জামুন' }, price: 80, attrs: { veg: 'veg' } },
    ],
    messageTemplates: [
      ...COMMON_TEMPLATES,
      {
        key: 'special_dish',
        title: { en: "Today's special", hi: 'आज का स्पेशल', bn: 'আজকের স্পেশাল' },
        body: {
          en: "Hi {name}! Chef's special is hot & ready at {shop} today. Check our menu & order on WhatsApp!",
          hi: 'नमस्ते {name}! आज {shop} में स्पेशल डिश तैयार है। मेनू देखें और WhatsApp पर ऑर्डर करें!',
          bn: 'নমস্কার {name}! আজ {shop}-এ স্পেশাল পদ তৈরি। মেনু দেখুন ও WhatsApp-এ অর্ডার করুন!',
        },
      },
    ],
    qrPosterCopy: {
      en: 'Scan for today’s menu & rewards',
      hi: 'मेनू और रिवॉर्ड्स के लिए स्कैन करें',
      bn: 'আজকের মেনু ও রিওয়ার্ডসের জন্য স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_order',
    ctaLabel: { en: 'Order on WhatsApp', hi: 'WhatsApp पर ऑर्डर करें', bn: 'WhatsApp-এ অর্ডার করুন' },
    extraFields: ['fssai', 'tableCount', 'pricesIncludeTax'],
  },
  cafe: {
    id: 'cafe',
    icon: 'coffee',
    label: { en: 'Café or bakery', hi: 'कैफ़े / बेकरी / मिठाई', bn: 'ক্যাফে / বেকারি / মিষ্টি' },
    tagline: {
      en: 'QR menu, WhatsApp snack orders, custom cake enquiries',
      hi: 'QR मेनू, WhatsApp ऑर्डर, कस्टम केक पूछताछ',
      bn: 'QR মেনু, WhatsApp অর্ডার, কাস্টম কেক অনুসন্ধান',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_order', 'gallery'],
    itemKind: 'dish',
    itemsPage: 'menu',
    itemsLabel: { en: 'Menu', hi: 'मेनू', bn: 'মেনু' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Order', hi: 'ऑर्डर', bn: 'অর্ডার' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: { en: 'Every cup = 1 point', hi: 'हर ऑर्डर = 1 पॉइंट', bn: 'প্রতি অর্ডার = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free coffee or chai', hi: 'मुफ़्त कॉफ़ी या चाय', bn: 'ফ্রি কফি বা চা' }, pointsCost: 5 },
      },
      {
        id: 'spend_10',
        label: { en: '₹100 spent = 10 points', hi: '₹100 खर्च = 10 पॉइंट', bn: '₹১০০ খরচ = ১০ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 20, referralBonus: 15 },
        defaultReward: { title: { en: '₹150 off cake box', hi: 'केक बॉक्स पर ₹150 छूट', bn: 'কেক বক্সে ₹১৫০ ছাড়' }, pointsCost: 60 },
      },
      {
        id: 'fifth_pastry',
        label: { en: '6 points = free pastry', hi: '6 पॉइंट = मुफ़्त पेस्ट्री', bn: '৬ পয়েন্ট = ফ্রি পেস্ট্রি' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 1 },
        defaultReward: { title: { en: 'Free brownie or pastry', hi: 'मुफ़्त ब्राउनी या पेस्ट्री', bn: 'ফ্রি ব্রাউনি বা পেস্ট্রি' }, pointsCost: 6 },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
    websiteTheme: { template: 'warm', accent: '#0B6B5D' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'gallery', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Coffee & Tea', name: { en: 'Filter Coffee', hi: 'फ़िल्टर कॉफ़ी', bn: 'ফিল্টার কফি' }, price: 90, attrs: { veg: 'veg', tags: ['bestseller'] } },
      { group: 'Coffee & Tea', name: { en: 'Cold Coffee', hi: 'कोल्ड कॉफ़ी', bn: 'কোল্ড কফি' }, price: 150, attrs: { veg: 'veg', tags: ['bestseller'] } },
      { group: 'Bakes', name: { en: 'Chocolate Truffle Pastry', hi: 'चॉकलेट पेस्ट्री', bn: 'চকোলেট পেস্ট্রি' }, price: 130, attrs: { veg: 'egg' } },
      { group: 'Sweets', name: { en: 'Kaju Katli (250g)', hi: 'काजू कतली (250g)', bn: 'কাজু বরফি (২৫০g)' }, price: 280, attrs: { veg: 'veg', jain: true } },
      { group: 'Snacks', name: { en: 'Grilled Veg Sandwich', hi: 'वेज सैंडविच', bn: 'ভেজ স্যান্ডউইচ' }, price: 140, attrs: { veg: 'veg' } },
    ],
    messageTemplates: COMMON_TEMPLATES,
    qrPosterCopy: {
      en: 'Scan for menu & coffee rewards',
      hi: 'मेनू और कॉफ़ी रिवॉर्ड्स के लिए स्कैन करें',
      bn: 'মেনু ও কফি রিওয়ার্ডসের জন্য স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_order',
    ctaLabel: { en: 'Order on WhatsApp', hi: 'WhatsApp पर ऑर्डर करें', bn: 'WhatsApp-এ অর্ডার করুন' },
    extraFields: ['fssai', 'tableCount', 'pricesIncludeTax'],
  },
  salon: {
    id: 'salon',
    icon: 'scissors',
    label: { en: 'Salon or parlour', hi: 'सैलून / पार्लर / स्पा', bn: 'স্যালন / পার্লার / স্পা' },
    tagline: {
      en: 'Services list, WhatsApp appointment requests, client loyalty',
      hi: 'सेवाओं की सूची, WhatsApp अपॉइंटमेंट अनुरोध, ग्राहक लॉयल्टी',
      bn: 'পরিষেবা তালিকা, WhatsApp অ্যাপয়েন্টমেন্ট অনুরোধ, ক্লায়েন্ট লয়্যালটি',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_booking', 'gallery'],
    itemKind: 'service',
    itemsPage: 'services',
    itemsLabel: { en: 'Services', hi: 'सेवाएं', bn: 'পরিষেবা' },
    words: {
      customerWord: { en: 'Client', hi: 'क्लाइंट', bn: 'ক্লায়েন্ট' },
      visitWord: { en: 'Visit', hi: 'विज़िट', bn: 'ভিজিট' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: { en: 'Every visit = 1 point', hi: 'हर विज़िट = 1 पॉइंट', bn: 'প্রতি ভিজিট = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free hair wash & blow-dry', hi: 'मुफ़्त हेयर वॉश और ब्लो-ड्राई', bn: 'ফ্রি হেয়ার ওয়াশ ও ব্লো-ড্রাই' }, pointsCost: 5 },
      },
      {
        id: 'spend_10',
        label: { en: '₹100 spent = 10 points', hi: '₹100 खर्च = 10 पॉइंट', bn: '₹১০০ খরচ = ১০ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 20, referralBonus: 20 },
        defaultReward: { title: { en: '₹250 off facial', hi: 'फ़ेशियल पर ₹250 छूट', bn: 'ফেসিয়ালে ₹২৫০ ছাড়' }, pointsCost: 100 },
      },
      {
        id: 'fifth_cleanup',
        label: { en: '8 visits = free manicure', hi: '8 विज़िट = मुफ़्त मैनीक्योर', bn: '৮ ভিজিট = ফ্রি ম্যানিকিওর' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free express manicure', hi: 'मुफ़्त मैनीक्योर', bn: 'ফ্রি ম্যানিকিওর' }, pointsCost: 8 },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
    websiteTheme: { template: 'warm', accent: '#0B6B5D' },
    websiteSections: ['hero', 'items', 'about', 'gallery', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Hair', name: { en: 'Haircut & Styling', hi: 'हेयरकट और स्टाइलिंग', bn: 'হেয়ারকাট ও স্টাইলিং' }, price: 399, attrs: { duration_min: 45, from: true } },
      { group: 'Skin', name: { en: 'Glow Cleanup & Facial', hi: 'ग्लो क्लीनअप व फ़ेशियल', bn: 'গ্লো ক্লিনআপ ও ফেসিয়াল' }, price: 999, attrs: { duration_min: 60, from: true } },
      { group: 'Hair', name: { en: 'Keratin Hair Spa', hi: 'केराटिन हेयर स्पा', bn: 'কেরাটিন হেয়ার স্পা' }, price: 1199, attrs: { duration_min: 60, from: true } },
      { group: 'Nails', name: { en: 'Express Manicure & Pedicure', hi: 'मैनीक्योर व पेडीक्योर', bn: 'ম্যানিকিওর ও পেডিকিওর' }, price: 799, attrs: { duration_min: 50, from: false } },
    ],
    messageTemplates: COMMON_TEMPLATES,
    qrPosterCopy: {
      en: 'Scan for services & loyalty points',
      hi: 'सेवाओं और पॉइंट्स के लिए स्कैन करें',
      bn: 'পরিষেবা ও পয়েন্টের জন্য স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_booking',
    ctaLabel: { en: 'Request appointment on WhatsApp', hi: 'WhatsApp पर अपॉइंटमेंट मांगें', bn: 'WhatsApp-এ অ্যাপয়েন্টমেন্ট চান' },
    extraFields: [],
  },
  gym: {
    id: 'gym',
    icon: 'dumbbell',
    label: { en: 'Gym or fitness', hi: 'जिम / योग / डांस', bn: 'জিম / যোগা / ফিটনেস' },
    tagline: {
      en: 'Membership plans, trial enquiries, renewal reminders',
      hi: 'मेंबरशिप प्लान, ट्रायल पूछताछ, नवीनीकरण रिमाइंडर',
      bn: 'মেম্বারশিপ প্ল্যান, ট্রায়াল অনুসন্ধান, রিনিউয়াল রিমাইন্ডার',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_booking', 'memberships', 'timetable', 'gallery'],
    itemKind: 'plan',
    itemsPage: 'plans',
    itemsLabel: { en: 'Plans', hi: 'प्लान', bn: 'প্ল্যান' },
    words: {
      customerWord: { en: 'Member', hi: 'सदस्य', bn: 'সদস্য' },
      visitWord: { en: 'Check-in', hi: 'चेक-इन', bn: 'চেক-ইন' },
      renewalLabel: { en: 'Membership due', hi: 'सदस्यता नवीनीकरण', bn: 'সদস্যতা নবায়ন' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: { en: 'Every check-in = 1 point', hi: 'हर चेक-इन = 1 पॉइंट', bn: 'প্রতি চেক-ইন = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 2, birthdayBonus: 5, referralBonus: 5 },
        defaultReward: { title: { en: 'Free PT session', hi: 'मुफ़्त PT सेशन', bn: 'ফ্রি পিটি সেশন' }, pointsCost: 15 },
      },
      {
        id: 'spend_10',
        label: { en: '₹100 spent = 5 points', hi: '₹100 खर्च = 5 पॉइंट', bn: '₹১০০ খরচ = ৫ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 10, birthdayBonus: 15, referralBonus: 20 },
        defaultReward: { title: { en: '1-week guest pass', hi: '1-सप्ताह गेस्ट पास', bn: '১ সপ্তাহের গেস্ট পাস' }, pointsCost: 50 },
      },
      {
        id: 'streak_20',
        label: { en: '20 workouts = protein shake / tee', hi: '20 वर्कआउट = विशेष उपहार', bn: '২০ ওয়ার্কআউট = বিশেষ উপহার' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 0, birthdayBonus: 5, referralBonus: 3 },
        defaultReward: { title: { en: 'Free gym T-shirt or shake', hi: 'मुफ़्त जिम टी-शर्ट या शेक', bn: 'ফ্রি জিম টি-শার্ট বা শেক' }, pointsCost: 20 },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 2, birthdayBonus: 5, referralBonus: 5 },
    websiteTheme: { template: 'bold', accent: '#0B6B5D' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'gallery', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Memberships', name: { en: 'Monthly Gym Plan', hi: 'मासिक जिम प्लान', bn: 'মাসিক জিম প্ল্যান' }, price: 1200, attrs: { duration_months: 1, perks: ['Cardio & Weights', 'Morning & Evening'] } },
      { group: 'Memberships', name: { en: 'Quarterly Fitness Plan', hi: 'तिमाही फिटनेस प्लान', bn: 'ত্রৈমাসিক ফিটনেস প্ল্যান' }, price: 3200, attrs: { duration_months: 3, perks: ['Diet guidance', 'Locker access'] } },
      { group: 'Batches', name: { en: 'Morning Yoga Batch', hi: 'सुबह का योग बैच', bn: 'সকালের যোগা ব্যাচ' }, price: 900, attrs: { duration_months: 1, perks: ['6:30 AM – 7:30 AM'] } },
    ],
    messageTemplates: [
      ...COMMON_TEMPLATES,
      {
        key: 'renewal_due',
        title: { en: 'Renewal reminder', hi: 'नवीनीकरण रिमाइंडर', bn: 'নবায়ন রিমাইন্ডার' },
        body: {
          en: 'Hi {name}, your membership at {shop} ends on {date}. Renew this week and keep your streak going!',
          hi: 'नमस्ते {name}, {shop} में आपकी सदस्यता {date} को समाप्त हो रही है। इस सप्ताह नवीनीकरण करें!',
          bn: 'নমস্কার {name}, {shop}-এ আপনার মেম্বারশিপ {date} তারিখে শেষ হচ্ছে। এই সপ্তাহেই রিনিউ করুন!',
        },
      },
    ],
    qrPosterCopy: {
      en: 'Scan for plans, trial & check-in points',
      hi: 'प्लान, ट्रायल और पॉइंट्स के लिए स्कैन करें',
      bn: 'প্ল্যান, ট্রায়াল ও পয়েন্টের জন্য স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_booking',
    ctaLabel: { en: 'Free trial / Join on WhatsApp', hi: 'फ़्री ट्रायल / जुड़ें WhatsApp पर', bn: 'ফ্রি ট্রায়াল / যোগ দিন WhatsApp-এ' },
    extraFields: ['timetable'],
  },
  grocery: {
    id: 'grocery',
    icon: 'shopping_basket',
    label: { en: 'Grocery or kirana', hi: 'किराना / सुपरमार्केट', bn: 'মুদি / কিরানা / সুপারমার্কেট' },
    tagline: {
      en: 'Product list, WhatsApp grocery orders, monthly buyer rewards',
      hi: 'सामान सूची, WhatsApp पर लिस्ट भेजें, मासिक ग्राहक इनाम',
      bn: 'পণ্যের তালিকা, WhatsApp-এ অর্ডার লিস্ট, মাসিক ক্রেতা পুরস্কার',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_order', 'offers_board'],
    itemKind: 'product',
    itemsPage: 'catalog',
    itemsLabel: { en: 'Products', hi: 'सामान', bn: 'পণ্য' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Order', hi: 'ऑर्डर', bn: 'অর্ডার' },
    },
    loyaltyPresets: [
      {
        id: 'spend_5',
        recommended: true,
        label: { en: '₹100 spent = 5 points', hi: '₹100 खर्च = 5 पॉइंट', bn: '₹১০০ খরচ = ৫ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 10, referralBonus: 10 },
        defaultReward: { title: { en: '₹50 off your basket', hi: 'बिल पर ₹50 छूट', bn: 'বিলে ₹৫০ ছাড়' }, pointsCost: 50 },
      },
      {
        id: 'visit_1',
        label: { en: 'Every order = 1 point', hi: 'हर ऑर्डर = 1 पॉइंट', bn: 'প্রতি অর্ডার = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: '₹100 off monthly ration', hi: 'मासिक राशन पर ₹100 छूट', bn: 'মাসিক রেশনে ₹১০০ ছাড়' }, pointsCost: 10 },
      },
      {
        id: 'spend_10',
        label: { en: '₹100 spent = 10 points', hi: '₹100 खर्च = 10 पॉइंट', bn: '₹১০০ খরচ = ১০ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 20, referralBonus: 20 },
        defaultReward: { title: { en: 'Free 1 kg sugar or oil pouch', hi: '1 किलो चीनी मुफ़्त', bn: '১ কেজি চিনি ফ্রি' }, pointsCost: 80 },
      },
    ],
    defaultRules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 10, referralBonus: 10 },
    websiteTheme: { template: 'clean', accent: '#0B6B5D' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Staples', name: { en: 'Chakki Fresh Atta (5 kg)', hi: 'चक्की आटा (5 kg)', bn: 'চक्की আটা (৫ কেজি)' }, price: 245, attrs: { unit: '5 kg', in_stock: true } },
      { group: 'Staples', name: { en: 'Toor Dal (1 kg)', hi: 'अरहर दाल (1 kg)', bn: 'অড়হর ডাল (১ কেজি)' }, price: 165, attrs: { unit: '1 kg', in_stock: true } },
      { group: 'Oils', name: { en: 'Mustard Oil (1 L)', hi: 'सरसों तेल (1 L)', bn: 'সর্ষের তেল (১ লি)' }, price: 175, attrs: { unit: '1 L', in_stock: true } },
      { group: 'Dairy', name: { en: 'Fresh Toned Milk (1 L)', hi: 'ताज़ा दूध (1 L)', bn: 'তাজা দুধ (১ লি)' }, price: 56, attrs: { unit: '1 L', in_stock: true } },
    ],
    messageTemplates: COMMON_TEMPLATES,
    qrPosterCopy: {
      en: 'Scan to browse items & earn rewards',
      hi: 'सामान देखने और रिवॉर्ड्स के लिए स्कैन करें',
      bn: 'পণ্য দেখতে ও রিওয়ার্ডস পেতে স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_order',
    ctaLabel: { en: 'Send my list on WhatsApp', hi: 'WhatsApp पर लिस्ट भेजें', bn: 'WhatsApp-এ তালিকা পাঠান' },
    extraFields: [],
  },
  boutique: {
    id: 'boutique',
    icon: 'checkroom',
    label: { en: 'Clothing or boutique', hi: 'कपड़े / बुटीक / ज्वैलरी', bn: 'পোশাক / বুটিক / গয়না' },
    tagline: {
      en: 'Catalog with photos, WhatsApp item enquiries, VIP rewards',
      hi: 'फ़ोटो कैटलॉग, WhatsApp पूछताछ, VIP रिवॉर्ड्स',
      bn: 'ছবির ক্যাটালগ, WhatsApp অনুসন্ধান, VIP রিওয়ার্ডস',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_enquiry', 'gallery'],
    itemKind: 'product',
    itemsPage: 'catalog',
    itemsLabel: { en: 'Catalog', hi: 'कैटलॉग', bn: 'ক্যাটালগ' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Visit', hi: 'खरीदारी', bn: 'কেনাকাটা' },
    },
    loyaltyPresets: [
      {
        id: 'spend_10',
        recommended: true,
        label: { en: '₹100 spent = 10 points', hi: '₹100 खर्च = 10 पॉइंट', bn: '₹১০০ খরচ = ১০ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 25, referralBonus: 25 },
        defaultReward: { title: { en: '₹250 off next outfit', hi: 'अगले कपड़ों पर ₹250 छूट', bn: 'পরবর্তী পোশাকে ₹২৫০ ছাড়' }, pointsCost: 100 },
      },
      {
        id: 'visit_1',
        label: { en: 'Every purchase = 1 point', hi: 'हर खरीदारी = 1 पॉइंट', bn: 'প্রতি কেনাকাটা = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free minor alteration', hi: 'मुफ़्त अल्टरेशन', bn: 'ফ্রি অল্টারেশন' }, pointsCost: 3 },
      },
      {
        id: 'vip_200',
        label: { en: '₹100 = 5 pts (VIP club)', hi: '₹100 = 5 पॉइंट (VIP क्लब)', bn: '₹১০০ = ৫ পয়েন্ট (VIP ক্লাব)' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 10, birthdayBonus: 20, referralBonus: 20 },
        defaultReward: { title: { en: '₹500 festive voucher', hi: '₹500 त्योहार वाउचर', bn: '₹৫০০ উৎসব ভাউচার' }, pointsCost: 150 },
      },
    ],
    defaultRules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 25, referralBonus: 25 },
    websiteTheme: { template: 'warm', accent: '#9D174D' },
    websiteSections: ['hero', 'items', 'gallery', 'about', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Ethnic Wear', name: { en: 'Handblock Cotton Kurti', hi: 'कॉटन कुर्ती सेट', bn: 'কটন কুর্তি সেট' }, price: 1199, attrs: { unit: 'piece', in_stock: true } },
      { group: 'Festive', name: { en: 'Silk Blend Saree', hi: 'सिल्क साड़ी', bn: 'সিল্ক শাড়ি' }, price: 2499, attrs: { unit: 'piece', in_stock: true } },
      { group: 'Jewellery', name: { en: 'Oxidised Silver Jhumkas', hi: 'सिल्वर झुमका', bn: 'সিলভার ঝুমকো' }, price: 349, attrs: { unit: 'pair', in_stock: true } },
    ],
    messageTemplates: COMMON_TEMPLATES,
    qrPosterCopy: {
      en: 'Scan to view collection & rewards',
      hi: 'कलेक्शन और रिवॉर्ड्स के लिए स्कैन करें',
      bn: 'কালেকশন ও রিওয়ার্ডস দেখতে স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_enquiry',
    ctaLabel: { en: 'Ask about this item on WhatsApp', hi: 'WhatsApp पर पूछें', bn: 'WhatsApp-এ জিজ্ঞাসা করুন' },
    extraFields: [],
  },
  repair: {
    id: 'repair',
    icon: 'wrench',
    label: { en: 'Repair and service', hi: 'रिपेयर / गैराज / कार वॉश', bn: 'রিপেয়ার / গ্যারেজ / কার ওয়াশ' },
    tagline: {
      en: 'Services & quotes on WhatsApp, next-service reminders',
      hi: 'सेवाएं, WhatsApp कोटेशन, अगली सर्विस रिमाइंडर',
      bn: 'পরিষেবা, WhatsApp কোটেশন, পরবর্তী সার্ভিস রিমাইন্ডার',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_enquiry', 'memberships'],
    itemKind: 'service',
    itemsPage: 'services',
    itemsLabel: { en: 'Services', hi: 'सेवाएं', bn: 'পরিষেবা' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Service', hi: 'सर्विस', bn: 'সার্ভিস' },
      renewalLabel: { en: 'Next service due', hi: 'अगली सर्विस तारीख', bn: 'পরবর্তী সার্ভিস তারিখ' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: { en: 'Every service = 1 point', hi: 'हर सर्विस = 1 पॉइंट', bn: 'প্রতি সার্ভিস = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free screen guard or wash', hi: 'मुफ़्त स्क्रीन गार्ड या वॉश', bn: 'ফ্রি স্ক্রিন গার্ড বা ওয়াশ' }, pointsCost: 4 },
      },
      {
        id: 'spend_5',
        label: { en: '₹100 spent = 5 points', hi: '₹100 खर्च = 5 पॉइंट', bn: '₹১০০ খরচ = ৫ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 10, referralBonus: 10 },
        defaultReward: { title: { en: '₹200 off service labour', hi: 'लेबर चार्ज पर ₹200 छूट', bn: 'সার্ভিস চার্জে ₹২০০ ছাড়' }, pointsCost: 40 },
      },
      {
        id: 'fourth_check',
        label: { en: '3 services = free check-up', hi: '3 सर्विस = मुफ़्त जांच', bn: '৩ সার্ভিস = ফ্রি চেক-আপ' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 0, birthdayBonus: 1, referralBonus: 1 },
        defaultReward: { title: { en: 'Free diagnostic & cleaning', hi: 'मुफ़्त जांच व सफाई', bn: 'ফ্রি চেক-আপ ও ক্লিনিং' }, pointsCost: 3 },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
    websiteTheme: { template: 'clean', accent: '#1D4ED8' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Phone & Laptop', name: { en: 'Screen / Battery Replacement', hi: 'स्क्रीन / बैटरी बदलना', bn: 'স্ক্রিন / ব্যাটারি বদল' }, price: 999, attrs: { duration_min: 45, from: true } },
      { group: 'Appliance', name: { en: 'AC Jet Service & Gas Check', hi: 'AC जेट सर्विस', bn: 'AC জেট সার্ভিস' }, price: 599, attrs: { duration_min: 60, from: true } },
      { group: 'Auto', name: { en: 'Car Foam Wash & Interior', hi: 'कार फोम वॉश', bn: 'কার ফোম ওয়াশ' }, price: 450, attrs: { duration_min: 40, from: false } },
    ],
    messageTemplates: [
      ...COMMON_TEMPLATES,
      {
        key: 'service_due',
        title: { en: 'Service due', hi: 'सर्विस रिमाइंडर', bn: 'সার্ভিস রিমাইন্ডার' },
        body: {
          en: 'Hi {name}, your {item} is due for service around {date} at {shop}. Reply on WhatsApp to book a slot!',
          hi: 'नमस्ते {name}, {shop} पर आपकी {item} सर्विस {date} को देय है। स्लॉट बुक करने के लिए WhatsApp करें!',
          bn: 'নমস্কার {name}, {shop}-এ আপনার {item} সার্ভিসের সময় হয়েছে ({date})। বুক করতে WhatsApp করুন!',
        },
      },
    ],
    qrPosterCopy: {
      en: 'Scan for services, quote & rewards',
      hi: 'सेवाओं और कोटेशन के लिए स्कैन करें',
      bn: 'পরিষেবা ও কোটেশনের জন্য স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_enquiry',
    ctaLabel: { en: 'Get a quote on WhatsApp', hi: 'WhatsApp पर कोटेशन पाएं', bn: 'WhatsApp-এ কোটেশন নিন' },
    extraFields: [],
  },
  tuition: {
    id: 'tuition',
    icon: 'graduation_cap',
    label: { en: 'Tuition or classes', hi: 'ट्यूशन / कोचिंग / क्लास', bn: 'টিউশন / কোচিং / ক্লাস' },
    tagline: {
      en: 'Course batches, WhatsApp parent enquiries, fee/attendance loyalty',
      hi: 'बैच और समय, अभिभावक पूछताछ WhatsApp पर',
      bn: 'ব্যাচ ও সময়সূচি, অভিভাবকদের WhatsApp অনুসন্ধান',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_enquiry', 'timetable'],
    itemKind: 'course',
    itemsPage: 'courses',
    itemsLabel: { en: 'Courses', hi: 'कोर्स', bn: 'কোর্স' },
    words: {
      customerWord: { en: 'Student', hi: 'छात्र', bn: 'শিক্ষার্থী' },
      visitWord: { en: 'Class', hi: 'क्लास', bn: 'ক্লাস' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: { en: 'Every class / fee = 1 point', hi: 'हर क्लास / फ़ीस = 1 पॉइंट', bn: 'প্রতি ক্লাস / ফি = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 0, referralBonus: 2 },
        defaultReward: { title: { en: 'Free practice workbook', hi: 'मुफ़्त अभ्यास पुस्तिका', bn: 'ফ্রি প্র্যাকটিস ওয়ার্কবুক' }, pointsCost: 10 },
      },
      {
        id: 'referral_2',
        label: { en: 'Refer a classmate = 2 pts', hi: 'सहपाठी रेफ़र = 2 पॉइंट', bn: 'সহপাঠী রেফার = ২ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 0, referralBonus: 2 },
        defaultReward: { title: { en: '₹300 off next month fee', hi: 'अगले महीने की फ़ीस में ₹300 छूट', bn: 'পরবর্তী মাসের ফিতে ₹৩০০ ছাড়' }, pointsCost: 15 },
      },
      {
        id: 'spend_5',
        label: { en: '₹100 fee = 5 points', hi: '₹100 फ़ीस = 5 पॉइंट', bn: '₹১০০ ফি = ৫ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 0, referralBonus: 10 },
        defaultReward: { title: { en: 'Free mock test series', hi: 'मुफ़्त मॉक टेस्ट सीरीज़', bn: 'ফ্রি মক টেস্ট সিরিজ' }, pointsCost: 50 },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 0, referralBonus: 2 },
    websiteTheme: { template: 'clean', accent: '#1D4ED8' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'School', name: { en: 'Class 9–10 Maths & Science', hi: 'कक्षा 9–10 गणित व विज्ञान', bn: 'নবম–দশম অঙ্ক ও বিজ্ঞান' }, price: 1500, attrs: { timing: 'Mon/Wed/Fri 5 PM', mode: 'offline', level: 'Class 9-10' } },
      { group: 'Skills', name: { en: 'Spoken English Batch', hi: 'स्पोकन इंग्लिश बैच', bn: 'স্পোকেন ইংলিশ ব্যাচ' }, price: 1200, attrs: { timing: 'Tue/Thu/Sat 6 PM', mode: 'hybrid', level: 'All levels' } },
      { group: 'Board Prep', name: { en: 'Board Exam Crash Course', hi: 'बोर्ड परीक्षा क्रैश कोर्स', bn: 'বোর্ড পরীক্ষার ক্র্যাশ কোর্স' }, price: 2500, attrs: { timing: 'Daily 4 PM', mode: 'offline', level: 'Class 12' } },
    ],
    messageTemplates: [
      COMMON_TEMPLATES[0],
      COMMON_TEMPLATES[1],
      COMMON_TEMPLATES[3],
      {
        key: 'new_batch',
        title: { en: 'New batch', hi: 'नया बैच', bn: 'নতুন ব্যাচ' },
        body: {
          en: 'Namaste {name}, new batch admissions are open at {shop}. Reply on WhatsApp for timings!',
          hi: 'नमस्ते {name}, {shop} में नए बैच शुरू हो रहे हैं। समय जानने के लिए WhatsApp करें!',
          bn: 'নমস্কার {name}, {shop}-এ নতুন ব্যাচের ভর্তি চলছে। সময় জানতে WhatsApp করুন!',
        },
      },
    ],
    qrPosterCopy: {
      en: 'Scan for batches, timings & parent updates',
      hi: 'बैच और समय जानने के लिए स्कैन करें',
      bn: 'ব্যাচ ও সময়সূচি জানতে স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_enquiry',
    ctaLabel: { en: 'Enquire on WhatsApp', hi: 'WhatsApp पर पूछताछ करें', bn: 'WhatsApp-এ জিজ্ঞাসা করুন' },
    extraFields: ['timetable'],
    legalNotes: {
      en: 'Parent or guardian consent required. Never collect a child’s birthday or photo. Have this reviewed by a lawyer.',
      hi: 'अभिभावक की सहमति आवश्यक है। बच्चे का जन्मदिन या फ़ोटो न लें। वकील से समीक्षा कराएं।',
      bn: 'অভিভাবকের সম্মতি আবশ্যক। শিশুর জন্মদিন বা ছবি সংগ্রহ করবেন না। আইনজীবীর মাধ্যমে যাচাই করুন।',
    },
  },
  pharmacy: {
    id: 'pharmacy',
    icon: 'local_pharmacy',
    label: { en: 'Pharmacy or medical', hi: 'फ़ार्मेसी / मेडिकल स्टोर', bn: 'ফার্মেসি / ওষুধের দোকান' },
    tagline: {
      en: 'Over-the-counter wellness catalog & direct WhatsApp chat (no health data stored)',
      hi: 'ओवर-द-काउंटर वेलनेस कैटलॉग और सीधा WhatsApp चैट (कोई स्वास्थ्य डेटा नहीं)',
      bn: 'ওভার-দ্য-কাউন্টার ওয়েলনেস ক্যাটালগ ও সরাসরি WhatsApp চ্যাট (কোনো স্বাস্থ্য তথ্য নয়)',
    },
    modules: ['loyalty', 'website', 'offers_board', 'whatsapp_enquiry'],
    itemKind: 'offer',
    itemsPage: null,
    itemsLabel: { en: 'OTC Categories', hi: 'वेलनेस श्रेणियां', bn: 'ওয়েলনেস বিভাগ' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Visit', hi: 'विज़िट', bn: 'ভিজিট' },
    },
    loyaltyPresets: [
      {
        id: 'spend_5',
        recommended: true,
        label: { en: '₹100 wellness = 5 points', hi: '₹100 खरीदारी = 5 पॉइंट', bn: '₹১০০ কেনাকাটা = ৫ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 10, referralBonus: 10 },
        defaultReward: { title: { en: '₹50 off OTC & wellness', hi: 'वेलनेस उत्पादों पर ₹50 छूट', bn: 'ওয়েলনেস পণ্যে ₹৫০ ছাড়' }, pointsCost: 40 },
      },
      {
        id: 'visit_1',
        label: { en: 'Every visit = 1 point', hi: 'हर विज़िट = 1 पॉइंट', bn: 'প্রতি ভিজিট = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free BP / sugar check', hi: 'मुफ़्त BP / शुगर जांच', bn: 'ফ্রি BP / সুগার চেক' }, pointsCost: 5 },
      },
      {
        id: 'senior_10',
        label: { en: '₹100 = 10 pts wellness', hi: '₹100 = 10 पॉइंट', bn: '₹১০০ = ১০ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 15, referralBonus: 10 },
        defaultReward: { title: { en: '₹100 off vitamins & care', hi: 'विटामिन पर ₹100 छूट', bn: 'ভিটামিনে ₹১০০ ছাড়' }, pointsCost: 80 },
      },
    ],
    defaultRules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 5, welcomeBonus: 5, birthdayBonus: 10, referralBonus: 10 },
    websiteTheme: { template: 'clean', accent: '#0B6B5D' },
    websiteSections: ['hero', 'about', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Store Offers', name: { en: 'Senior Citizen Wellness Saving', hi: 'वरिष्ठ नागरिक विशेष छूट', bn: 'প্রবীণ নাগরিক বিশেষ ছাড়' }, price: 0, attrs: { valid_until: 'All month' } },
      { group: 'Store Offers', name: { en: 'Weekend BP & Sugar Check', hi: 'सप्ताहांत BP व शुगर जांच', bn: 'সাপ্তাহিক BP ও সুগার চেক' }, price: 0, attrs: { valid_until: 'Sat-Sun' } },
    ],
    messageTemplates: COMMON_TEMPLATES,
    qrPosterCopy: {
      en: 'Scan to message on WhatsApp & earn wellness points',
      hi: 'WhatsApp संदेश और पॉइंट्स के लिए स्कैन करें',
      bn: 'WhatsApp মেসেজ ও পয়েন্টের জন্য স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_enquiry',
    ctaLabel: { en: 'Contact on WhatsApp', hi: 'WhatsApp पर संपर्क करें', bn: 'WhatsApp-এ যোগাযোগ করুন' },
    extraFields: [],
    legalNotes: {
      en: 'Over-the-counter info only. This website does not provide medical advice and stores zero prescriptions or health data.',
      hi: 'केवल OTC जानकारी। यह वेबसाइट चिकित्सकीय सलाह नहीं देती और कोई स्वास्थ्य डेटा सहेजती नहीं है।',
      bn: 'শুধুমাত্র OTC তথ্য। এই ওয়েবসাইট কোনো চিকিৎসা পরামর্শ দেয় না এবং স্বাস্থ্য তথ্য সংরক্ষণ করে না।',
    },
  },
  other: {
    id: 'other',
    icon: 'store',
    label: { en: 'Other shop or service', hi: 'अन्य दुकान या सेवा', bn: 'অন্যান্য দোকান বা পরিষেবা' },
    tagline: {
      en: 'Simple catalog, WhatsApp enquiries, customer rewards',
      hi: 'सरल कैटलॉग, WhatsApp पूछताछ, ग्राहक रिवॉर्ड्स',
      bn: 'সহজ ক্যাটালগ, WhatsApp অনুসন্ধান, গ্রাহক রিওয়ার্ডস',
    },
    modules: ['loyalty', 'website', 'items', 'whatsapp_enquiry'],
    itemKind: 'product',
    itemsPage: 'catalog',
    itemsLabel: { en: 'Catalog', hi: 'कैटलॉग', bn: 'ক্যাটালগ' },
    words: {
      customerWord: { en: 'Customer', hi: 'ग्राहक', bn: 'গ্রাহক' },
      visitWord: { en: 'Visit', hi: 'विज़िट', bn: 'ভিজিট' },
    },
    loyaltyPresets: [
      {
        id: 'visit_1',
        recommended: true,
        label: { en: 'Every visit = 1 point', hi: 'हर विज़िट = 1 पॉइंट', bn: 'প্রতি ভিজিট = ১ পয়েন্ট' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: '₹100 off your bill', hi: 'बिल पर ₹100 छूट', bn: 'বিলে ₹১০০ ছাড়' }, pointsCost: 5 },
      },
      {
        id: 'spend_10',
        label: { en: '₹100 spent = 10 points', hi: '₹100 खर्च = 10 पॉइंट', bn: '₹১০০ খরচ = ১০ পয়েন্ট' },
        rules: { mode: 'spend', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 10, birthdayBonus: 20, referralBonus: 20 },
        defaultReward: { title: { en: '₹200 off purchase', hi: 'खरीदारी पर ₹200 छूट', bn: 'কেনাকাটায় ₹২০০ ছাড়' }, pointsCost: 100 },
      },
      {
        id: 'tenth_gift',
        label: { en: '10 visits = surprise gift', hi: '10 विज़िट = सरप्राइज़ उपहार', bn: '১০ ভিজিট = সারপ্রাইজ উপহার' },
        rules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
        defaultReward: { title: { en: 'Free loyalty gift', hi: 'मुफ़्त लॉयल्टी उपहार', bn: 'ফ্রি লয়্যালটি উপহার' }, pointsCost: 10 },
      },
    ],
    defaultRules: { mode: 'visit', pointsPerVisit: 1, pointsPer100Inr: 10, welcomeBonus: 1, birthdayBonus: 2, referralBonus: 2 },
    websiteTheme: { template: 'warm', accent: '#0B6B5D' },
    websiteSections: ['hero', 'items', 'about', 'hours', 'rewards', 'contact'],
    starterPacks: [
      { group: 'Popular', name: { en: 'Popular Item / Service', hi: 'लोकप्रिय सेवा / उत्पाद', bn: 'জনপ্রিয় আইটেম' }, price: 250, attrs: { in_stock: true } },
    ],
    messageTemplates: COMMON_TEMPLATES,
    qrPosterCopy: {
      en: 'Scan to browse & get rewards',
      hi: 'देखने और रिवॉर्ड्स पाने के लिए स्कैन करें',
      bn: 'দেখতে ও রিওয়ার্ডস পেতে স্ক্যান করুন',
    },
    ctaMode: 'whatsapp_enquiry',
    ctaLabel: { en: 'Ask on WhatsApp', hi: 'WhatsApp पर पूछें', bn: 'WhatsApp-এ জিজ্ঞাসা করুন' },
    extraFields: [],
  },
};

export function getBusinessType(raw: string | null | undefined): BusinessTypeDef {
  if (raw && raw in BUSINESS_TYPES) {
    return BUSINESS_TYPES[raw as BusinessTypeId];
  }
  return BUSINESS_TYPES.other;
}
