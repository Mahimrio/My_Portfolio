import { useEffect, useState, type CSSProperties } from 'react';

/** What the work starts from and what it becomes: embedded projects, DhakaPath and HydroSense-SWOT. */
const JOURNEYS = [
  { from: 'Solder', to: 'screen' },
  { from: 'Traffic', to: 'routes' },
  { from: 'Orbit', to: 'flood map' },
];
/** The line under the words fills in the same time (`hero-journey-fill` in index.css). */
const JOURNEY_TIME = 4600;

/** Only quotes with a known source. */
const QUOTES = [
  { text: 'What I cannot create, I do not understand.', author: 'Richard Feynman' },
  { text: 'The best way to predict the future is to invent it.', author: 'Alan Kay' },
  {
    text: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.',
    author: 'Alan Turing',
  },
  { text: 'Nothing in life is to be feared, it is only to be understood.', author: 'Marie Curie' },
];
const QUOTE_TIME = 8000;

/** Moves through a list by itself. It waits while motion is paused or the visitor rests on it. */
function useRotation(count: number, time: number, paused: boolean) {
  const [index, setIndex] = useState(0);
  const [isHeld, setIsHeld] = useState(false);

  useEffect(() => {
    if (paused || isHeld) return;
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % count), time);
    return () => window.clearTimeout(timer);
  }, [index, paused, isHeld, count, time]);

  return {
    index,
    isHeld,
    handlers: {
      onClick: () => setIndex((current) => (current + 1) % count),
      onPointerEnter: () => setIsHeld(true),
      onPointerLeave: () => setIsHeld(false),
    },
  };
}

/** A line beside the portrait that rolls from one kind of work to the next. A click rolls it on. */
export const HeroJourney = ({ paused }: { paused: boolean }) => {
  const { index, isHeld, handlers } = useRotation(JOURNEYS.length, JOURNEY_TIME, paused);
  const { from, to } = JOURNEYS[index];

  return (
    <button
      type="button"
      className={`hero-journey ${isHeld ? 'is-held' : ''}`}
      aria-label={`${from} to ${to}. Show the next one`}
      data-cursor-label="Next"
      {...handlers}
    >
      <span className="hero-journey-line">
        <span key={from}>{from}</span>
      </span>
      <span className="hero-journey-line">
        <em>to</em>
        <span key={to}>
          {to}
          <i>.</i>
        </span>
      </span>
      <span className="hero-journey-rule">
        <span key={`${index}-${isHeld}`} />
      </span>
    </button>
  );
};

/** Quotes under the buttons, written out word by word. A click shows the next one. */
export const HeroQuote = ({ paused }: { paused: boolean }) => {
  const { index, handlers } = useRotation(QUOTES.length, QUOTE_TIME, paused);
  const { text, author } = QUOTES[index];
  const words = text.split(' ');

  return (
    <button
      type="button"
      className="hero-quote"
      aria-label={`${text} ${author}. Show the next quote`}
      data-cursor-label="Next"
      {...handlers}
    >
      <span key={index} className="hero-quote-text">
        {words.map((word, i) => (
          <span key={i} style={{ '--word': i } as CSSProperties}>
            {i === 0 && '“'}
            {word}
            {i === words.length - 1 ? '”' : ' '}
          </span>
        ))}
      </span>
      <span key={author} className="hero-quote-author" style={{ '--word': words.length } as CSSProperties}>
        {author}
      </span>
    </button>
  );
};
