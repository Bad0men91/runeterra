import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeMode = 'dark' | 'light' | 'high-contrast';

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  toggleReducedMotion: () => void;
  vfxDisabled: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('runeterra_theme') as ThemeMode;
        if (saved && ['dark', 'light', 'high-contrast'].includes(saved)) {
          return saved;
        }
      }
    } catch {
      // Ignore storage access restrictions
    }
    return 'dark'; // High-fantasy Hextech obsidian default
  });

  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('runeterra_reduced_motion');
        if (saved === 'true' || saved === 'false') {
          return saved === 'true';
        }
        if (window.matchMedia) {
          return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
      }
    } catch {
      // Ignore storage access restrictions
    }
    return false;
  });

  const vfxDisabled = reducedMotion || theme === 'high-contrast';

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('runeterra_theme', newTheme);
      }
    } catch {
      // Ignore storage access restrictions
    }
  };

  const setReducedMotion = (val: boolean) => {
    setReducedMotionState(val);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('runeterra_reduced_motion', String(val));
      }
    } catch {
      // Ignore storage access restrictions
    }
  };

  const toggleReducedMotion = () => {
    setReducedMotion(!reducedMotion);
  };

  const toggleTheme = () => {
    if (theme === 'dark') setTheme('light');
    else if (theme === 'light') setTheme('high-contrast');
    else setTheme('dark');
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light', 'high-contrast');
    root.classList.add(theme);
    root.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-reduced-motion', vfxDisabled ? 'true' : 'false');
  }, [vfxDisabled]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        reducedMotion,
        setReducedMotion,
        toggleReducedMotion,
        vfxDisabled,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

