import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import brandLogo from '../assets/logo.png';
import { holdEntrances } from '../lib/motion';
import { lockScroll } from '../lib/scrollControl';

/** How long the bar takes when nothing holds the browser up, in milliseconds. */
const LOAD_TIME = 1450;
/** While the browser is busy the bar waits, instead of jumping ahead afterwards. */
const LONGEST_FRAME = 34;
const FADE_TIME = 800;

const Loader = ({ onComplete }: { onComplete: () => void }) => {
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const [fadeOut, setFadeOut] = useState(false);

  // Until the screen starts to lift, the page behind it stays where it is and its entrances wait.
  // Otherwise a visitor who scrolls right after a refresh misses them.
  useLayoutEffect(() => {
    if (fadeOut) return;
    const unlockScroll = lockScroll();
    const playEntrances = holdEntrances();
    return () => {
      unlockScroll();
      ScrollTrigger.refresh();
      playEntrances();
    };
  }, [fadeOut]);

  useEffect(() => {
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
      else setFadeOut(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!fadeOut) return;
    const timer = setTimeout(onComplete, FADE_TIME);
    return () => clearTimeout(timer);
  }, [fadeOut, onComplete]);

  return (
    <div className={`loader-overlay ${fadeOut ? 'loader-fade-out' : ''}`}>
      <div className="loader-content">
        <div className="loader-brand">
          <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--loader" aria-hidden="true" />
          <h1 className="loader-logo">
            Rianto<span className="brand-logo-accent">.dev</span>
          </h1>
        </div>
        <div className="loader-bar-track">
          <div ref={barRef} className="loader-bar-fill" />
        </div>
        <span ref={percentRef} className="loader-percent">
          0%
        </span>
      </div>
    </div>
  );
};

export default Loader;
