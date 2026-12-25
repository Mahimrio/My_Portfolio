import { useEffect } from 'react';

/** Tells the card under the pointer where the pointer is, so its glow can follow. Mouse only. */
export function useCardGlow(paused: boolean): void {
  useEffect(() => {
    if (paused || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let frame = 0;
    let pointer: PointerEvent | null = null;

    const update = () => {
      frame = 0;
      const target = pointer?.target;
      const card = target instanceof Element ? target.closest<HTMLElement>('[data-glow]') : null;
      if (!card || !pointer) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--glow-x', `${Math.round(pointer.clientX - box.left)}px`);
      card.style.setProperty('--glow-y', `${Math.round(pointer.clientY - box.top)}px`);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer = e;
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(frame);
    };
  }, [paused]);
}
