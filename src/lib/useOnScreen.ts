import { useEffect, useState, type RefObject } from 'react';

/** Whether an element is on the screen, so that work nobody sees can wait. True until it is known. */
export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [isOnScreen, setIsOnScreen] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const watcher = new IntersectionObserver(([entry]) => setIsOnScreen(entry.isIntersecting));
    watcher.observe(element);
    return () => watcher.disconnect();
  }, [ref]);
  return isOnScreen;
}
