/** True while the visitor has paused motion with the toggle, or has asked their system for less of it. */
export function isMotionPaused(): boolean {
  return (
    document.documentElement.classList.contains('is-motion-paused') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

let settling = false;

/** Plays an entrance, or jumps to its end when motion is paused or the page is being restored. */
export function playEntrance(animation: gsap.core.Animation): void {
  if (settling || isMotionPaused()) {
    animation.progress(1);
  } else {
    animation.play();
  }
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
