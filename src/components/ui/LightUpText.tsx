import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ENTRANCE_START, playEntrance } from '../../lib/motion';

/** Text in pieces. Words between asterisks stand out: "I build *web apps*". */
const toWords = (text: string) =>
  text.split(/(\*[^*]+\*)/).flatMap((part) => {
    const isStrong = part.startsWith('*');
    return part
      .replaceAll('*', '')
      .split(/(?<=\s)/)
      .filter(Boolean)
      .map((word) => ({ word, isStrong }));
  });

/** A text whose words light up one after another the first time it scrolls into view. */
const LightUpText = ({ text, className }: { text: string; className: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const light = gsap.fromTo(
        el.children,
        { opacity: 0.16 },
        {
          opacity: 1,
          duration: 0.35,
          ease: 'power1.out',
          // Quick enough for somebody who scrolls straight on.
          stagger: { amount: 0.45 },
          delay: 0.1,
          paused: true,
          immediateRender: true,
          lazy: false,
          clearProps: 'opacity',
        }
      );
      ScrollTrigger.create({
        trigger: el,
        start: ENTRANCE_START,
        once: true,
        onEnter: (self) => playEntrance(light, self.getVelocity()),
      });
    },
    { scope: ref }
  );

  const words: ReactNode[] = toWords(text).map(({ word, isStrong }, i) =>
    isStrong ? <em key={i}>{word}</em> : <span key={i}>{word}</span>
  );
  return (
    <p ref={ref} className={className}>
      {words}
    </p>
  );
};

export default LightUpText;
