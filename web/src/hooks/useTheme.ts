import { useState, useEffect, useCallback } from 'react';

/**
 * Manages light/dark color theme state synced with document data-theme and localStorage.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    const userToggled = localStorage.getItem('macropad_user_toggled_theme');
    if (userToggled) {
      return localStorage.getItem('macropad_theme') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('macropad_theme', theme);
    const metaTag = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (metaTag) {
      metaTag.content = theme;
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    localStorage.setItem('macropad_user_toggled_theme', 'true');
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggleTheme };
}
