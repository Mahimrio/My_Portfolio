import { Fragment, useRef } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { SectionTitle } from '../../data/sectionTitles';
import { ENTRANCE_START, isMotionPaused, playEntrance } from '../../lib/motion';

interface RevealHeadingProps {
  title: SectionTitle;
  as?: 'h2' | 'h3';
  className?: string;
  align?: 'center';
}

/** Types the command out, one letter at a time. */
const typeCommand = (el: Element, length: number) =>
  gsap.fromTo(
    el,
    { clipPath: 'inset(0 100% 0 0)' },
    {
      clipPath: 'inset(0 0% 0 0)',
      duration: length * 0.035,
      ease: `steps(${length})`,
      clearProps: 'clipPath',
      immediateRender: true,
      lazy: false,
    }
  );

/** A section title: a command types itself out, and the line rises into place one word at a time. */
const RevealHeading = ({ title, as: Tag = 'h2', className, align }: RevealHeadingProps) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const commandRef = useRef<HTMLSpanElement>(null);
  const { name, command, line, accent } = title;

  useGSAP(
    () => {
      const el = ref.current;
      const commandEl = commandRef.current;
      if (!el || !commandEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const entrance = gsap.timeline({ paused: true });
      entrance.add(typeCommand(commandEl, command.length), 0);
      entrance.fromTo(
        el.querySelectorAll('.heading-word > span'),
        { yPercent: 115, rotate: 5 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.09,
          immediateRender: true,
          lazy: false,
          clearProps: 'transform',
        },
        0
      );
      ScrollTrigger.create({
        trigger: el,
        start: ENTRANCE_START,
        once: true,
        onEnter: (self) => playEntrance(entrance, self.getVelocity()),
      });
    },
    { dependencies: [command], scope: ref }
  );

  const retype = () => {
    const commandEl = commandRef.current;
    if (!commandEl || isMotionPaused() || gsap.isTweening(commandEl)) return;
    typeCommand(commandEl, command.length);
  };

  const words = [
    ...line.split(' ').map((word) => ({ word, isAccent: false })),
    ...accent.split(' ').map((word) => ({ word, isAccent: true })),
  ];

  return (
    <Tag
      ref={ref}
      className={className}
      style={{ textAlign: align }}
      aria-label={`${name}: ${line} ${accent}`}
      onPointerEnter={retype}
    >
      <span className="heading-command" aria-hidden="true">
        <span className="heading-prompt">$</span> <span ref={commandRef}>{command}</span>
      </span>
      {words.map(({ word, isAccent }, index) => (
        <Fragment key={index}>
          {index > 0 && ' '}
          <span className={`heading-word ${isAccent ? 'is-accent' : ''}`} aria-hidden="true">
            <span>{word}</span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
};

export default RevealHeading;
