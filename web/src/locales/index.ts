import enDiy from './en/diy.json';
import lusDiy from './lus/diy.json';
import { DiyLocale } from './types';

export * from './types';

export const DEFAULT_LOCALE = 'en';

export const DIY_LANGUAGES = [
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'lus', label: 'Mizo', shortLabel: 'Mizo' },
] as const;

export type DiyLanguageCode = (typeof DIY_LANGUAGES)[number]['code'];

export const LOCALES: Record<string, DiyLocale> = {
  en: enDiy as unknown as DiyLocale,
  lus: lusDiy as unknown as DiyLocale,
  mz: lusDiy as unknown as DiyLocale,
  mizo: lusDiy as unknown as DiyLocale,
};

export function normalizeDiyLocale(lang?: string): DiyLanguageCode {
  if (!lang) return DEFAULT_LOCALE;
  const lower = lang.toLowerCase();
  if (lower === 'lus' || lower.startsWith('lus-') || lower === 'mz' || lower === 'mizo') {
    return 'lus';
  }
  return DEFAULT_LOCALE;
}

export function getDiyLocale(lang?: string): DiyLocale {
  const code = normalizeDiyLocale(lang);
  return LOCALES[code] || LOCALES[DEFAULT_LOCALE];
}
