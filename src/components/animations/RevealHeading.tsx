import { Fragment, useRef } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ENTRANCE_START, playEntrance } from '../../lib/motion';

interface RevealHeadingProps {
  children: string;
  as?: 'h2' | 'h3';
  className?: string;
  align?: 'center';
}

/** A section heading that rises into place one word at a time. */
const RevealHeading = ({ children, as: Tag = 'h2', className, align }: RevealHeadingProps) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const entrance = gsap.fromTo(
        el.querySelectorAll('.heading-word > span'),
        { yPercent: 115, rotate: 5 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.09,
          paused: true,
          immediateRender: true,
          clearProps: 'transform',
        }
      );
      ScrollTrigger.create({
        trigger: el,
        start: ENTRANCE_START,
        once: true,
        onEnter: (self) => playEntrance(entrance, self.getVelocity()),
      });
    },
    { dependencies: [children], scope: ref }
  );

  return (
    <Tag ref={ref} className={className} style={{ textAlign: align }} aria-label={children}>
      {children.split(' ').map((word, index) => (
        <Fragment key={index}>
          {index > 0 && ' '}
          <span className="heading-word" aria-hidden="true">
            <span>{word}</span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
};

export default RevealHeading;
