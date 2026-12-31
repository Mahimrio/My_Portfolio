/** Frames in one measurement. */
const WINDOW = 60;
/** This many slow measurements switch to the light look. Loading may cause one or two. */
const SLOW_WINDOWS = 3;
/** 120 pictures a second is the goal, also on screens that could show more. */
const FASTEST_GOAL = 1000 / 120;
const MEMORY_KEY = 'light-look';

const root = document.documentElement;
const recent: number[] = [];
let slowWindows = 0;
/** Time between two pictures on this screen, in milliseconds: 16.7 at 60 Hz, 8.3 at 120 Hz. */
let screenInterval = 1000 / 60;

/**
 * True on devices that cannot keep up. They show plain panels instead of blurred glass (`is-lite` in index.css)
 * and draw fewer pixels. Everything still moves and answers.
 */
export const isLite = (): boolean => root.classList.contains('is-lite');

export const getScreenInterval = (): number => screenInterval;

function goLite(): void {
  root.classList.add('is-lite');
  try {
    sessionStorage.setItem(MEMORY_KEY, '1');
  } catch {
    // Private windows can refuse. It is then measured again on the next page.
  }
}

/** Runs before the first paint, so that a weak device does not start with the heavy look. */
export function startQuality(): void {
  const { hardwareConcurrency: cores = 8, deviceMemory = 8 } = navigator as Navigator & { deviceMemory?: number };
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  let isKnownSlow = false;
  try {
    isKnownSlow = sessionStorage.getItem(MEMORY_KEY) === '1';
  } catch {
    // Nothing remembered.
  }
  if (isKnownSlow || (isTouch && (cores <= 4 || deviceMemory <= 4))) goLite();
}

/** The background calls this for every picture it draws, with the time since the one before. */
export function noteFrame(interval: number): void {
  if (interval <= 0 || interval > 250) return;
  recent.push(interval);
  if (recent.length < WINDOW) return;
  recent.sort((a, b) => a - b);
  const fastest = recent[Math.floor(WINDOW * 0.1)];
  const usual = recent[WINDOW / 2];
  recent.length = 0;
  screenInterval = Math.max(FASTEST_GOAL, Math.min(screenInterval, fastest));
  if (isLite()) return;
  // Slow means below 50 pictures a second, or far below what a faster screen can show.
  if (usual > 20 || usual > screenInterval * 1.8) slowWindows += 1;
  else slowWindows = Math.max(0, slowWindows - 0.25);
  if (slowWindows >= SLOW_WINDOWS) goLite();
}
