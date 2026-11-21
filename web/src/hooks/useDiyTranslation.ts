import { useState, useMemo } from 'react';
import { getDiyLocale, DEFAULT_LOCALE, DiyLocale } from '../locales';

export function useDiyTranslation(requestedLocale?: string) {
  const [currentLocale] = useState<string>(() => {
    if (requestedLocale) return requestedLocale;
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('macropad_lang');
      if (stored) return stored;
      if (navigator.language) return navigator.language;
    }
    return DEFAULT_LOCALE;
  });

  const t: DiyLocale = useMemo(() => {
    return getDiyLocale(requestedLocale || currentLocale);
  }, [requestedLocale, currentLocale]);

  return { t, locale: currentLocale };
}

export default useDiyTranslation;
