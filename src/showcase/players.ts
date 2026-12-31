import { createStore } from '../lib/createStore';
import type { Showcase, ShowcaseReport } from './showcases';
import type { Stage } from './stage';

interface PlayerState {
  /** `growing` while the model builds itself up. `failed` where 3D is not available. */
  phase: 'loading' | 'growing' | 'playing' | 'failed';
  report: ShowcaseReport;
}

/** How far below or above the screen a model starts to load. */
const START_DISTANCE = '1200px 0px';

/**
 * Keeps one 3D model. It is made once and then stays, so filtering the projects or opening a project page
 * and coming back shows it at once, just as the visitor left it.
 */
function createPlayer({ slug, load, start, controls }: Showcase) {
  const store = createStore<PlayerState>({ phase: 'loading', report: start });
  const update = (change: Partial<PlayerState>) => store.set({ ...store.get(), ...change });
  /** Where the sliders stand, in whole percent. Kept apart so that only they are drawn again when one moves. */
  const sliders = createStore<Record<string, number>>(
    Object.fromEntries(controls.flatMap((control) => (control.kind === 'slider' ? [[control.command, Math.round(control.initial * 100)]] : [])))
  );
  const slide = (command: string, value: number) => {
    const percent = Math.round(value * 100);
    if (sliders.get()[command] !== percent) sliders.set({ ...sliders.get(), [command]: percent });
  };
  const canvas = document.createElement('canvas');
  const labelLayer = document.createElement('div');
  canvas.className = 'showcase-canvas';
  labelLayer.className = 'showcase-labels';
  let stage: Stage | null = null;
  let hasStarted = false;

  const begin = async () => {
    if (hasStarted) return;
    hasStarted = true;
    try {
      const [{ createStage }, scene] = await Promise.all([import('./stage'), load()]);
      stage = await createStage({
        canvas,
        labelLayer,
        createScene: scene.default,
        onReport: (report) => update({ report }),
        onSlide: slide,
        onPhase: (phase) => update({ phase }),
      });
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error(`[showcase] Failed to load ${slug}:`, error);
      }
      update({ phase: 'failed' });
    }
  };

  return {
    use: store.use,
    useSliders: sliders.use,
    slide,
    send: (command: string, value?: number, valueY?: number) => stage?.command(command, value, valueY),
    /** Puts the model on the page. Returns the function that takes it off again. */
    show: (frame: HTMLElement) => {
      frame.append(canvas, labelLayer);
      stage?.redraw();
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          void begin();
        },
        { rootMargin: START_DISTANCE }
      );
      observer.observe(frame);
      return () => {
        observer.disconnect();
        canvas.remove();
        labelLayer.remove();
      };
    },
  };
}

const players = new Map<string, ReturnType<typeof createPlayer>>();

export function getPlayer(showcase: Showcase) {
  let player = players.get(showcase.slug);
  if (!player) {
    player = createPlayer(showcase);
    players.set(showcase.slug, player);
  }
  return player;
}
