import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isMotionPaused } from '../../lib/motion';
import { closeOverlay } from '../../lib/overlays';
import { useModal } from './useModal';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const A4_LANDSCAPE = 1.414;

export interface ViewerItem {
  key: string;
  title: string;
  meta: string;
  description: string;
  /** The small copy, which shows at once. */
  thumb: string | undefined;
  /** The full picture. */
  original: string | undefined;
  /** What the link in the bar opens, when it is not the full picture. */
  documentUrl?: string;
}
/** How far a finger has to travel sideways to change picture. */
const SWIPE_DISTANCE = 56;

interface Box {
  left: number;
  top: number;
  width: number;
}

/** Where the picture itself sits inside a card, without the bars that `object-fit: contain` leaves. */
function getPictureBox(image: HTMLImageElement): Box {
  const box = image.getBoundingClientRect();
  const ratio = image.naturalWidth / image.naturalHeight || A4_LANDSCAPE;
  const width = Math.min(box.width, box.height * ratio);
  return {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - width / ratio) / 2,
    width,
  };
}

/** The keyframe that places `image` exactly over `box`. */
function overlapping(image: HTMLElement, box: Box): Keyframe {
  const own = image.getBoundingClientRect();
  const scale = box.width / own.width;
  return {
    transformOrigin: '0 0',
    transform: `translate(${box.left - own.left}px, ${box.top - own.top}px) scale(${scale})`,
  };
}

const IN_PLACE: Keyframe = { transformOrigin: '0 0', transform: 'none' };

/** The card's own picture steps aside while the viewer's picture flies from or to it. */
const setCardPictureHidden = (picture: HTMLElement, hidden: boolean): void => {
  picture.style.opacity = hidden ? '0' : '';
};

/** The picture on the page, when the visitor can see it right now. */
function findVisibleCard(selector: string): HTMLImageElement | null {
  const image = document.querySelector<HTMLImageElement>(selector);
  if (!image) return null;
  const box = image.getBoundingClientRect();
  const isVisible =
    box.width > 0 &&
    box.bottom > 0 &&
    box.top < window.innerHeight &&
    box.left > -box.width / 2 &&
    box.right < window.innerWidth + box.width / 2;
  return isVisible ? image : null;
}

interface ImageViewerProps {
  items: ViewerItem[];
  startKey: string;
  /** The image the viewer grows out of, when there is one. */
  origin: HTMLElement | null;
  /** What one item is called, for the arrow buttons. */
  itemName: string;
  /** Width of the small copies, in pixels. */
  thumbWidth: number;
  /** Finds an item's picture on the page, to shrink back into when closing. */
  getPageSelector: (key: string) => string;
  /** Called when the visitor moves on to another item. */
  onShow?: (key: string) => void;
}

/** A full-screen viewer for a set of pictures: zoom, swipe, arrow keys and Back to close. */
const ImageViewer = ({
  items,
  startKey,
  origin,
  itemName,
  thumbWidth,
  getPageSelector,
  onShow,
}: ImageViewerProps) => {
  const [index, setIndex] = useState(() =>
    Math.max(0, items.findIndex((item) => item.key === startKey))
  );
  const [arrivesFrom, setArrivesFrom] = useState<'left' | 'right' | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [closing, setClosing] = useState(false);
  const [sharpKey, setSharpKey] = useState<string | null>(null);
  const [ratio, setRatio] = useState(() =>
    origin instanceof HTMLImageElement && origin.naturalWidth
      ? origin.naturalWidth / origin.naturalHeight
      : A4_LANDSCAPE
  );

  const dialogRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  useModal(dialogRef);

  const item = items[index];
  const key = item?.key ?? '';
  const thumb = item?.thumb;
  const original = item?.original;
  const documentUrl = item?.documentUrl ?? original;
  const isPdf = /\.pdf$/i.test(documentUrl ?? '');

  // Grow out of the card that was clicked.
  useLayoutEffect(() => {
    const image = imageRef.current;
    if (!image || isMotionPaused()) return;
    if (!(origin instanceof HTMLImageElement)) {
      image.animate([{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], {
        duration: 300,
        easing: EASE,
      });
      return;
    }
    const growth = image.animate([overlapping(image, getPictureBox(origin)), IN_PLACE], {
      duration: 460,
      easing: EASE,
    });
    setCardPictureHidden(origin, true);
    const showOrigin = () => setCardPictureHidden(origin, false);
    growth.finished.then(showOrigin, showOrigin);
    return showOrigin;
  }, [origin]);

  // The Back button closes the viewer instead of leaving the page, which matters most on phones.
  useEffect(() => {
    window.history.pushState({ ...window.history.state, isViewer: true }, '');
    window.addEventListener('popstate', closeOverlay);
    return () => {
      window.removeEventListener('popstate', closeOverlay);
      // Closed another way: take the extra history entry out again.
      if (window.history.state?.isViewer) window.history.back();
    };
  }, []);

  // The small copy shows at once. The full picture replaces it only where the extra detail can be seen.
  useEffect(() => {
    const image = imageRef.current;
    if (!image || !original || original === thumb) return;
    if (image.offsetWidth * window.devicePixelRatio < thumbWidth * 1.2) return;
    let active = true;
    const full = new Image();
    full.src = original;
    full.decode().then(
      () => active && setSharpKey(key),
      () => undefined
    );
    return () => {
      active = false;
    };
  }, [key, original, thumb, thumbWidth, zoomed]);

  const go = (step: 1 | -1) => {
    if (items.length < 2 || closing) return;
    setZoomed(false);
    setArrivesFrom(step === 1 ? 'right' : 'left');
    const next = (index + step + items.length) % items.length;
    setIndex(next);
    onShow?.(items[next].key);
  };

  const toggleZoom = (clientX?: number, clientY?: number) => {
    const image = imageRef.current;
    const frame = frameRef.current;
    if (!image || !frame) return;

    const before = image.getBoundingClientRect();
    const frameBox = frame.getBoundingClientRect();
    const x = clientX ?? frameBox.left + frameBox.width / 2;
    const y = clientY ?? frameBox.top + frameBox.height / 2;
    flushSync(() => setZoomed(!zoomed));

    // Keep the spot that was clicked under the pointer.
    frame.scrollLeft = ((x - before.left) / before.width) * image.offsetWidth - (x - frameBox.left);
    frame.scrollTop = ((y - before.top) / before.height) * image.offsetHeight - (y - frameBox.top);
    if (!isMotionPaused()) {
      image.animate([overlapping(image, before), IN_PLACE], { duration: 300, easing: EASE });
    }
  };

  const close = () => {
    if (closing) return;
    const image = imageRef.current;
    if (!image || isMotionPaused()) {
      closeOverlay();
      return;
    }

    flushSync(() => {
      setZoomed(false);
      setClosing(true);
    });
    const card = findVisibleCard(getPageSelector(key));
    if (card) setCardPictureHidden(card, true);
    const exit = card
      ? image.animate([IN_PLACE, overlapping(image, getPictureBox(card))], { duration: 340, easing: EASE, fill: 'forwards' })
      : image.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.95)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
    const finish = () => {
      if (card) setCardPictureHidden(card, false);
      closeOverlay();
    };
    exit.finished.then(finish, finish);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else return;
    e.preventDefault();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const frame = e.currentTarget;
    if (!e.isPrimary || e.button !== 0) return;
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      left: frame.scrollLeft,
      top: frame.scrollTop,
      moved: false,
    };
    if (e.pointerType === 'mouse') frame.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) drag.moved = true;
    if (!drag.moved) return;

    if (!zoomed) {
      imageRef.current?.style.setProperty('translate', `${dx}px`);
    } else if (e.pointerType === 'mouse') {
      e.currentTarget.scrollLeft = drag.left - dx;
      e.currentTarget.scrollTop = drag.top - dy;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    imageRef.current?.style.removeProperty('translate');
    if (!drag || e.type === 'pointercancel') return;

    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      const image = imageRef.current?.getBoundingClientRect();
      const onImage =
        image &&
        e.clientX >= image.left &&
        e.clientX <= image.right &&
        e.clientY >= image.top &&
        e.clientY <= image.bottom;
      if (onImage) toggleZoom(e.clientX, e.clientY);
      else close();
    } else if (!zoomed && Math.abs(dx) > SWIPE_DISTANCE) {
      go(dx < 0 ? 1 : -1);
    }
  };

  if (!item) return null;

  return (
    <div
      ref={dialogRef}
      className={`cert-viewer ${closing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-viewer-title"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      <div className="overlay-scrim overlay-scrim--dark" onClick={close} />

      <div className="cert-viewer-bar">
        <span className="cert-viewer-count">
          {index + 1} / {items.length}
        </span>
        <div className="cert-viewer-tools">
          <button
            type="button"
            className="cert-viewer-btn"
            onClick={() => toggleZoom()}
            aria-pressed={zoomed}
            aria-label="Zoom"
            title={zoomed ? 'Zoom out' : 'Zoom in'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d={zoomed ? 'm20 20-4-4M8 11h6' : 'm20 20-4-4M8 11h6M11 8v6'} />
            </svg>
          </button>
          <a className="cert-viewer-open" href={documentUrl} target="_blank" rel="noopener noreferrer">
            {isPdf ? 'Open PDF' : 'Open original'} <span aria-hidden="true">↗</span>
          </a>
          <button type="button" className="cert-viewer-btn" onClick={close} aria-label="Close" title="Close (Esc)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={frameRef}
        className={`cert-viewer-frame ${zoomed ? 'is-zoomed' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <img
          key={key}
          ref={imageRef}
          className="cert-viewer-image cursor-target"
          data-cursor-label={zoomed ? 'Zoom out' : 'Zoom in'}
          data-arrives-from={arrivesFrom ?? undefined}
          src={sharpKey === key ? original : thumb}
          alt={item.title}
          draggable={false}
          style={{ '--ratio': ratio } as React.CSSProperties}
          onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
        />
      </div>

      {items.length > 1 && (
        <>
          <button
            type="button"
            className="cert-viewer-btn cert-viewer-step cert-viewer-step--prev"
            onClick={() => go(-1)}
            aria-label={`Previous ${itemName}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            className="cert-viewer-btn cert-viewer-step cert-viewer-step--next"
            onClick={() => go(1)}
            aria-label={`Next ${itemName}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </>
      )}

      <div className="cert-viewer-caption" aria-live="polite">
        <h2 id="cert-viewer-title">{item.title}</h2>
        <p className="cert-viewer-meta">{item.meta}</p>
        <p className="cert-viewer-desc">{item.description}</p>
      </div>
    </div>
  );
};

export default ImageViewer;
