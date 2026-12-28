import React, { useRef } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ENTRANCE_START, playEntrance } from '../../lib/motion';

type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'zoom';
type RevealDetail = 'wipe' | 'pop' | 'unroll' | 'cascade';

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  direction?: RevealDirection;
  /** Adds the section's own touch to the pieces inside, such as the banner of a project card. */
  detail?: RevealDetail;
  className?: string;
  fullHeight?: boolean;
  disabled?: boolean;
}

const DETAILS: Record<
  RevealDetail,
  { target: string; at: number; from: gsap.TweenVars; to: gsap.TweenVars }
> = {
  // Project banners open from left to right.
  wipe: {
    target: '.project-card-banner',
    at: 0.12,
    from: { clipPath: 'inset(0% 100% 0% 0% round 13px)' },
    to: { clipPath: 'inset(0% 0% 0% 0% round 13px)', duration: 0.85, ease: 'power3.inOut' },
  },
  // Award icons pop in with a small overshoot.
  pop: {
    target: '.achievement-icon-badge',
    at: 0.18,
    from: { scale: 0, rotate: -45 },
    to: { scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2.2)' },
  },
  // Certificates open from the middle, like a scroll of paper.
  unroll: {
    target: '.cert-photo-wrapper',
    at: 0.12,
    from: { clipPath: 'inset(0% 50% 0% 50% round 13px)' },
    to: { clipPath: 'inset(0% 0% 0% 0% round 13px)', duration: 0.8, ease: 'power3.inOut' },
  },
  // The texts of a featured project follow one after another.
  cascade: {
    target: '.showcase-details > *',
    at: 0.2,
    from: { opacity: 0, y: 22 },
    to: { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.07 },
  },
};

const getOffset = (direction: RevealDirection): gsap.TweenVars => {
  const distance = window.innerWidth <= 768 ? 20 : 28;
  switch (direction) {
    case 'up':
      return { y: distance };
    case 'down':
      return { y: -distance };
    case 'left':
      return { x: distance };
    case 'right':
      return { x: -distance };
    case 'zoom':
      return { scale: 0.9 };
  }
};

const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  direction = 'up',
  detail,
  className = '',
  fullHeight = false,
  disabled = false,
}) => {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = container.current;
      if (!el || disabled) return;

      // Respect user's reduced motion preference
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      // Hidden and offset from the first paint, so nothing shows early and snaps later.
      // `lazy: false` because GSAP can lose delayed first styles when a refresh loads quickly.
      const entrance = gsap.timeline({ paused: true, delay });
      entrance.fromTo(
        el,
        { opacity: 0, ...getOffset(direction), willChange: 'transform, opacity' },
        {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.7,
          ease: direction === 'zoom' ? 'back.out(1.5)' : 'power2.out',
          clearProps: 'transform,opacity,willChange',
          immediateRender: true,
          lazy: false,
        }
      );

      const extra = detail ? DETAILS[detail] : null;
      const pieces = extra ? el.querySelectorAll(extra.target) : [];
      if (extra && pieces.length > 0) {
        entrance.fromTo(
          pieces,
          extra.from,
          { ...extra.to, clearProps: 'transform,clipPath,opacity', immediateRender: true, lazy: false },
          extra.at
        );
      }

      ScrollTrigger.create({
        trigger: el,
        start: ENTRANCE_START,
        once: true,
        onEnter: (self) => playEntrance(entrance, self.getVelocity()),
      });
    },
    { dependencies: [direction, delay, detail, disabled], scope: container }
  );

  return (
    <div
      ref={container}
      className={className}
      style={{
        height: fullHeight ? '100%' : 'auto',
        display: fullHeight ? 'flex' : 'block',
        flexDirection: 'column',
      }}
    >
      {children}
    </div>
  );
};

export default Reveal;
