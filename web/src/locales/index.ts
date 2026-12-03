import enDiy from './en/diy.json';
import { DiyLocale } from './types';

export * from './types';

export const DEFAULT_LOCALE = 'en';

export const LOCALES: Record<string, DiyLocale> = {
  en: enDiy as unknown as DiyLocale,
};

export function getDiyLocale(_lang?: string): DiyLocale {
  return LOCALES[DEFAULT_LOCALE];
}
