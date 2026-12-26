import { useEffect, useRef } from 'react';
import {
  createCloudPoints,
  createNearStars,
  createSampleBuffer,
  paintPortfolioBackground,
  type BgSceneState,
  type CachedGradients,
} from './portfolioBackgroundDraw';

interface PortfolioBackgroundProps {
  paused: boolean;
}

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, summary, label, [role="button"], [role="menu"], .project-flip-card, .showcase, .ui-card, .nav-sheet, .nav-cv-menu';

let hasLoggedContextFailure = false;

const PortfolioBackground = ({ paused }: PortfolioBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (!hasLoggedContextFailure) {
        hasLoggedContextFailure = true;
        console.warn('PortfolioBackground: Canvas 2D context unavailable; using CSS gradient fallback.');
      }
      return;
    }

    const gradientCacheRef: { current: CachedGradients | null } = { current: null };
    let isLight = document.documentElement.getAttribute('data-theme') === 'light';
    let rafId: number | null = null;
    let lastFrameTime = 0;

    const state: BgSceneState = {
      w: window.innerWidth,
      h: window.innerHeight,
      clock: 0,
      scrollY: window.scrollY,
      cloud: createCloudPoints(),
      stars: createNearStars(window.innerWidth, window.innerHeight),
      pointer: { x: 0, y: 0, tx: 0, ty: 0, energy: 0, active: false },
      waves: [],
      buffer: createSampleBuffer(360),
    };

    const downPos = { x: 0, y: 0, time: 0, eligible: false };

    const paint = () => {
      state.scrollY = window.scrollY;
      paintPortfolioBackground(ctx, state, isLight, gradientCacheRef);
    };

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const maxDpr = w < 681 ? 1.5 : 1.75;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      state.w = w;
      state.h = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      state.stars = createNearStars(w, h);
      gradientCacheRef.current = null;
      paint();
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      rafId = null;
      if (pausedRef.current || document.hidden) return;

      if (lastFrameTime === 0) {
        lastFrameTime = now;
      }

      const elapsed = now - lastFrameTime;
      if (elapsed >= 31) {
        state.clock += Math.min(elapsed, 60);
        lastFrameTime = now;

        const m = state.pointer;
        m.x += (m.tx - m.x) * 0.17;
        m.y += (m.ty - m.y) * 0.17;
        m.energy += ((m.active ? 1 : 0) - m.energy) * 0.12;

        while (state.waves.length > 0 && state.clock - state.waves[0].start >= 1350) {
          state.waves.shift();
        }

        paint();
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      stopLoop();
      if (pausedRef.current || document.hidden) return;
      lastFrameTime = 0;
      rafId = requestAnimationFrame(tick);
    };

    const handleScroll = () => {
      if (pausedRef.current || document.hidden) {
        paint();
      }
    };

    const handleThemeChange = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      isLight =
        detail === 'light' || detail === 'dark'
          ? detail === 'light'
          : document.documentElement.getAttribute('data-theme') === 'light';
      gradientCacheRef.current = null;
      paint();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        paint();
        startLoop();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (pausedRef.current || document.hidden) return;
      if (!state.pointer.active) {
        state.pointer.x = e.clientX;
        state.pointer.y = e.clientY;
      }
      state.pointer.active = true;
      state.pointer.tx = e.clientX;
      state.pointer.ty = e.clientY;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (pausedRef.current || document.hidden) return;
      const target = e.target as Element | null;
      const isInteractive = !!target?.closest(INTERACTIVE_SELECTOR);
      downPos.x = e.clientX;
      downPos.y = e.clientY;
      downPos.time = performance.now();
      downPos.eligible = !isInteractive;

      if (!isInteractive) {
        handlePointerMove(e);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        state.pointer.active = false;
      }

      if (!downPos.eligible || pausedRef.current || document.hidden) {
        downPos.eligible = false;
        return;
      }

      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const elapsed = performance.now() - downPos.time;
      downPos.eligible = false;

      if (dist <= 12 && elapsed <= 450) {
        if (state.waves.length >= 3) state.waves.shift();
        state.waves.push({ x: e.clientX, y: e.clientY, start: state.clock });
      }
    };

    const handlePointerCancel = () => {
      downPos.eligible = false;
      state.pointer.active = false;
    };

    const handlePointerLeave = () => {
      state.pointer.active = false;
    };

    const handleWindowBlur = () => {
      state.pointer.active = false;
      downPos.eligible = false;
    };

    const handleControlEvent = (e: Event) => {
      const nextPaused = Boolean((e as CustomEvent<boolean>).detail);
      pausedRef.current = nextPaused;
      if (nextPaused) {
        stopLoop();
        state.pointer.active = false;
        paint();
      } else {
        startLoop();
      }
    };

    resize();
    startLoop();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('orientationchange', resize, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('themechange', handleThemeChange);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    window.addEventListener('blur', handleWindowBlur);
    document.documentElement.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('portfoliomotionchange', handleControlEvent);

    return () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('themechange', handleThemeChange);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handleWindowBlur);
      document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('portfoliomotionchange', handleControlEvent);
    };
  }, []);

  // Also sync directly when the `paused` prop changes.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('portfoliomotionchange', { detail: paused }));
  }, [paused]);

  return (
    <div className="portfolio-bg-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="portfolio-bg-canvas" aria-hidden="true" />
    </div>
  );
};

export default PortfolioBackground;
