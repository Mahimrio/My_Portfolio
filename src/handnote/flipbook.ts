import { clamp, getLastPosition, getPages, getPageWidth, getStripAngles, PAGE_EM, toPosition, TWO_PAGES_FROM } from './geometry.ts';
import type { Side } from './renderPage.ts';

export interface FlipState {
  /** The pages that can be read now, from left to right. */
  pages: number[];
  atStart: boolean;
  atEnd: boolean;
  isSingle: boolean;
}

export interface FlipbookOptions {
  /** Even, and at least 4. */
  pageCount: number;
  renderPage: (page: number, side: Side) => HTMLElement;
  initialPage?: number;
  /** Lifts the cover a little once, to show that it opens. */
  hasIntro?: boolean;
  /** True while pages have to change without moving. */
  isStill?: () => boolean;
  /** Weak devices bend the paper in fewer places. */
  isLite?: () => boolean;
  onChange?: (state: FlipState) => void;
  /** A page is on its way over. */
  onTurn?: () => void;
}

export interface Flipbook {
  next: () => void;
  prev: () => void;
  goToPage: (page: number) => void;
  destroy: () => void;
}

interface Turn {
  low: number;
  high: number;
  from: number;
  to: number;
  strips: { strip: HTMLElement; shades: [HTMLElement, HTMLElement] }[];
  isStiff: boolean;
  /** 0 lies on the right, and 1 on the left. */
  progress: number;
  /** Only lifted a little, by the intro or because the mouse is at the edge. */
  isPeek: boolean;
}

const TURN_TIME = 950;
const LET_GO_TIME = 750;
const DRAG_START = 7;
/** Pixels per millisecond that count as a flick. */
const FLICK = 0.45;
const PEEK = 0.055;

/**
 * A notebook with pages that bend while they turn. A turning page is a chain of narrow strips, each hinged on the
 * one before. It knows nothing about React or the site, and everything inside `stage` belongs to it.
 */
export function createFlipbook(stage: HTMLElement, options: FlipbookOptions): Flipbook {
  const { pageCount, renderPage, onChange, onTurn } = options;
  const isStill = () => options.isStill?.() ?? false;
  const add = (parent: HTMLElement, className: string) => {
    const node = document.createElement('div');
    node.className = className;
    parent.append(node);
    return node;
  };
  const book = add(stage, 'hn-book');
  const [edgeLeft, edgeRight] = ['left', 'right'].map((side) => {
    const edge = add(book, `hn-edge hn-edge--${side}`);
    // Real sheets behind the page, each a hair larger than the one above.
    for (let i = 5; i > 0; i--) add(edge, 'hn-sheet').style.setProperty('--hn-j', String(i));
    return edge;
  });
  const left = add(book, 'hn-half hn-half--left');
  const right = add(book, 'hn-half hn-half--right');
  const castLeft = add(book, 'hn-half hn-half--left hn-cast');
  const castRight = add(book, 'hn-half hn-half--right hn-cast');
  const leaf = add(book, 'hn-leaf');
  leaf.setAttribute('aria-hidden', 'true');
  leaf.inert = true;

  let isSingle = false;
  let width = 0;
  let stripCount = 18;
  let position = 0;
  let turn: Turn | null = null;
  let frame = 0;
  let timer = 0;
  let isDestroyed = false;
  let isPlaced = false;
  let drag: { id: number; x: number; time: number; direction: 0 | 1 | -1; isOnLink: boolean } | null = null;
  /** A drag that began on a link must not open it. */
  let ignoresClick = false;

  const last = () => getLastPosition(pageCount, isSingle);
  const make = (page: number, side: Side) => (page >= 0 && page < pageCount ? renderPage(page, side) : null);
  const makeLeft = (at: number) => {
    if (!isSingle) return make(2 * at - 1, 'left');
    const back = document.createElement('article');
    back.className = 'hn-page hn-page--left hn-page--back';
    return back;
  };
  const makeRight = (at: number) => make(isSingle ? at : 2 * at, 'right');
  const fill = (half: HTMLElement, page: HTMLElement | null) => half.replaceChildren(...(page ? [page] : []));
  /** A closed book lies in the middle. */
  const getShift = (at: number) => (isSingle ? 0 : at === 0 ? -width / 2 : at === last() ? width / 2 : 0);

  const setEdges = (at: number) => {
    const share = at / last();
    const show = (edge: HTMLElement, thickness: number) => {
      edge.style.display = thickness > 0 ? '' : 'none';
      edge.style.setProperty('--hn-k', thickness.toFixed(3));
    };
    show(edgeLeft, isSingle ? 0 : share);
    show(edgeRight, 1 - share);
    // While a cover turns, there is no paper on the empty side until the board lands there.
    const late = (progress: number) => clamp((progress - 0.93) / 0.07);
    edgeLeft.style.opacity = String(turn && !isSingle && turn.low === 0 ? late(turn.progress) : 1);
    edgeRight.style.opacity = String(turn && !isSingle && turn.high === last() ? late(1 - turn.progress) : 1);
  };

  const rest = () => {
    fill(left, isSingle ? null : makeLeft(position));
    fill(right, makeRight(position));
    leaf.replaceChildren();
    leaf.style.display = 'none';
    castLeft.style.opacity = castRight.style.opacity = '0';
    book.style.transform = `translateX(${getShift(position)}px)`;
    setEdges(position);
  };
  const tell = () =>
    onChange?.({ pages: getPages(position, pageCount, isSingle), atStart: position === 0, atEnd: position === last(), isSingle });

  const draw = (progress: number) => {
    if (!turn) return;
    turn.progress = progress;
    let before = 0;
    getStripAngles(progress, turn.strips.length, turn.isStiff).forEach((angle, i) => {
      const { strip, shades } = turn!.strips[i];
      strip.style.transform = `rotateY(${(before - angle).toFixed(3)}deg)`;
      before = angle;
      const shade = Math.sin((angle * Math.PI) / 180);
      shades[0].style.opacity = (shade * 0.3).toFixed(3);
      shades[1].style.opacity = (shade * 0.16).toFixed(3);
    });
    const height = Math.sin(Math.PI * progress);
    castRight.style.opacity = String(turn.high === last() && !isSingle ? 0 : height * 0.6 * (1 - progress * 0.6));
    castLeft.style.opacity = String(turn.low === 0 || isSingle ? 0 : height * 0.6 * progress);
    const [low, high] = [getShift(turn.low), getShift(turn.high)];
    book.style.transform = `translateX(${(low + (high - low) * progress).toFixed(2)}px)`;
    setEdges(turn.low + (turn.high - turn.low) * progress);
  };

  const finish = () => {
    cancelAnimationFrame(frame);
    if (!turn) return;
    const hasMoved = position !== turn.to;
    position = turn.to;
    turn = null;
    rest();
    if (hasMoved) tell();
  };

  const start = (goal: number, isPeek = false): Turn | null => {
    finish();
    const to = clamp(goal, 0, last());
    if (to === position || width === 0) return null;
    const [low, high] = [Math.min(position, to), Math.max(position, to)];
    const size = width / stripCount;
    const [front, back] = [makeRight(low), makeLeft(high)];
    fill(left, isSingle ? null : makeLeft(low));
    fill(right, makeRight(high));

    const strips: Turn['strips'] = [];
    let parent: HTMLElement = leaf;
    leaf.replaceChildren();
    for (let i = 0; i < stripCount; i++) {
      const strip = add(parent, 'hn-strip');
      const createFace = (page: HTMLElement | null, side: 0 | 1) => {
        const face = add(strip, `hn-face ${side ? 'hn-face--back' : ''}`);
        if (page) {
          const copy = page.cloneNode(true) as HTMLElement;
          copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
          copy.style.left = `${-(side ? stripCount - 1 - i : i) * size}px`;
          face.append(copy);
        }
        return add(face, 'hn-shade');
      };
      strips.push({ strip, shades: [createFace(front, 0), createFace(back, 1)] });
      parent = strip;
    }
    leaf.style.display = 'block';
    turn = { low, high, from: position, to: isPeek ? position : to, strips, isStiff: low === 0 || (!isSingle && high === last()), progress: to > position ? 0 : 1, isPeek };
    draw(turn.progress);
    return turn;
  };

  /** Lets the page fall to one side. */
  const settle = (to: number, time: number) => {
    if (!turn) return;
    const current = turn;
    current.to = to;
    current.isPeek = false;
    if (isStill()) {
      finish();
      return;
    }
    const [from, goal] = [current.progress, to === current.high ? 1 : 0];
    const isFromRest = from === 0 || from === 1;
    const since = performance.now();
    const duration = Math.max(180, time * Math.abs(goal - from));
    const step = (now: number) => {
      const k = clamp((now - since) / duration);
      const eased = isFromRest ? (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2) : 1 - (1 - k) ** 2;
      draw(from + (goal - from) * eased);
      if (k < 1) frame = requestAnimationFrame(step);
      else finish();
    };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(step);
  };

  const goTo = (goal: number) => {
    window.clearTimeout(timer);
    const to = clamp(goal, 0, last());
    // A page that is already lifted goes on from there.
    if (turn?.isPeek && (to === turn.low || to === turn.high) && to !== position) {
      cancelAnimationFrame(frame);
      onTurn?.();
      settle(to, TURN_TIME);
      return;
    }
    if (!start(to)) return;
    onTurn?.();
    settle(to, TURN_TIME);
  };
  const step = (by: 1 | -1) => {
    if (turn && !turn.isPeek) finish();
    goTo(position + by);
  };
  const goToPage = (page: number) => {
    if (turn && !turn.isPeek) finish();
    goTo(toPosition(clamp(Math.round(page), 0, pageCount - 1), isSingle));
  };

  // ─── Lifting a corner ─────────────────────────────────────────────────────
  const lift = (by: 1 | -1) => {
    if (turn || drag || isStill()) return;
    const current = start(position + by, true);
    if (!current) return;
    const rested = current.progress;
    const since = performance.now();
    const step = (now: number) => {
      if (turn !== current || !current.isPeek) return;
      const k = clamp((now - since) / 260);
      draw(rested + by * PEEK * (1 - (1 - k) ** 3));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const drop = () => {
    if (turn?.isPeek) settle(turn.from, 700);
  };

  // ─── Mouse, touch and keys ────────────────────────────────────────────────
  const isControl = (target: EventTarget | null) =>
    target instanceof Element && target.closest('button, input, video, [data-hn-interactive]') !== null;

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary || isControl(e.target)) return;
    if (turn && !turn.isPeek) finish();
    window.clearTimeout(timer);
    ignoresClick = false;
    const isOnLink = e.target instanceof Element && e.target.closest('a') !== null;
    drag = { id: e.pointerId, x: e.clientX, time: e.timeStamp, direction: 0, isOnLink };
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = e.clientX - drag.x;
    if (drag.direction === 0) {
      if (Math.abs(moved) < DRAG_START) return;
      const by = moved < 0 ? 1 : -1;
      if (!start(position + by)) {
        drag = null;
        return;
      }
      turn!.to = position + by;
      drag.direction = by;
      ignoresClick = true;
      book.classList.add('is-dragged');
    }
    if (!turn) return;
    const share = clamp((-moved * drag.direction) / (width * (isSingle ? 0.95 : 1.7)));
    draw(drag.direction > 0 ? share : 1 - share);
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { x, time, direction, isOnLink } = drag;
    drag = null;
    book.classList.remove('is-dragged');
    if (direction !== 0 && turn) {
      const share = direction > 0 ? turn.progress : 1 - turn.progress;
      const speed = (-(e.clientX - x) * direction) / Math.max(1, e.timeStamp - time);
      const isTurned = e.type === 'pointerup' && (share > 0.3 || speed > FLICK);
      if (isTurned) onTurn?.();
      settle(isTurned ? turn.to : turn.from, LET_GO_TIME);
    } else if (e.type === 'pointerup' && !isOnLink) {
      const box = book.getBoundingClientRect();
      goTo(position + ((e.clientX - box.left) / box.width < (isSingle ? 0.3 : 0.5) ? -1 : 1));
    }
  };
  const onHover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || drag) return;
    const box = book.getBoundingClientRect();
    const share = (e.clientX - box.left) / box.width;
    // Where the closed book shows only half, its outer edge is in the middle.
    const by = share > (position === 0 && !isSingle ? 0.88 : 0.9) ? 1 : !isSingle && share < 0.1 ? -1 : 0;
    if (by === 0) drop();
    else if (!turn) lift(by);
  };
  const onClick = (e: MouseEvent) => {
    if (ignoresClick) {
      ignoresClick = false;
      e.preventDefault();
      return;
    }
    const link = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-page]') : null;
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    goToPage(Number(link.dataset.page));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') step(1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') step(-1);
    else if (e.key === 'Home') goToPage(0);
    else if (e.key === 'End') goToPage(pageCount - 1);
    else return;
    e.preventDefault();
  };
  const onDragStart = (e: Event) => e.preventDefault();

  // ─── Size ─────────────────────────────────────────────────────────────────
  const resize = () => {
    if (isDestroyed) return;
    const [stageWidth, stageHeight] = [stage.clientWidth, stage.clientHeight];
    const single = stageWidth < TWO_PAGES_FROM;
    const strips = options.isLite?.() ? 8 : single ? 12 : 18;
    const nextWidth = getPageWidth(stageWidth, stageHeight, single, strips);
    if (nextWidth < strips || (isPlaced && nextWidth === width && single === isSingle)) return;
    finish();
    drag = null;
    const page = isPlaced ? (isSingle ? position : Math.max(0, 2 * position - 1)) : clamp(options.initialPage ?? 0, 0, pageCount - 1);
    const isOther = !isPlaced || single !== isSingle;
    [width, isSingle, stripCount] = [nextWidth, single, strips];
    if (isOther) position = toPosition(page, isSingle);
    const size = width / PAGE_EM.width;
    for (const [name, value] of [['w', width], ['h', size * PAGE_EM.height], ['fs', size], ['sw', width / stripCount]] as const) {
      book.style.setProperty(`--hn-${name}`, `${value}px`);
    }
    book.classList.toggle('is-single', isSingle);
    const isFirst = !isPlaced;
    isPlaced = true;
    rest();
    if (isOther) tell();
    if (isFirst && options.hasIntro && position === 0) {
      timer = window.setTimeout(() => {
        lift(1);
        timer = window.setTimeout(drop, 750);
      }, 700);
    }
  };

  book.addEventListener('pointerdown', onDown);
  book.addEventListener('pointermove', onHover);
  book.addEventListener('pointerleave', drop);
  book.addEventListener('click', onClick);
  book.addEventListener('dragstart', onDragStart);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  stage.addEventListener('keydown', onKey);
  const watcher = new ResizeObserver(resize);
  watcher.observe(stage);
  resize();

  return {
    next: () => step(1),
    prev: () => step(-1),
    goToPage,
    destroy: () => {
      if (isDestroyed) return;
      isDestroyed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      watcher.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('keydown', onKey);
      book.remove();
    },
  };
}
