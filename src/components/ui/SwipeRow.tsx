import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isMotionPaused } from '../../lib/motion';
import { SWIPE_QUERY, useMediaQuery } from '../../lib/useMediaQuery';

interface SwipeRowProps {
  /** The grid this is on wider screens. */
  className: string;
  /** What is in the row, for screen readers: "projects". */
  label: string;
  count: number;
  /** Cards stacked in one column of the row. */
  perColumn?: number;
  /** The row goes back to the start when this changes. */
  resetKey?: string;
  children: ReactNode;
}

/** Scroll position of each column in the row. */
const getStops = (row: HTMLElement, perColumn: number): number[] => {
  const cards = Array.from(row.children) as HTMLElement[];
  const inset = cards[0]?.offsetLeft ?? 0;
  return cards.filter((_, index) => index % perColumn === 0).map((card) => card.offsetLeft - inset);
};

/** A grid that becomes a swipeable row on phones, with arrows and a position count. */
const SwipeRow = ({ className, label, count, perColumn = 1, resetKey, children }: SwipeRowProps) => {
  const isRow = useMediaQuery(SWIPE_QUERY);
  const rowRef = useRef<HTMLDivElement>(null);
  const [column, setColumn] = useState(0);

  const columns = Math.ceil(count / perColumn);
  const current = Math.min(column, columns - 1);

  useEffect(() => {
    const row = rowRef.current;
    if (!isRow || !row) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const stops = getStops(row, perColumn);
      const atEnd = row.scrollLeft >= row.scrollWidth - row.clientWidth - 4;
      if (atEnd) {
        setColumn(stops.length - 1);
        return;
      }
      let nearest = 0;
      stops.forEach((stop, index) => {
        if (Math.abs(stop - row.scrollLeft) < Math.abs(stops[nearest] - row.scrollLeft)) nearest = index;
      });
      setColumn(nearest);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    row.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      row.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [isRow, count, perColumn]);

  useEffect(() => {
    rowRef.current?.scrollTo({ left: 0, behavior: 'instant' });
  }, [resetKey]);

  const goTo = (next: number) => {
    const row = rowRef.current;
    if (!row || next < 0 || next >= columns) return;
    row.scrollTo({
      left: getStops(row, perColumn)[next],
      behavior: isMotionPaused() ? 'instant' : 'smooth',
    });
  };

  const first = current * perColumn + 1;
  const last = Math.min(count, first + perColumn - 1);

  return (
    <>
      <div ref={rowRef} className={`${className} swipe-row`}>
        {children}
      </div>

      {isRow && columns > 1 && (
        <div className="swipe-controls" role="group" aria-label={`Move through ${label}`}>
          <button
            type="button"
            className="swipe-btn"
            onClick={() => goTo(current - 1)}
            aria-disabled={current === 0}
            aria-label={`Previous ${label}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <span className="swipe-track" aria-hidden="true">
            <span style={{ width: `${100 / columns}%`, transform: `translateX(${current * 100}%)` }} />
          </span>
          <span className="swipe-count">
            {first === last ? first : `${first}–${last}`} / {count}
          </span>
          <button
            type="button"
            className="swipe-btn"
            onClick={() => goTo(current + 1)}
            aria-disabled={current === columns - 1}
            aria-label={`Next ${label}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
};

export default SwipeRow;
