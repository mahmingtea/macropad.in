import { useState, useEffect, useCallback } from 'react';

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

/**
 * Manages light/dark color theme state synced with document data-theme and localStorage.
 * Defaults to the OS light/dark preference until the user explicitly toggles it.
 */
export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const userToggled = localStorage.getItem('macropad_user_toggled_theme');
    if (userToggled) {
      const saved = localStorage.getItem('macropad_theme');
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    }
    return getSystemTheme();
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('macropad_theme', theme);
    const metaTag = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (metaTag) {
      metaTag.content = theme;
    }
  }, [theme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mediaQuery) return;
    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('macropad_user_toggled_theme')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    localStorage.setItem('macropad_user_toggled_theme', 'true');
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggleTheme };
}
