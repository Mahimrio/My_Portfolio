import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import brandLogo from '../assets/logo.png';
import { holdEntrances, isMotionPaused } from '../lib/motion';
import { lockScroll } from '../lib/scrollControl';

/** How long the bar takes when nothing holds the browser up, in milliseconds. */
const LOAD_TIME = 1280;
/** While the browser is busy the bar waits, instead of jumping ahead afterwards. */
const LONGEST_FRAME = 34;
const ORBIT_PATH = 'M 54 210 A 156 58 0 1 0 366 210 A 156 58 0 1 0 54 210';

interface LoaderProps {
  onRevealStart: () => void;
  onLogoDocked: () => void;
  onComplete: () => void;
}

const Loader = ({ onRevealStart, onLogoDocked, onComplete }: LoaderProps) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<SVGSVGElement>(null);
  const cornersRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const brandGlowRef = useRef<HTMLSpanElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const logoTextRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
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
    const orbitSvg = orbitRef.current;
    const paused = isMotionPaused();
    const mountTl = gsap.timeline();

    if (paused) {
      orbitSvg?.pauseAnimations?.();
    } else {
      if (logoImgRef.current) {
        mountTl.fromTo(
          logoImgRef.current,
          { scale: 0.65, rotate: -16, opacity: 0 },
          {
            scale: 1,
            rotate: 0,
            opacity: 1,
            duration: 0.52,
            ease: 'back.out(1.7)',
            clearProps: 'transform,opacity',
          },
          0
        );
      }

      if (logoTextRef.current) {
        mountTl.fromTo(
          logoTextRef.current,
          { clipPath: 'inset(0 100% 0 0)', x: -8 },
          {
            clipPath: 'inset(0 0% 0 0)',
            x: 0,
            duration: 0.56,
            ease: 'expo.out',
            clearProps: 'clipPath,transform',
          },
          0.08
        );
      }

      if (orbitSvg) {
        mountTl.fromTo(
          orbitSvg,
          { scale: 0.86, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0
        );

        const arcs = orbitSvg.querySelectorAll<SVGPathElement>('.loader-orbit-arc');
        arcs.forEach((arc) => {
          const len = arc.getTotalLength();
          mountTl.fromTo(
            arc,
            { strokeDasharray: len, strokeDashoffset: len },
            {
              strokeDashoffset: 0,
              duration: 0.85,
              ease: 'power2.out',
              clearProps: 'strokeDasharray,strokeDashoffset',
            },
            0.06
          );
        });
      }

      const hudEls = [meterRef.current, cornersRef.current].filter(Boolean);
      if (hudEls.length > 0) {
        mountTl.fromTo(
          hudEls,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.44,
            stagger: 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0.12
        );
      }
    }

    let elapsed = 0;
    let last = performance.now();
    let frame = 0;
    let lastPhase = 'Initializing';

    const tick = (now: number) => {
      elapsed = Math.min(LOAD_TIME, elapsed + Math.min(now - last, LONGEST_FRAME));
      last = now;
      // Fast at first, and slower toward the end.
      const progress = 1 - (1 - elapsed / LOAD_TIME) ** 2;
      const pct = Math.round(progress * 100);
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      if (tipRef.current) {
        tipRef.current.style.left = `${progress * 100}%`;
        tipRef.current.style.opacity = progress > 0.02 ? '1' : '0';
      }
      if (percentRef.current) percentRef.current.textContent = `${String(pct).padStart(2, '0')}%`;

      const nextPhase = pct < 45 ? 'Initializing' : pct < 85 ? 'Loading scene' : 'Ready';
      if (nextPhase !== lastPhase && statusRef.current) {
        lastPhase = nextPhase;
        statusRef.current.textContent = nextPhase;
      }

      if (elapsed < LOAD_TIME) frame = requestAnimationFrame(tick);
      else setHandoff(true);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      mountTl.kill();
    };
  }, []);

  useEffect(() => {
    if (!handoff) return;

    const overlayEl = overlayRef.current;
    const backdropEl = backdropRef.current;
    const orbitEl = orbitRef.current;
    const cornersEl = cornersRef.current;
    const brandEl = brandRef.current;
    const brandGlowEl = brandGlowRef.current;
    const logoImgEl = logoImgRef.current;
    const logoTextEl = logoTextRef.current;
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

    const targetsToReset = [brandEl, meterEl, logoImgEl, logoTextEl, orbitEl, cornersEl, brandGlowEl].filter(Boolean);
    gsap.killTweensOf(targetsToReset);
    gsap.set(brandEl, { x: 0, y: 0, scale: 1, opacity: 1 });
    if (logoImgEl) gsap.set(logoImgEl, { clearProps: 'transform,opacity' });
    if (logoTextEl) gsap.set(logoTextEl, { clearProps: 'clipPath,transform' });
    gsap.set(meterEl, { y: 0, opacity: 1 });

    const navLogoEl = document.querySelector<HTMLElement>('.navbar .nav-logo');
    const source = brandEl.getBoundingClientRect();
    const target = navLogoEl?.getBoundingClientRect();
    const canDock = Boolean(target && target.width > 0 && source.width > 0);

    const tl = gsap.timeline({
      onComplete: () => callbacksRef.current.onComplete(),
    });

    tl.to(meterEl, { opacity: 0, y: 10, duration: 0.2, ease: 'power2.in' }, 0);
    if (cornersEl) tl.to(cornersEl, { opacity: 0, duration: 0.22, ease: 'power2.out' }, 0);
    if (brandGlowEl) tl.to(brandGlowEl, { opacity: 0, duration: 0.18, ease: 'power2.out' }, 0);
    if (orbitEl) tl.to(orbitEl, { scale: 1.18, opacity: 0, duration: 0.42, ease: 'power3.out' }, 0);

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
          duration: 0.68,
          ease: 'expo.inOut',
        },
        0.02
      );
    } else {
      tl.to(brandEl, { y: -28, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.02);
    }

    tl.call(
      () => {
        releaseRef.current?.();
        callbacksRef.current.onRevealStart();
      },
      undefined,
      0.06
    );

    tl.to(backdropEl, { opacity: 0, duration: 0.44, ease: 'power3.out' }, 0.06);

    tl.call(() => callbacksRef.current.onLogoDocked(), undefined, 0.68);
    tl.to(brandEl, { opacity: 0, duration: 0.08, ease: 'none' }, 0.69);

    return () => {
      tl.kill();
    };
  }, [handoff]);

  return (
    <div ref={overlayRef} className={`loader-overlay ${handoff ? 'is-handoff' : ''}`}>
      <div ref={backdropRef} className="loader-backdrop" aria-hidden="true">
        <div className="loader-grid" />
        <div className="loader-aura" />
      </div>

      <div className="loader-orbit-wrap" aria-hidden="true">
        <svg ref={orbitRef} className="loader-orbit-svg" viewBox="0 0 420 420">
          <defs>
            <radialGradient id="loader-depth-disc" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#061128" stopOpacity="0.62" />
              <stop offset="68%" stopColor="#020617" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>
            <path id="loader-orbit-ellipse" d={ORBIT_PATH} />
          </defs>

          <circle
            className="loader-depth-disc"
            cx="210"
            cy="210"
            r="168"
            fill="url(#loader-depth-disc)"
            stroke="var(--hero-orb)"
            strokeOpacity="0.14"
            strokeWidth="1"
          />

          <circle
            className="loader-orbit-ring-outer"
            cx="210"
            cy="210"
            r="176"
            fill="none"
            stroke="var(--hero-orb)"
            strokeOpacity="0.2"
            strokeWidth="1.2"
            strokeDasharray="2 8"
          />

          <path
            className="loader-orbit-arc"
            d="M 86 116 A 156 156 0 0 1 258 62"
            fill="none"
            stroke="var(--hero-accent)"
            strokeOpacity="0.42"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            className="loader-orbit-arc"
            d="M 334 304 A 156 156 0 0 1 162 358"
            fill="none"
            stroke="var(--hero-cyan)"
            strokeOpacity="0.34"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          <g transform="rotate(-18 210 210)">
            <use
              href="#loader-orbit-ellipse"
              fill="none"
              stroke="var(--hero-orb)"
              strokeOpacity="0.16"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="4" fill="var(--hero-accent)" fillOpacity="0.9">
              <animateMotion dur="5.2s" repeatCount="indefinite">
                <mpath href="#loader-orbit-ellipse" />
              </animateMotion>
            </circle>
          </g>

          <path
            className="loader-sparkle"
            d="M342 104q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11"
            fill="var(--hero-orb)"
            fillOpacity="0.62"
          />
          <path
            className="loader-sparkle loader-sparkle--alt"
            d="M78 296q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9"
            fill="var(--hero-accent)"
            fillOpacity="0.55"
          />
        </svg>
      </div>

      <div ref={cornersRef} className="loader-corners" aria-hidden="true">
        <div className="loader-corner loader-corner--tl">Dhaka, BD</div>
        <div className="loader-corner loader-corner--tr">Portfolio &middot; 2026</div>
        <div className="loader-corner loader-corner--bl">23.81&deg;N 90.41&deg;E</div>
        <div className="loader-corner loader-corner--br">
          <span className="loader-corner-dot" />
          Rianto.dev
        </div>
      </div>

      <div className="loader-content">
        <div ref={brandRef} className="loader-brand">
          <span ref={brandGlowRef} className="loader-brand-glow" aria-hidden="true" />
          <img
            ref={logoImgRef}
            src={brandLogo}
            alt=""
            className="brand-logo-mark brand-logo-mark--loader"
            aria-hidden="true"
          />
          <h1 className="loader-logo">
            <span ref={logoTextRef} className="loader-logo-text">
              Rianto<span className="brand-logo-accent">.dev</span>
            </span>
          </h1>
        </div>
        <div ref={meterRef} className="loader-meter">
          <div className="loader-bar-wrap">
            <div className="loader-bar-track">
              <div ref={barRef} className="loader-bar-fill" />
            </div>
            <span ref={tipRef} className="loader-bar-tip" aria-hidden="true" />
          </div>
          <div className="loader-meter-meta">
            <span ref={statusRef} className="loader-status">
              Initializing
            </span>
            <span ref={percentRef} className="loader-percent">
              00%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Loader;
