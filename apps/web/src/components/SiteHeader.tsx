import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider.js';
import { AccountMenu } from './AccountMenu.js';

type Theme = 'light' | 'dark';

// Keep the original key so existing landing-page preferences carry over.
const themeKey = 'lootdrop.landing-theme';
const darkPreference = '(prefers-color-scheme: dark)';

function readTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Fall back to the system preference when storage is unavailable.
  }
  return window.matchMedia?.(darkPreference).matches ? 'dark' : 'light';
}

export function SiteHeader() {
  const [theme, setTheme] = useState(readTheme);
  const { pathname } = useLocation();
  const { state } = useAuth();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const system = window.matchMedia?.(darkPreference);
    const syncTheme = () => setTheme(readTheme());
    const syncStorage = (event: StorageEvent) => {
      if (event.key === themeKey || event.key === null) syncTheme();
    };
    system?.addEventListener('change', syncTheme);
    window.addEventListener('storage', syncStorage);
    return () => {
      system?.removeEventListener('change', syncTheme);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      window.localStorage.setItem(themeKey, next);
    } catch {
      // Keep the theme for this visit when storage is unavailable.
    }
  }

  const brand = (
    <>
      <span className="site-mark" aria-hidden="true" />
      LootDrop
    </>
  );

  return (
    <header className="site-header">
      <div className="site-header-inner">
        {pathname === '/' ? (
          <span className="site-brand">{brand}</span>
        ) : (
          <Link className="site-brand" to="/" aria-label="LootDrop home">
            {brand}
          </Link>
        )}
        <button
          className="theme-toggle"
          type="button"
          aria-pressed={theme === 'dark'}
          onClick={toggleTheme}
        >
          <span aria-hidden="true">◐</span>
          Dark mode
        </button>
        {state.status === 'authenticated' ? <AccountMenu /> : null}
      </div>
    </header>
  );
}
