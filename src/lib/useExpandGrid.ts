import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { isMotionPaused } from './motion';
import { jumpTo } from './scrollControl';

/** Room above the grid for badges that stick out of the first row. */
const BADGE_ROOM = 24;
/** How long a click may wait for the new pictures. */
const IMAGE_PATIENCE = 300;

interface ExpandGridOptions {
  gridSelector: string;
  /** Cards that always show. */
  pinnedCount: number;
  /** Optional selector inside the container for individual animated items. */
  itemSelector?: string;
  showAll: boolean;
  setShowAll: (showAll: boolean) => void;
  /** Pictures on the hidden cards. */
  images: (string | null | undefined)[];
}

/** Opens and closes the extra cards of a grid as one movement, with all the heavy work done before it starts. */
export function useExpandGrid({ gridSelector, pinnedCount, itemSelector, showAll, setShowAll, images }: ExpandGridOptions) {
  const [isCollapsing, setIsCollapsing] = useState(false);
  const busyRef = useRef(false);
  const picturesRef = useRef<Promise<unknown> | null>(null);

  /** Fetches and decodes the hidden pictures, so that they do not interrupt the animation. */
  const preload = () => {
    picturesRef.current ??= Promise.all(
      images.map((src) => {
        if (!src) return undefined;
        const image = new Image();
        image.src = src;
        return image.decode().catch(() => undefined);
      })
    );
    return picturesRef.current;
  };

  const animate = (grid: HTMLElement, from: number, to: number, onUpdate?: (height: number) => void) => {
    const extras = itemSelector
      ? Array.from(grid.querySelectorAll<HTMLElement>(itemSelector))
      : Array.from(grid.children).slice(pinnedCount);
    const opens = to > from;
    gsap.set(grid, {
      height: from + BADGE_ROOM,
      paddingTop: BADGE_ROOM,
      marginTop: -BADGE_ROOM,
      overflowY: 'clip',
      alignContent: 'start',
    });

    return new Promise<void>((resolve) => {
      const timeline = gsap.timeline({ paused: true, onComplete: resolve });
      timeline.to(grid, {
        height: to + BADGE_ROOM,
        duration: opens ? 0.75 : 0.6,
        ease: 'power3.inOut',
        onUpdate: () => onUpdate?.(grid.offsetHeight - BADGE_ROOM),
      });
      if (opens) {
        timeline.fromTo(
          extras,
          { opacity: 0, y: 44 },
          { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06, immediateRender: true },
          0.15
        );
      } else {
        timeline.to(extras, { opacity: 0, y: 24, duration: 0.35, ease: 'power2.in' }, 0);
      }
      // The first frame with the new cards is the slow one. The movement starts after it.
      requestAnimationFrame(() => requestAnimationFrame(() => timeline.play()));
    }).then(() => {
      gsap.set(extras, { clearProps: 'opacity,transform' });
      return () => gsap.set(grid, { clearProps: 'height,paddingTop,marginTop,overflowY,alignContent' });
    });
  };

  const expand = async (grid: HTMLElement) => {
    await Promise.race([preload(), new Promise((resolve) => setTimeout(resolve, IMAGE_PATIENCE))]);
    const from = grid.offsetHeight;
    flushSync(() => setShowAll(true));
    if (!isMotionPaused() && grid.isConnected) {
      const release = await animate(grid, from, grid.offsetHeight);
      release();
    }
  };

  const collapse = async (grid: HTMLElement) => {
    const extras = Array.from(grid.children).slice(pinnedCount) as HTMLElement[];
    const from = grid.offsetHeight;
    extras.forEach((card) => (card.style.display = 'none'));
    const to = grid.offsetHeight;
    extras.forEach((card) => (card.style.display = ''));

    // The page moves with the closing grid, so the button stays under the pointer.
    const scroll = window.scrollY;
    const follow = (height: number) => jumpTo(Math.max(0, scroll - (from - height)));

    let release: (() => void) | undefined;
    if (!isMotionPaused()) {
      setIsCollapsing(true);
      release = await animate(grid, from, to, follow);
    }
    flushSync(() => {
      setShowAll(false);
      setIsCollapsing(false);
    });
    release?.();
    if (!release) follow(to);
  };

  const toggle = async (e: React.MouseEvent<HTMLElement>) => {
    const grid = e.currentTarget.closest('section')?.querySelector<HTMLElement>(gridSelector);
    if (!grid || busyRef.current) return;
    busyRef.current = true;
    try {
      await (showAll ? collapse(grid) : expand(grid));
    } finally {
      busyRef.current = false;
      // Measuring the whole page is slow, so it waits until nothing moves.
      ScrollTrigger.refresh();
    }
  };

  return { toggle, preload, isExpanded: showAll && !isCollapsing };
}
