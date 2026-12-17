import en from '../../src/i18n/en.json' with { type: 'json' };
import hi from '../../src/i18n/hi.json' with { type: 'json' };
import bn from '../../src/i18n/bn.json' with { type: 'json' };

export type LangCode = 'en' | 'hi' | 'bn';

const DICTIONARIES: Record<LangCode, Record<string, string>> = { en, hi, bn };

export function normalizeLang(raw: string | null | undefined): LangCode {
  if (raw === 'hi' || raw === 'bn') return raw;
  return 'en';
}

export function getMessages(lang: LangCode): Record<string, string> {
  return DICTIONARIES[lang] ?? en;
}
