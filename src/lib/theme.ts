import { useSyncExternalStore } from 'react';
import { runThemeTransition, type ThemeName } from './themeTransition';

export const getTheme = (): ThemeName =>
  document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

function applyTheme(next: ThemeName): void {
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('theme', next);
  } catch {
    // localStorage unavailable — ignore
  }
  window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
}

let transitionRunning = false;

export const isThemeTransitionRunning = (): boolean => transitionRunning;

/** Switches theme with the venom reveal, spreading from `originElement`. */
export function toggleTheme(originElement: HTMLElement | null): void {
  if (transitionRunning) return;
  const next: ThemeName = getTheme() === 'dark' ? 'light' : 'dark';
  transitionRunning = true;
  void runThemeTransition({
    nextTheme: next,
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
