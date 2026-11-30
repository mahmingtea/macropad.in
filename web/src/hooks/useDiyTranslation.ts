import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  getDiyLocale,
  normalizeDiyLocale,
  DEFAULT_LOCALE,
  DiyLocale,
  DiyLanguageCode,
} from '../locales';

const STORAGE_KEY = 'macropad_lang';
const LOCALE_CHANGE_EVENT = 'diy-locale-change';

function resolveInitialLocale(requestedLocale?: string): DiyLanguageCode {
  if (requestedLocale) return normalizeDiyLocale(requestedLocale);
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return normalizeDiyLocale(stored);
    if (navigator.language) return normalizeDiyLocale(navigator.language);
  }
  return DEFAULT_LOCALE;
}

export function useDiyTranslation(requestedLocale?: string) {
  const [currentLocale, setCurrentLocale] = useState<DiyLanguageCode>(() =>
    resolveInitialLocale(requestedLocale)
  );

  useEffect(() => {
    const handleSync = () => {
      setCurrentLocale(resolveInitialLocale(requestedLocale));
    };
    window.addEventListener(LOCALE_CHANGE_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [requestedLocale]);

  const setLocale = useCallback((nextLang: DiyLanguageCode) => {
    const normalized = normalizeDiyLocale(nextLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, normalized);
      window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
    }
    setCurrentLocale(normalized);
  }, []);

  const t: DiyLocale = useMemo(() => {
    return getDiyLocale(requestedLocale || currentLocale);
  }, [requestedLocale, currentLocale]);

  return { t, locale: currentLocale, setLocale };
}

export default useDiyTranslation;
