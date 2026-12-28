import { useRef, useState, type CSSProperties } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { EXAMPLE_BASE, EXAMPLE_FACTORS } from '../../data/research';

const LONGEST = Math.max(...EXAMPLE_FACTORS.map((factor) => factor.push));

/** The idea of the maternal health proposal to try: the same score with and without its reasons. */
const ExplainFigure = () => {
  const frameRef = useRef<HTMLDivElement>(null);
  const touchedRef = useRef(false);
  const [showsWhy, setShowsWhy] = useState(false);
  const [high, setHigh] = useState(() => EXAMPLE_FACTORS.map((factor) => factor.startsHigh));

  // Opens as a black box and explains itself once it is well on the screen.
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: frameRef.current,
      start: 'top 45%',
      once: true,
      onEnter: () => {
        if (!touchedRef.current) setShowsWhy(true);
      },
    });
  });

  const choose = (next: boolean) => {
    touchedRef.current = true;
    setShowsWhy(next);
  };

  const score = EXAMPLE_FACTORS.reduce((sum, factor, i) => sum + (high[i] ? factor.push : 0), EXAMPLE_BASE);

  return (
    <div ref={frameRef} className={`research-figure ${showsWhy ? 'shows-why' : ''}`}>
      <div className="research-switch" role="group" aria-label="How the model answers">
        <button type="button" aria-pressed={!showsWhy} onClick={() => choose(false)}>
          Black box
        </button>
        <button type="button" aria-pressed={showsWhy} onClick={() => choose(true)}>
          Explained
        </button>
      </div>

      <p className="research-score" role="status">
        <strong>{score}%</strong> risk{showsWhy ? ', and here is why' : '. No reason given'}
      </p>

      <ul className="research-factors">
        {EXAMPLE_FACTORS.map((factor, i) => (
          <li key={factor.name}>
            <button
              type="button"
              aria-pressed={high[i]}
              aria-label={`${factor.name}: ${high[i] ? 'high' : 'normal'}. Change it`}
              onClick={() => setHigh((now) => now.map((value, k) => (k === i ? !value : value)))}
            >
              <span>{factor.name}</span>
              <span className="research-level">{high[i] ? 'high' : 'normal'}</span>
              <span className="research-push" aria-hidden="true">
                <i style={{ '--push': high[i] ? factor.push / LONGEST : 0.02 } as CSSProperties} />
                <b>{showsWhy ? `+${high[i] ? factor.push : 0}` : '?'}</b>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <p className="research-note">
        Click a reading to change it. Made-up numbers that show the idea, not results or medical advice.
      </p>
    </div>
  );
};

export default ExplainFigure;
