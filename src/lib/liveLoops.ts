/**
 * Everything with a looping CSS animation. index.css plays a loop only while its element has `data-live`,
 * because the browser works on every running loop for every picture, even far away from the screen.
 */
const LOOPS =
  '.hero-section, .btn-primary, .project-link--live, .see-more-btn, .back-to-top-btn, .about-live-dot, .wire-demo, .footer-status-dot, .showcase-loading';

/** Starts and stops loops as they come on and go off the screen. */
export function startLiveLoops(): void {
  const seen = new WeakSet<Element>();
  const watcher = new IntersectionObserver(
    (entries) => entries.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-live', isIntersecting)),
    { rootMargin: '80px' }
  );
  let timer = 0;
  const collect = () => {
    timer = 0;
    document.querySelectorAll(LOOPS).forEach((element) => {
      if (seen.has(element)) return;
      seen.add(element);
      watcher.observe(element);
    });
  };
  new MutationObserver((changes) => {
    // Text that types itself changes many times a second and never brings new elements.
    if (!timer && changes.some(({ addedNodes }) => [...addedNodes].some((node) => node instanceof Element))) {
      timer = window.setTimeout(collect, 60);
    }
  }).observe(document.body, { childList: true, subtree: true });
  collect();
}
