import type { ThemeName } from '../../lib/themeTransition';

/** What the theme button releases next: antivenom (a syringe) in dark mode, venom in light mode. */
const ThemeIcon = ({ theme }: { theme: ThemeName }) =>
  theme === 'dark' ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 2 4 4M20 4l-3 3M14 4l6 6M15 5 4.7 15.3a2.4 2.4 0 0 0 0 3.4l.6.6a2.4 2.4 0 0 0 3.4 0L19 9M5 19l-3 3M9 11l3 3M12 8l3 3" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d="M12 1.8c-5.1 0-8.6 3.6-8.6 8.5 0 3 .9 4.7 1.4 6.4.4 1.3.2 2.7.9 2.7.8 0 .9-1.4 1.6-1.4.9 0 .8 4.2 1.8 4.2s1-2.7 1.9-2.7 1 1.9 1.9 1.9.9-3.1 1.8-3.1 1 1.6 1.7 1.6.9-1.4 1.3-2.8c.5-1.8 1.4-3.6 1.4-6.8 0-4.9-3.5-8.5-7.1-8.5ZM5.4 7.9c2.6.4 4.7 2 5.5 5.2-3 .6-5.6-1.2-5.5-5.2ZM18.4 7.9c-2.6.4-4.6 2-5.4 5.2 3 .6 5.5-1.2 5.4-5.2Z" />
    </svg>
  );

export default ThemeIcon;
