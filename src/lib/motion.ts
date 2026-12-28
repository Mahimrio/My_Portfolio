/** Phase of the initial homepage splash-to-hero handoff. */
export type IntroPhase = 'waiting' | 'revealing' | 'idle';

/** True while the visitor has paused motion with the toggle, or has asked their system for less of it. */
export function isMotionPaused(): boolean {
  return (
    document.documentElement.classList.contains('is-motion-paused') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Where an entrance starts: when the top of its element is this far down the screen. */
export const ENTRANCE_START = 'top 94%';
/** Scrolling faster than this, in pixels per second, makes entrances quicker so they keep up. */
const CALM_SPEED = 1200;
const FASTEST = 2.5;

let settling = false;
/** Entrances that wait for the loading screen to lift. `null` when nothing covers the page. */
let waiting: Set<gsap.core.Animation> | null = null;

/** Plays an entrance, or jumps to its end when motion is paused or the page is being restored. */
export function playEntrance(animation: gsap.core.Animation, scrollSpeed = 0): void {
  if (settling || isMotionPaused()) {
    animation.progress(1);
    return;
  }
  if (waiting) {
    waiting.add(animation);
    return;
  }
  const speed = Math.abs(scrollSpeed);
  if (speed > CALM_SPEED) {
    animation.delay(0);
    animation.timeScale(Math.min(FASTEST, speed / CALM_SPEED));
  }
  animation.play();
}

/** Keeps entrances back while the loading screen covers the page. Returns the function that plays them. */
export function holdEntrances(): () => void {
  const held = new Set<gsap.core.Animation>();
  waiting = held;
  return () => {
    if (waiting !== held) return;
    waiting = null;
    held.forEach((animation) => playEntrance(animation));
  };
}

/** Entrances triggered inside `run` finish at once, so a visitor who comes back does not see them again. */
export function settleEntrances(run: () => void): void {
  settling = true;
  try {
    run();
  } finally {
    settling = false;
  }
}
