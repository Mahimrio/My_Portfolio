import type Lenis from 'lenis';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { isMotionPaused } from './motion';

let lenis: Lenis | null = null;
let locks = 0;

/** SmoothScroll hands over its Lenis instance here, so overlays and page changes can control it. */
export function registerLenis(instance: Lenis | null): void {
  lenis = instance;
  if (locks > 0) instance?.stop();
}

/** Goes straight to a position, even while a smooth scroll is still running. */
export function jumpTo(top: number): void {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, { immediate: true, force: true });
  } else {
    window.scrollTo({ top, behavior: 'instant' });
  }
  // ScrollTrigger returns to the last position it knows whenever it refreshes. It learns about
  // a jump one frame late, or later still during a page transition, so it is told right here.
  ScrollTrigger.getScrollFunc(window)(window.scrollY);
}

/** Stops the page behind an overlay from scrolling. Returns the function that lets it scroll again. */
export function lockScroll(): () => void {
  locks += 1;
  if (locks === 1) {
    document.documentElement.classList.add('is-scroll-locked');
    lenis?.stop();
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) {
      document.documentElement.classList.remove('is-scroll-locked');
      lenis?.start();
    }
  };
}

/** Where a section starts, leaving room for the floating navbar. */
export function getSectionTop(section: HTMLElement): number {
  if (section.id === 'hero') return 0;
  const navOffset = window.matchMedia('(max-width: 680px)').matches ? 80 : 92;
  return Math.max(0, section.getBoundingClientRect().top + window.scrollY - navOffset);
}

/** Marks the current history entry as a homepage, so that coming back to it restores the scroll position. */
export function markHomeEntry(): void {
  window.history.replaceState({ ...window.history.state, isHome: true }, '');
}

/** Scrolls to a homepage section and moves keyboard focus there. From a case study it opens the homepage first. */
export function goToSection(id: string): void {
  const section = document.getElementById(id);
  if (!section) {
    window.location.hash = `#${id}`;
    return;
  }

  if (window.location.hash !== `#${id}`) {
    window.history.pushState({ isHome: true }, '', `#${id}`);
  }
  window.scrollTo({
    top: getSectionTop(section),
    behavior: isMotionPaused() ? 'instant' : 'smooth',
  });

  const hadTabIndex = section.hasAttribute('tabindex');
  if (!hadTabIndex) {
    section.setAttribute('tabindex', '-1');
    section.addEventListener('blur', () => section.removeAttribute('tabindex'), { once: true });
  }
  section.focus({ preventScroll: true });
}
