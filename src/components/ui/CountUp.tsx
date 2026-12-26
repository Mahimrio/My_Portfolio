import { useRef } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ENTRANCE_START, playEntrance } from '../../lib/motion';

/** Counts up to `value` the first time it scrolls into view. */
const CountUp = ({ value }: { value: number }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const counter = { shown: 0 };
      const show = () => {
        el.textContent = String(Math.round(counter.shown));
      };
      const count = gsap.to(counter, {
        shown: value,
        duration: 1.3,
        ease: 'power2.out',
        paused: true,
        onUpdate: show,
      });
      show();
      ScrollTrigger.create({
        trigger: el,
        start: ENTRANCE_START,
        once: true,
        onEnter: (self) => playEntrance(count, self.getVelocity()),
      });

      return () => {
        el.textContent = String(value);
      };
    },
    { dependencies: [value], scope: ref, revertOnUpdate: true }
  );

  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </>
  );
};

export default CountUp;
