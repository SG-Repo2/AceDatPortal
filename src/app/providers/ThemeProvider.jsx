import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

const ThemeContext = createContext();

/**
 * Determines the default theme based on the current route.
 * - Application coaching pages (/coach/farwa/*, /coach/app/*) default to 'light'
 * - Everything else defaults to 'dark'
 */
function getRouteDefault(pathname) {
  if (pathname.startsWith('/coach/farwa') || pathname.startsWith('/coach/app')) return 'light';
  return 'dark';
}

const STORAGE_KEY = 'acedat-theme';

export function ThemeProvider({ children }) {
  const location = useLocation();
  const [theme, setThemeState] = useState(() => {
    // Check localStorage for an explicit user preference
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    // Otherwise, use route-based default
    return getRouteDefault(window.location.pathname);
  });

  // Track whether the user has explicitly chosen a theme in this session
  const [userExplicit, setUserExplicit] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) !== null;
  });

  // If user hasn't explicitly chosen, auto-switch when navigating between portals
  useEffect(() => {
    if (!userExplicit) {
      setThemeState(getRouteDefault(location.pathname));
    }
  }, [location.pathname, userExplicit]);

  // Apply theme to <html> element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem(STORAGE_KEY, next);
      setUserExplicit(true);
      return next;
    });
  }, []);

  const setTheme = useCallback((t) => {
    if (t === 'dark' || t === 'light') {
      setThemeState(t);
      localStorage.setItem(STORAGE_KEY, t);
      setUserExplicit(true);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
