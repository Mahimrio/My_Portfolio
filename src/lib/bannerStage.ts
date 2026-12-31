import { ART_HEIGHT, ART_WIDTH, BANNER_SCENES, type Scene } from './bannerScenes';
import { isMotionPaused } from './motion';
import { isLite } from './quality';

/** How long one banner plays by itself before the next visible one takes over, in seconds. */
const TURN = 4.5;

interface Banner {
  canvas: HTMLCanvasElement;
  card: HTMLElement;
  scene: Scene;
  visible: number;
  /** Fades between 0, just the picture, and 1. */
  level: number;
  time: number;
  x: number;
  y: number;
  isPlaced: boolean;
}

const banners = new Map<Element, Banner>();
let hovered: Banner | null = null;
let pointer: { x: number; y: number } | null = null;
let onTurn: Banner | null = null;
let turnTime = 0;
let frame = 0;
let lastFrame = 0;

/**
 * Only one banner is live at a time: the one under the mouse, or else the visible ones take turns.
 * That keeps the page calm and the work small, however many cards there are.
 */
const isIdle = () =>
  isMotionPaused() || document.hidden || document.documentElement.classList.contains('is-scroll-locked');

const isShowing = (banner: Banner) =>
  banner.visible >= 0.6 && !banner.card.querySelector('.project-flip-inner.is-flipped');

function pickLive(delta: number): Banner | null {
  if (hovered && isShowing(hovered)) {
    onTurn = hovered;
    turnTime = 0;
    return hovered;
  }
  turnTime += delta;
  if (onTurn && isShowing(onTurn) && turnTime < TURN) return onTurn;

  const showing = [...banners.values()].filter(isShowing);
  // In a phone row, the card in the middle has the most of itself on screen.
  if (matchMedia('(max-width: 768px)').matches) showing.sort((a, b) => b.visible - a.visible).splice(1);
  onTurn = showing.length > 0 ? showing[(showing.indexOf(onTurn!) + 1) % showing.length] : null;
  turnTime = 0;
  return onTurn;
}

/** Where the mouse is on the picture. The picture covers its frame, so part of it can be cut off. */
function toArt(canvas: HTMLCanvasElement, { x, y }: { x: number; y: number }) {
  const box = canvas.getBoundingClientRect();
  const scale = Math.max(box.width / ART_WIDTH, box.height / ART_HEIGHT) || 1;
  const limit = (value: number, max: number) => Math.min(max, Math.max(0, value));
  return [
    limit((x - box.left - box.width / 2) / scale + ART_WIDTH / 2, ART_WIDTH),
    limit((y - box.top - box.height / 2) / scale + ART_HEIGHT / 2, ART_HEIGHT),
  ] as const;
}

function clear(banner: Banner): void {
  banner.level = 0;
  banner.isPlaced = false;
  // An empty canvas holds no memory.
  banner.canvas.width = 0;
}

function paint(banner: Banner, isLive: boolean, delta: number): void {
  banner.level = Math.min(1, Math.max(0, banner.level + (isLive ? delta : -delta) / 0.45));
  if (banner.level === 0) {
    if (banner.canvas.width) clear(banner);
    return;
  }
  const { canvas, scene } = banner;
  if (canvas.width !== ART_WIDTH) {
    canvas.width = ART_WIDTH;
    canvas.height = ART_HEIGHT;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  banner.time += delta;
  const follows = banner === hovered && pointer;
  const [x, y] = follows ? toArt(canvas, follows) : scene.path(banner.time);
  const ease = banner.isPlaced ? 1 - Math.exp(-delta * (follows ? 11 : 5)) : 1;
  banner.x += (x - banner.x) * ease;
  banner.y += (y - banner.y) * ease;
  banner.isPlaced = true;

  ctx.clearRect(0, 0, ART_WIDTH, ART_HEIGHT);
  ctx.globalAlpha = banner.level;
  scene.draw({ ctx, time: banner.time, x: banner.x, y: banner.y });
}

function tick(now: number): void {
  frame = 0;
  if (isIdle()) {
    banners.forEach(clear);
    return;
  }
  // Weak devices skip pictures while a banner plays alone.
  if (hovered || !isLite() || now - lastFrame >= 30) {
    const delta = Math.min((now - lastFrame) / 1000, 0.06);
    lastFrame = now;
    const live = pickLive(delta);
    banners.forEach((banner) => {
      if (banner === live || banner.level > 0) paint(banner, banner === live, delta);
    });
    if (!live && [...banners.values()].every((banner) => banner.level === 0 && banner.visible < 0.6)) return;
  }
  frame = requestAnimationFrame(tick);
}

function wake(): void {
  if (!frame && banners.size > 0 && !isIdle()) frame = requestAnimationFrame(tick);
}

const visibility = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const banner = banners.get(entry.target);
      if (banner) banner.visible = entry.intersectionRatio;
    });
    wake();
  },
  { threshold: [0, 0.3, 0.6, 0.8, 1] }
);

// The pause button and open overlays both show as a class on <html>.
new MutationObserver(wake).observe(document.documentElement, { attributeFilter: ['class'] });
document.addEventListener('visibilitychange', wake);

/** Brings a project card's picture to life. Returns the function that stops it. */
export function addBanner(canvas: HTMLCanvasElement, slug: string): () => void {
  const scene = BANNER_SCENES[slug];
  const card = canvas.closest<HTMLElement>('.project-flip-card');
  if (!scene || !card) return () => undefined;

  const banner: Banner = { canvas, card, scene, visible: 0, level: 0, time: 0, x: 0, y: 0, isPlaced: false };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    hovered = banner;
    pointer = { x: e.clientX, y: e.clientY };
    wake();
  };
  const onLeave = () => {
    if (hovered === banner) hovered = null;
  };

  banners.set(canvas, banner);
  visibility.observe(canvas);
  card.addEventListener('pointermove', onMove, { passive: true });
  card.addEventListener('pointerleave', onLeave);
  return () => {
    onLeave();
    if (onTurn === banner) onTurn = null;
    banners.delete(canvas);
    visibility.unobserve(canvas);
    card.removeEventListener('pointermove', onMove);
    card.removeEventListener('pointerleave', onLeave);
  };
}
