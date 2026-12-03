import { useMemo } from 'react';
import { getDiyLocale, DEFAULT_LOCALE, DiyLocale } from '../locales';

export function useDiyTranslation(requestedLocale?: string) {
  const locale = requestedLocale || DEFAULT_LOCALE;
  const t: DiyLocale = useMemo(() => getDiyLocale(locale), [locale]);
  return { t, locale };
}

export default useDiyTranslation;
