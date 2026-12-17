import en from './i18n_en.ts';
import hi from './i18n_hi.ts';
import bn from './i18n_bn.ts';

export type LangCode = 'en' | 'hi' | 'bn';

const DICTIONARIES: Record<LangCode, Record<string, string>> = { en, hi, bn };

export function normalizeLang(raw: string | null | undefined): LangCode {
  if (raw === 'hi' || raw === 'bn') return raw;
  return 'en';
}

export function getMessages(lang: LangCode): Record<string, string> {
  return DICTIONARIES[lang] ?? en;
}
