import { useEffect, useRef, useState } from 'react';
import { getAskedPage, getHandnoteHash, HANDNOTE_ID } from '../../handnote/address';
import { buildSheets } from '../../handnote/content';
import { createFlipbook, type Flipbook, type FlipState } from '../../handnote/flipbook';
import { loadHandnote } from '../../handnote/library';
import { renderPage, resolveSource } from '../../handnote/renderPage';
import { createRustle } from '../../handnote/rustle';
import type { Handnote, Sheet } from '../../handnote/types';
import { isMotionPaused } from '../../lib/motion';
import { isLite } from '../../lib/quality';
import HandnoteText from './HandnoteText';

const FONTS = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Patrick+Hand&display=swap';
/** The book does not wait longer than this for the handwriting, in milliseconds. */
const FONT_PATIENCE = 1500;

/** Loads the handwriting the first time a notebook is opened. */
async function loadFonts(): Promise<void> {
  if (!document.querySelector(`link[href="${FONTS}"]`)) {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONTS });
    const loaded = new Promise((resolve) => {
      link.onload = link.onerror = resolve;
    });
    document.head.append(link);
    await loaded;
  }
  await Promise.all([document.fonts.load('16px "Patrick Hand"'), document.fonts.load('700 16px Caveat')]);
}

/** Says in the console which pages hold more than fits on the paper. Text never shrinks to fit. */
function warnAboutLongPages(note: Handnote): void {
  const sheets = buildSheets(note);
  const desk = document.createElement('div');
  desk.className = 'hn-measure';
  document.body.append(desk);
  sheets.forEach((sheet, i) => {
    const paper = renderPage(sheet, i, 'right', getHandnoteHash);
    desk.append(paper);
    const content = paper.querySelector<HTMLElement>('.hn-content');
    // The last line belongs to the page number.
    const over = content && sheet.kind === 'page' && 'blocks' in sheet.page ? content.offsetTop + content.offsetHeight - (paper.offsetHeight - 25.6) : 0;
    if (over > 2) console.warn(`[handnote] ${note.slug}: page ${i} is about ${Math.ceil(over / 25.6)} lines too long`);
  });
  desk.remove();
}

const getScan = (sheet: Sheet | undefined): string | null =>
  sheet?.kind === 'page' && 'scan' in sheet.page ? resolveSource(sheet.page.scan.src) : null;

/** Fetches the scans a visitor can turn to next, so that no page arrives empty. */
function preloadScans(sheets: Sheet[], pages: number[]): void {
  for (let page = pages[0] - 3; page <= pages[0] + 5; page++) {
    const source = getScan(sheets[page]);
    if (source) new Image().src = source;
  }
}

const describe = (state: FlipState | null, pageCount: number): string => {
  if (!state) return 'Opening the notebook';
  if (state.atStart) return 'Front cover';
  if (state.atEnd) return 'Back cover';
  const { pages } = state;
  return `${pages.length > 1 ? `Pages ${pages[0]}–${pages[1]}` : `Page ${pages[0]}`} of ${pageCount - 2}`;
};

/** The notebook of a project: a book to leaf through, and the same as plain text. */
const HandnoteSection = ({ slug, number }: { slug: string; number: string }) => {
  const [note, setNote] = useState<Handnote | null>(null);
  const [state, setState] = useState<FlipState | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [wantsText, setWantsText] = useState(false);
  const [hasSound, setHasSound] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Flipbook | null>(null);
  const soundRef = useRef<ReturnType<typeof createRustle> | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let isGone = false;

    const open = async () => {
      try {
        const patience = new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE));
        const [loaded] = await Promise.all([loadHandnote(slug), Promise.race([loadFonts().catch(() => undefined), patience])]);
        if (isGone) return;
        setNote(loaded);
        if (import.meta.env.DEV) warnAboutLongPages(loaded);
        const sheets = buildSheets(loaded);
        const asked = getAskedPage() ?? 0;
        const initialPage = asked < sheets.length ? asked : 0;
        bookRef.current = createFlipbook(stage, {
          pageCount: sheets.length,
          renderPage: (page, side) => renderPage(sheets[page], page, side, getHandnoteHash),
          initialPage,
          hasIntro: initialPage === 0,
          isStill: isMotionPaused,
          isLite,
          onTurn: () => soundRef.current?.play(),
          onChange: (next) => {
            setState(next);
            preloadScans(sheets, next.pages);
            // Shareable, without a new entry for the Back button on every page.
            const { pathname, search } = window.location;
            window.history.replaceState(window.history.state, '', pathname + search + (next.atStart ? '' : getHandnoteHash(next.pages[0])));
          },
        });
      } catch (error) {
        console.error('[handnote]', error);
        if (!isGone) setHasFailed(true);
      }
    };
    // Nothing is loaded before the visitor comes near.
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        void open();
      },
      { rootMargin: '700px' }
    );
    watcher.observe(stage);
    const onHashChange = () => {
      const asked = getAskedPage();
      if (asked !== null) bookRef.current?.goToPage(asked);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      isGone = true;
      watcher.disconnect();
      window.removeEventListener('hashchange', onHashChange);
      bookRef.current?.destroy();
      bookRef.current = null;
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [slug]);

  const toggleSound = () => {
    if (hasSound) {
      soundRef.current?.close();
      soundRef.current = null;
    } else {
      soundRef.current = createRustle();
      soundRef.current.play();
    }
    setHasSound(!hasSound);
  };

  const showsText = note !== null && (wantsText || hasFailed);
  const sheets = note ? buildSheets(note) : [];
  const pageCount = sheets.length;
  // Handwriting from a scan is small on the page, so it can be opened in full size.
  const scans = (state?.pages ?? []).flatMap((page) => {
    const source = getScan(sheets[page]);
    return source ? [{ page, source }] : [];
  });

  return (
    <section id={HANDNOTE_ID} className="case-study-section hn-section" aria-label="Handnote">
      <div className="hn-head">
        <div>
          <span className="case-study-eyebrow">{number} / Handnote</span>
          <h2 className="case-study-heading">From my notebook</h2>
        </div>
        {!hasFailed && (
          <button type="button" className="hn-button" aria-pressed={wantsText} onClick={() => setWantsText(!wantsText)} disabled={!note}>
            {wantsText ? 'Back to the notebook' : 'Read as text'}
          </button>
        )}
      </div>

      {/* The engine owns what is inside. React never renders anything here. */}
      <div
        ref={stageRef}
        className="hn-stage"
        role="group"
        aria-label={note ? `Notebook: ${note.title}. Use the arrow keys to turn pages` : 'Notebook'}
        tabIndex={0}
        hidden={showsText || hasFailed}
      />

      {!showsText && !hasFailed && (
        <div className="hn-controls">
          <button type="button" className="hn-button hn-button--main" onClick={() => bookRef.current?.prev()} disabled={!state || state.atStart}>
            Previous
          </button>
          <span className="hn-status" role="status">{describe(state, pageCount)}</span>
          <button type="button" className="hn-button hn-button--main" onClick={() => bookRef.current?.next()} disabled={!state || state.atEnd}>
            Next
          </button>
          <button type="button" className="hn-button" onClick={() => bookRef.current?.goToPage(1)} disabled={!state}>
            Contents
          </button>
          <button type="button" className="hn-button" aria-pressed={hasSound} onClick={toggleSound}>
            Sound: {hasSound ? 'on' : 'off'}
          </button>
          {scans.map(({ page, source }) => (
            <a key={page} className="hn-button" href={source} target="_blank" rel="noopener noreferrer">
              Open page {page} large
            </a>
          ))}
          <p className="hn-hint">Drag a page to turn it, tap it, or use the arrow keys.</p>
        </div>
      )}

      {showsText && <HandnoteText note={note} />}
      {hasFailed && !note && <p className="hn-hint">The notebook could not be loaded. Please try again later.</p>}
    </section>
  );
};

export default HandnoteSection;
