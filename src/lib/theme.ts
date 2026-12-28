import { useSyncExternalStore } from 'react';
import { runThemeTransition, type ThemeName } from './themeTransition';

export const getTheme = (): ThemeName =>
  document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

/** Browser bar colours. The script in index.html sets the first one. */
const THEME_COLORS: Record<ThemeName, string> = { dark: '#020617', light: '#e1eaf8' };

const deviceLight = window.matchMedia('(prefers-color-scheme: light)');

function getSavedTheme(): ThemeName | null {
  try {
    const saved = localStorage.getItem('theme');
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

function showTheme(next: ThemeName): void {
  if (next === getTheme()) return;
  document.documentElement.setAttribute('data-theme', next);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[next]);
  window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
}

function applyTheme(next: ThemeName): void {
  try {
    localStorage.setItem('theme', next);
  } catch {
    // localStorage unavailable — ignore
  }
  showTheme(next);
}

/** The visitor's choice, or the device setting while there is none. */
const syncTheme = () => showTheme(getSavedTheme() ?? (deviceLight.matches ? 'light' : 'dark'));

/** Follows theme changes made in other tabs and on the device. Call once, at startup. */
export function followThemeChanges(): void {
  deviceLight.addEventListener('change', () => {
    if (!getSavedTheme()) syncTheme();
  });
  window.addEventListener('storage', (event) => {
    // The key is null when the whole storage was cleared.
    if (event.key === 'theme' || event.key === null) syncTheme();
  });
}

let transitionRunning = false;

export const isThemeTransitionRunning = (): boolean => transitionRunning;

/** Switches theme with the venom (dark) or antivenom (light) reveal, spreading from `originElement`. */
export function toggleTheme(originElement: HTMLElement | null): void {
  if (transitionRunning) return;
  const next: ThemeName = getTheme() === 'dark' ? 'light' : 'dark';
  transitionRunning = true;
  void runThemeTransition({
    originElement,
    applyTheme: () => applyTheme(next),
  }).finally(() => {
    transitionRunning = false;
  });
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('themechange', onChange);
  return () => window.removeEventListener('themechange', onChange);
};

export const useTheme = (): ThemeName => useSyncExternalStore(subscribe, getTheme);
