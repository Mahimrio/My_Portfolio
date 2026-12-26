import { isMotionPaused } from './motion';
import { isThemeTransitionRunning } from './theme';

const PART_NAMES = { media: 'project-media', title: 'project-title' } as const;

type Part = keyof typeof PART_NAMES;
type Parts = Partial<Record<Part, HTMLElement | null>>;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits until `check` finds something, but never longer than `limit`. */
export async function waitFor<T>(check: () => T | null, limit: number): Promise<T | null> {
  const end = performance.now() + limit;
  let found = check();
  while (!found && performance.now() < end) {
    // Animation frames stop while the browser prepares a transition, so this has to use a timer.
    await wait(16);
    found = check();
  }
  return found;
}

/** Waits for images to be ready to paint, but never longer than `limit`. */
export async function waitForImages(images: Iterable<HTMLImageElement>, limit: number): Promise<void> {
  const ready = Array.from(images, (image) => {
    image.loading = 'eager';
    return image.decode().catch(() => undefined);
  });
  await Promise.race([Promise.all(ready), wait(limit)]);
}

export const findProjectCard = (slug: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-project-card="${CSS.escape(slug)}"]`);

/** The pieces of a project card that travel to its case study. A flipped card travels whole. */
function getCardParts(slug: string): Parts {
  const card = findProjectCard(slug);
  if (!card) return {};
  if (card.querySelector('.is-flipped')) return { media: card };
  return {
    media: card.querySelector<HTMLElement>('.project-card-banner, .showcase-stage') ?? card,
    title: card.querySelector<HTMLElement>('.project-card-front .project-title, .showcase-title'),
  };
}

const getCaseStudyParts = (): Parts => ({
  media: document.querySelector<HTMLElement>('.case-study-browser, .case-study-build-card'),
  title: document.querySelector<HTMLElement>('.case-study-title'),
});

function isOnScreen(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  return (
    rect.width > 0 &&
    rect.top < window.innerHeight - 40 &&
    rect.bottom > 40 &&
    rect.left < window.innerWidth - 40 &&
    rect.right > 40
  );
}

/** Marks the pieces that should move instead of fade. Returns the function that unmarks them. */
function nameParts(parts: Parts): () => void {
  const named: HTMLElement[] = [];
  for (const part of Object.keys(PART_NAMES) as Part[]) {
    const element = parts[part];
    if (!element || !isOnScreen(element)) continue;
    element.style.setProperty('view-transition-name', PART_NAMES[part]);
    named.push(element);
  }
  return () => named.forEach((element) => element.style.removeProperty('view-transition-name'));
}

interface RouteTransitionOptions {
  /** `open` grows a card into its case study, `close` shrinks it back, `fade` only cross-fades. */
  kind: 'open' | 'close' | 'fade';
  slug: string | null;
  /** Shows the new page, scrolled and ready. */
  update: () => Promise<void>;
}

let latestRun = 0;

/** Animates a page change where the browser can and the visitor allows motion. Otherwise it just changes page. */
export async function runRouteTransition({ kind, slug, update }: RouteTransitionOptions): Promise<void> {
  const canAnimate =
    typeof document.startViewTransition === 'function' &&
    !document.hidden &&
    !isMotionPaused() &&
    !isThemeTransitionRunning();

  if (!canAnimate) {
    await update();
    return;
  }

  const run = ++latestRun;
  const root = document.documentElement;
  const moves = slug !== null && kind !== 'fade';
  const unnameOld = moves ? nameParts(kind === 'open' ? getCardParts(slug) : getCaseStudyParts()) : null;
  let unnameNew: (() => void) | null = null;
  root.classList.add('route-transition');

  const transition = document.startViewTransition(async () => {
    unnameOld?.();
    await update();
    if (moves) unnameNew = nameParts(kind === 'open' ? getCaseStudyParts() : getCardParts(slug));
  });

  // The browser rejects `ready` when it skips the animation. The page has still changed by then.
  transition.ready.catch(() => undefined);
  await transition.finished.catch(() => undefined);
  (unnameNew as (() => void) | null)?.();
  if (run === latestRun) root.classList.remove('route-transition');
}
