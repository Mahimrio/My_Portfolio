import { useEffect, type RefObject } from 'react';
import { lockScroll } from '../../lib/scrollControl';

/**
 * Behaviour every overlay shares: the page behind it stops scrolling and responding,
 * and focus moves in, then returns to where it was.
 */
export function useModal(focusRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const previousFocus = document.activeElement;
    const page = document.getElementById('root');
    const unlockScroll = lockScroll();
    page?.setAttribute('inert', '');
    focusRef.current?.focus({ preventScroll: true });

    return () => {
      page?.removeAttribute('inert');
      unlockScroll();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [focusRef]);
}
