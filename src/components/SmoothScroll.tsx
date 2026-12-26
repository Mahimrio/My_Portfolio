import React, { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { registerLenis } from '../lib/scrollControl';

interface SmoothScrollProps {
  children: React.ReactNode;
}

const SmoothScroll: React.FC<SmoothScrollProps> = ({ children }) => {
  useEffect(() => {
    // Respect users who prefer reduced motion: skip Lenis smooth scrolling.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let lenis: Lenis | null = null;
    let tickerCallback: gsap.TickerCallback;

    const raf = requestAnimationFrame(() => {
      lenis = new Lenis({
        duration: 0.85, // Snappy, responsive scroll without sluggish lingering inertia
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1.15, // Natural travel per wheel notch
        touchMultiplier: 1.5,
        allowNestedScroll: true, // Allow native mouse-wheel scrolling inside overflow containers
      });

      registerLenis(lenis);
      lenis.on('scroll', ScrollTrigger.update);

      tickerCallback = (time) => {
        lenis!.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      // Keep standard lag smoothing to protect against momentary micro-stutters
      gsap.ticker.lagSmoothing(500, 33);

      // Refresh ScrollTrigger once Lenis is synchronized
      ScrollTrigger.refresh();
    });

    const handleLoad = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener('load', handleLoad);

    // Entrances start at measured positions. Anything that changes the page height moves those,
    // so they are measured again once the height is steady and nobody is scrolling.
    let timer = 0;
    let measured = 0;
    const heightWatcher = new ResizeObserver(([entry]) => {
      const height = Math.round(entry.contentRect.height);
      if (height === measured) return;
      measured = height;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(true), 200);
    });
    heightWatcher.observe(document.body);

    return () => {
      heightWatcher.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('load', handleLoad);
      if (tickerCallback) gsap.ticker.remove(tickerCallback);
      if (lenis) {
        registerLenis(null);
        lenis.destroy();
      }
    };
  }, []);

  return <>{children}</>;
};

export default SmoothScroll;
