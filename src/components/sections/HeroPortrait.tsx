import { useEffect, useId, useRef } from 'react';
import heroPortrait from '../../assets/hero-portrait.webp';

interface HeroPortraitProps {
  paused: boolean;
}

const SILHOUETTE_PATH =
  'M26 840 Q34 771 38 718 Q38 684 46 646 L67 461 Q72 435 74 409 Q75 386 91 378 Q107 367 138 355 L211 320 Q215 318 217 310 Q220 299 227 291 Q226 272 220 250 Q214 247 211 237 Q203 226 200 215 Q194 203 191 195 Q176 176 176 152 L178 139 Q174 131 177 123 L175 120 Q182 112 185 100 Q192 76 204 65 Q207 57 212 56 Q218 46 242 43 Q257 32 268 34 Q276 30 283 32 Q295 25 305 28 Q311 26 317 29 Q323 27 329 31 L332 30 Q350 34 359 42 L359 40 Q372 48 383 66 L386 66 Q405 92 398 112 Q395 124 386 130 Q380 138 379 145 Q381 152 385 160 Q398 162 404 165 L405 171 402 176 Q402 200 388 207 Q390 223 387 242 Q386 258 381 270 Q381 273 379 277 L380 278 Q379 282 376 288 Q377 292 374 296 L390 307 Q456 322 521 351 Q542 350 547 388 Q564 423 583 487 Q606 538 615 596 L631 672 Q642 738 598 840Z';

const ORBIT_PATH = 'M44 351C-58 280 405 129 497 178 563 221 148 413 44 351Z';
const ORBIT_DURATION = '13s';
const ORBIT_SPLIT_KEY_TIMES = '0;0.5082';

const HeroPortrait = ({ paused }: HeroPortraitProps) => {
  const rawId = useId();
  const uid = `hp-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const syncAnimation = () => {
      if (paused || document.hidden) {
        svg.pauseAnimations?.();
      } else {
        svg.unpauseAnimations?.();
      }
    };

    syncAnimation();
    document.addEventListener('visibilitychange', syncAnimation);
    return () => {
      document.removeEventListener('visibilitychange', syncAnimation);
    };
  }, [paused]);

  const ids = {
    ocean: `${uid}-ocean`,
    grid: `${uid}-grid`,
    silhouette: `${uid}-silhouette`,
    cut: `${uid}-cut`,
    jacket: `${uid}-jacket`,
    disk: `${uid}-disk`,
    round: `${uid}-round`,
    paper: `${uid}-paper`,
    orbit: `${uid}-orbit`,
    man: `${uid}-man`,
  };

  return (
    <figure className={`hero-art ${paused ? 'is-motion-paused' : ''}`}>
      <svg
        ref={svgRef}
        className="hero-portrait-svg"
        viewBox="0 0 520 506"
        role="img"
        aria-label="Mahim Abdullah Rianto, Dhaka, Bangladesh"
      >
        <defs>
          <linearGradient id={ids.ocean} x1="0" y1="0" x2="0.9" y2="1">
            <stop stopColor="#2961f0" />
            <stop offset="0.51" stopColor="#469dfb" />
            <stop offset="1" stopColor="#34e0d4" />
          </linearGradient>
          <pattern id={ids.grid} width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M0 28V0H28" stroke="#ffffff" strokeOpacity="0.24" fill="none" />
          </pattern>
          <path id={ids.silhouette} d={SILHOUETTE_PATH} />
          <clipPath id={ids.cut}>
            <use href={`#${ids.silhouette}`} />
          </clipPath>
          <clipPath id={ids.jacket}>
            <use href={`#${ids.silhouette}`} transform="translate(456 5) scale(-0.595 0.595)" />
          </clipPath>
          <clipPath id={ids.disk}>
            <circle cx="257" cy="266" r="209" />
          </clipPath>
          <clipPath id={ids.round}>
            <path d="M48 0H466V266a209 209 0 0 1-418 0Z" />
          </clipPath>
          <filter id={ids.paper}>
            <feTurbulence type="fractalNoise" baseFrequency="0.59" numOctaves="3" stitchTiles="stitch" />
          </filter>
          <path id={ids.orbit} d={ORBIT_PATH} />
          <g id={ids.man} transform="translate(456 5) scale(-0.595 0.595)" clipPath={`url(#${ids.cut})`}>
            <image
              href={heroPortrait}
              width="660"
              height="840"
              preserveAspectRatio="none"
            />
          </g>
        </defs>

        {/* Outer dotted orbit ring and short arcs */}
        <g fill="none" stroke="var(--hero-orb)" strokeWidth="1">
          <circle cx="257" cy="266" r="224" opacity="0.42" strokeDasharray="2 6" />
          <path
            opacity="0.55"
            d="M127 89A220 220 0 0 1 190 56M474 301A220 220 0 0 1 457 356M150 458A220 220 0 0 0 202 479"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>

        {/* Diagonal gradient disk, white grid, and clipped static grain */}
        <circle cx="257" cy="266" r="209" fill={`url(#${ids.ocean})`} />
        <circle cx="257" cy="266" r="209" fill={`url(#${ids.grid})`} />
        <g clipPath={`url(#${ids.disk})`}>
          <rect
            width="520"
            height="506"
            filter={`url(#${ids.paper})`}
            opacity="0.25"
            style={{ mixBlendMode: 'multiply' }}
          />
        </g>

        {/* Rear orbit */}
        <use href={`#${ids.orbit}`} fill="none" stroke="var(--hero-orb)" strokeWidth="1.5" />

        {/* Rear orbiting cyan dot (occluded behind portrait on rear arc) */}
        <circle cx="0" cy="0" r="6" fill="var(--hero-cyan)" visibility="visible">
          <animateMotion dur={ORBIT_DURATION} repeatCount="indefinite">
            <mpath href={`#${ids.orbit}`} />
          </animateMotion>
          <animate
            attributeName="visibility"
            values="visible;hidden"
            keyTimes={ORBIT_SPLIT_KEY_TIMES}
            calcMode="discrete"
            dur={ORBIT_DURATION}
            repeatCount="indefinite"
          />
        </circle>

        {/* Portrait clipped to silhouette and rounded bottom disk, hair protruding above */}
        <g clipPath={`url(#${ids.round})`}>
          <use href={`#${ids.man}`} />
        </g>

        {/* Front orbit clipped to jacket torso */}
        <path
          d="M497 178C563 221 148 413 44 351"
          clipPath={`url(#${ids.jacket})`}
          fill="none"
          stroke="#f8f7f2"
          strokeWidth="1.8"
        />

        {/* Front orbiting cyan dot (passes in front of portrait on front arc) */}
        <circle cx="0" cy="0" r="6" fill="var(--hero-cyan)" visibility="hidden">
          <animateMotion dur={ORBIT_DURATION} repeatCount="indefinite">
            <mpath href={`#${ids.orbit}`} />
          </animateMotion>
          <animate
            attributeName="visibility"
            values="hidden;visible"
            keyTimes={ORBIT_SPLIT_KEY_TIMES}
            calcMode="discrete"
            dur={ORBIT_DURATION}
            repeatCount="indefinite"
          />
        </circle>

        {/* Eight-spoke rotating sparkle */}
        <g className="hero-star-spin" stroke="var(--hero-star)" strokeWidth="7">
          <path d="M438 54v88m-44-44h88m-75-31 62 62m-62 0 62-62" />
        </g>

        {/* Handwritten location label and curved arrow */}
        <g fill="none" stroke="var(--hero-orb)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M125 72Q78 85 88 147m-10-16 10 17 8-20" />
        </g>
        <text
          fill="var(--hero-accent)"
          x="53"
          y="54"
          fontSize="29"
          fontFamily="'Caveat', cursive"
          fontWeight="600"
          transform="rotate(-11 70 52)"
        >
          Dhaka, BD
        </text>

        {/* Lower-left cyan four-point sparkle */}
        <path d="M82 398q0 24 24 24-24 0-24 24 0-24-24-24 24 0 24-24" fill="var(--hero-cyan)" />
      </svg>

      {/* Floating glass technology tiles */}
      <div className="hero-tech-badge hero-tech-badge--react" role="img" aria-label="React">
        <svg viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <circle cx="30" cy="30" r="4.5" fill="currentColor" stroke="none" />
          <ellipse cx="30" cy="30" rx="28" ry="10.5" />
          <ellipse cx="30" cy="30" rx="28" ry="10.5" transform="rotate(60 30 30)" />
          <ellipse cx="30" cy="30" rx="28" ry="10.5" transform="rotate(120 30 30)" />
        </svg>
      </div>

      <div className="hero-tech-badge hero-tech-badge--chip" role="img" aria-label="Embedded systems">
        <svg viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <rect x="12" y="12" width="36" height="36" rx="7" />
          <rect x="22" y="22" width="16" height="16" rx="2" />
          <path d="M21 5v7m9-7v7m9-7v7M21 48v7m9-7v7m9-7v7M5 21h7m-7 9h7m-7 9h7m36-18h7m-7 9h7m-7 9h7" />
        </svg>
      </div>
    </figure>
  );
};

export default HeroPortrait;
