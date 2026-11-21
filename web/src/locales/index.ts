import enDiy from './en/diy.json';
import { DiyLocale } from './types';

export * from './types';

export const DEFAULT_LOCALE = 'en';

export const LOCALES: Record<string, DiyLocale> = {
  en: enDiy as unknown as DiyLocale,
};

export function getDiyLocale(lang?: string): DiyLocale {
  if (lang && LOCALES[lang]) {
    return LOCALES[lang];
  }
  if (lang) {
    const prefix = lang.split('-')[0].toLowerCase();
    if (LOCALES[prefix]) {
      return LOCALES[prefix];
    }
  }
  return LOCALES[DEFAULT_LOCALE];
}
