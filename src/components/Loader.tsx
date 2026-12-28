import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import brandLogo from '../assets/logo.png';
import { holdEntrances, isMotionPaused } from '../lib/motion';
import { lockScroll } from '../lib/scrollControl';

/** How long the bar takes when nothing holds the browser up, in milliseconds. */
const LOAD_TIME = 1350;
/** While the browser is busy the bar waits, instead of jumping ahead afterwards. */
const LONGEST_FRAME = 34;

interface LoaderProps {
  onRevealStart: () => void;
  onLogoDocked: () => void;
  onComplete: () => void;
}

const Loader = ({ onRevealStart, onLogoDocked, onComplete }: LoaderProps) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const releaseRef = useRef<(() => void) | null>(null);
  const callbacksRef = useRef({ onRevealStart, onLogoDocked, onComplete });
  const [handoff, setHandoff] = useState(false);

  useEffect(() => {
    callbacksRef.current = { onRevealStart, onLogoDocked, onComplete };
  });

  // Until the screen starts to lift, the page behind it stays where it is and its entrances wait.
  // Otherwise a visitor who scrolls right after a refresh misses them.
  useLayoutEffect(() => {
    const unlockScroll = lockScroll();
    const playEntrances = holdEntrances();
    let released = false;

    const releasePage = () => {
      if (released) return;
      released = true;
      unlockScroll();
      ScrollTrigger.refresh();
      playEntrances();
    };

    releaseRef.current = releasePage;
    return () => {
      releasePage();
      releaseRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isMotionPaused()) {
      const mountEls = [brandRef.current, meterRef.current].filter(Boolean);
      if (mountEls.length > 0) {
        gsap.fromTo(
          mountEls,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    }

    let elapsed = 0;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      elapsed = Math.min(LOAD_TIME, elapsed + Math.min(now - last, LONGEST_FRAME));
      last = now;
      // Fast at first, and slower toward the end.
      const progress = 1 - (1 - elapsed / LOAD_TIME) ** 2;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      if (percentRef.current) percentRef.current.textContent = `${Math.round(progress * 100)}%`;
      if (elapsed < LOAD_TIME) frame = requestAnimationFrame(tick);
      else setHandoff(true);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!handoff) return;

    const overlayEl = overlayRef.current;
    const backdropEl = backdropRef.current;
    const brandEl = brandRef.current;
    const meterEl = meterRef.current;

    if (!overlayEl || !backdropEl || !brandEl || !meterEl) {
      releaseRef.current?.();
      callbacksRef.current.onRevealStart();
      callbacksRef.current.onLogoDocked();
      callbacksRef.current.onComplete();
      return;
    }

    if (isMotionPaused()) {
      releaseRef.current?.();
      callbacksRef.current.onRevealStart();
      callbacksRef.current.onLogoDocked();
      const quickTl = gsap.timeline({
        onComplete: () => callbacksRef.current.onComplete(),
      });
      quickTl.to(overlayEl, { opacity: 0, duration: 0.28, ease: 'power2.out' });
      return () => {
        quickTl.kill();
      };
    }

    gsap.killTweensOf([brandEl, meterEl]);
    gsap.set(brandEl, { x: 0, y: 0, scale: 1, opacity: 1 });
    gsap.set(meterEl, { y: 0, opacity: 1 });

    const navLogoEl = document.querySelector<HTMLElement>('.navbar .nav-logo');
    const source = brandEl.getBoundingClientRect();
    const target = navLogoEl?.getBoundingClientRect();
    const canDock = Boolean(target && target.width > 0 && source.width > 0);

    const tl = gsap.timeline({
      onComplete: () => callbacksRef.current.onComplete(),
    });

    tl.to(meterEl, { opacity: 0, y: 12, duration: 0.24, ease: 'power2.in' }, 0);

    if (canDock && target) {
      const dx = target.left + target.width / 2 - (source.left + source.width / 2);
      const dy = target.top + target.height / 2 - (source.top + source.height / 2);
      const scale = target.width / source.width;

      tl.to(
        brandEl,
        {
          x: dx,
          y: dy,
          scale,
          duration: 0.78,
          ease: 'expo.inOut',
        },
        0.04
      );
    } else {
      tl.to(brandEl, { y: -28, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.04);
    }

    tl.call(
      () => {
        releaseRef.current?.();
        callbacksRef.current.onRevealStart();
      },
      undefined,
      0.18
    );

    tl.to(backdropEl, { opacity: 0, duration: 0.62, ease: 'power2.inOut' }, 0.18);

    tl.call(() => callbacksRef.current.onLogoDocked(), undefined, 0.8);
    tl.to(brandEl, { opacity: 0, duration: 0.09, ease: 'none' }, 0.81);

    return () => {
      tl.kill();
    };
  }, [handoff]);

  return (
    <div ref={overlayRef} className={`loader-overlay ${handoff ? 'is-handoff' : ''}`}>
      <div ref={backdropRef} className="loader-backdrop" aria-hidden="true" />
      <div className="loader-content">
        <div ref={brandRef} className="loader-brand">
          <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--loader" aria-hidden="true" />
          <h1 className="loader-logo">
            Rianto<span className="brand-logo-accent">.dev</span>
          </h1>
        </div>
        <div ref={meterRef} className="loader-meter">
          <div className="loader-bar-track">
            <div ref={barRef} className="loader-bar-fill" />
          </div>
          <span ref={percentRef} className="loader-percent">
            0%
          </span>
        </div>
      </div>
    </div>
  );
};

export default Loader;
