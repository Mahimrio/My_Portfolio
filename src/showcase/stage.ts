import {
  ACESFilmicToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Intersection,
  type Mesh,
  type Object3D,
  type Texture,
} from 'three';
import { isMotionPaused } from '../lib/motion';
import { getScreenInterval, isLite } from '../lib/quality';
import { getTheme } from '../lib/theme';
import { approach, breathe, choose, clamp, type Theme } from './kit';
import { createReflections } from './reflections';
import type { ShowcaseReport } from './showcases';

export interface StageFrame {
  /** Seconds of play. Stands still while motion is paused. */
  time: number;
  /** Seconds since the last frame, for changes the visitor asked for. */
  delta: number;
  /** The same for things that move by themselves: 0 while motion is paused. */
  step: number;
  /** From 0 to 1 while the model builds itself up, and 1 from then on. */
  intro: number;
  /** Where the mouse points on the ground. */
  ground: Vector3 | null;
}

export interface StageLabel {
  element: HTMLElement;
  position: Vector3;
}

export interface StageTools {
  theme: Theme;
  /** Adds text that stays attached to a place in the model. */
  addLabel: (text: string, position: Vector3, kind?: string) => StageLabel;
  report: (report: ShowcaseReport) => void;
  /** Moves a slider, for when the model changes the value itself. From 0 to 1. */
  slide: (command: string, value: number) => void;
}

export interface StageScene {
  root: Object3D;
  /** What the camera frames: the middle of the model, and how much room it needs. */
  view: { center: Vector3; width: number; height: number; azimuth: number; polar: number };
  /** Height of the plane the mouse points at. */
  groundHeight?: number;
  /** Things the mouse can touch. */
  targets: Object3D[];
  update: (frame: StageFrame) => void;
  setTheme: (theme: Theme) => void;
  hover?: (hit: Intersection | null) => void;
  press?: (hit: Intersection | null, ground: Vector3 | null) => void;
  command: (name: string, value: number, valueY?: number) => void;
}

export type SceneFactory = (tools: StageTools) => Promise<StageScene>;

export interface StageOptions {
  canvas: HTMLCanvasElement;
  labelLayer: HTMLElement;
  createScene: SceneFactory;
  onReport: (report: ShowcaseReport) => void;
  onSlide?: (command: string, value: number) => void;
  /** The model starts to build itself up, and a little later it is ready to play with. */
  onPhase: (phase: 'growing' | 'playing') => void;
}

export interface Stage {
  command: (name: string, value?: number, valueY?: number) => void;
  /** Draws at once, for a canvas that has just been put back on the page. */
  redraw: () => void;
}

const FIELD_OF_VIEW = 26;
/** Seconds a model takes to build itself up. */
const INTRO_TIME = 1.7;
/** How much of a model has to be on screen before it builds itself up. */
const SEEN_SHARE = 0.35;
/** Mouse movement, in pixels, that turns a click into a drag. */
const DRAG_START = 5;
/** Shortest time between two pictures, in milliseconds. Lets 120 Hz+ screens run smoothly without duplicate ticks. */
const FRAME_TIME = 6.5;
/** The same on devices that cannot keep up, so that scrolling comes first. */
const LITE_FRAME_TIME = 15;
/** Shapes that go to the graphics card in one step while a model gets ready. */
const PARTS_AT_ONCE = 5;
/** How long a paused model keeps drawing after something changed, in milliseconds. */
const SETTLE_TIME = 1600;

interface SharedRenderer {
  renderer: WebGLRenderer;
  environment: Texture;
  width: number;
  height: number;
  listeners: Set<() => void>;
}

/** One WebGL context shared by every 3D showcase so mobile browsers never evict live canvases. */
let sharedRenderer: Promise<SharedRenderer> | null = null;

const getSharedRenderer = (): Promise<SharedRenderer> => (sharedRenderer ??= createSharedRenderer());

async function createSharedRenderer(): Promise<SharedRenderer> {
  const offscreen = document.createElement('canvas');
  const renderer = new WebGLRenderer({
    canvas: offscreen,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  // Reading shader logs makes the browser wait for the graphics card.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(1);
  renderer.setScissorTest(true);

  const listeners = new Set<() => void>();
  offscreen.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });
  offscreen.addEventListener('webglcontextrestored', () => {
    listeners.forEach((wake) => wake());
  });

  await breathe();
  return {
    renderer,
    environment: await createReflections(),
    width: 1,
    height: 1,
    listeners,
  };
}

function ensureSharedSize(shared: SharedRenderer, width: number, height: number): void {
  const nextWidth = Math.max(shared.width, width);
  const nextHeight = Math.max(shared.height, height);
  if (nextWidth === shared.width && nextHeight === shared.height) return;
  shared.width = nextWidth;
  shared.height = nextHeight;
  shared.renderer.setSize(nextWidth, nextHeight, false);
}

/** Models start one after another. */
let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs one 3D model via the shared WebGLRenderer blitted to its 2D canvas:
 * camera, dragging, clicks, labels and quality. It only draws while it is on screen,
 * and stands still while motion is paused.
 */
async function startStage({ canvas, labelLayer, createScene, onReport, onSlide, onPhase }: StageOptions): Promise<Stage> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const shared = await getSharedRenderer();

  await breathe();
  const world = new Scene();
  world.environment = shared.environment;

  const labels: StageLabel[] = [];
  const scene = await createScene({
    theme: getTheme(),
    report: onReport,
    slide: (command, value) => onSlide?.(command, value),
    addLabel: (text, position, kind = '') => {
      const element = document.createElement('span');
      element.className = `showcase-label ${kind}`;
      element.textContent = text;
      labelLayer.append(element);
      const label = { element, position };
      labels.push(label);
      return label;
    },
  });
  world.add(scene.root);
  await breathe();

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 80);
  const { view } = scene;
  let azimuth = view.azimuth;
  let polar = view.polar;
  let goalAzimuth = azimuth;
  let goalPolar = polar;
  let distance = 20;
  let width = 1;
  let height = 1;
  let backingW = 1;
  let backingH = 1;
  let exposure = choose(getTheme(), [1.18, 0.8]);

  const applyTheme = (theme: Theme) => {
    exposure = choose(theme, [1.18, 0.8]);
    world.environmentIntensity = choose(theme, [0.36, 0.42]);
  };
  applyTheme(getTheme());

  // ─── Size and quality ─────────────────────────────────────────────────────
  let pixelRatio = Math.min(window.devicePixelRatio || 1, isLite() ? 1 : window.innerWidth <= 768 ? 1.5 : 1.75);
  let slowFrames = 0;

  const resize = () => {
    // The canvas has no size while its project is not on the page.
    if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    backingW = Math.max(1, Math.round(width * pixelRatio));
    backingH = Math.max(1, Math.round(height * pixelRatio));
    if (canvas.width !== backingW) canvas.width = backingW;
    if (canvas.height !== backingH) canvas.height = backingH;
    camera.aspect = width / height;
    // The control bar covers the lowest part of the picture, so the model moves up out of its way.
    const covered = parseFloat(getComputedStyle(canvas).getPropertyValue('--stage-covered')) || 0;
    camera.setViewOffset(width, height, 0, covered / 2, width, height);
    const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    distance = Math.max(view.height / (1 - covered / height), view.width / camera.aspect) / 2 / slope;
  };

  /** Draws fewer pixels on devices that cannot keep up with their screen. */
  const watchSpeed = (delta: number) => {
    const goal = Math.max(getScreenInterval(), isLite() ? LITE_FRAME_TIME : FRAME_TIME) / 1000;
    slowFrames = Math.max(0, slowFrames + (delta > goal * 1.6 ? 1 : -0.6));
    // Below one pixel per pixel the model looks soft, so that is only for less than 45 pictures a second.
    const least = delta > 0.022 ? 0.75 : 1;
    if (slowFrames < 24 || pixelRatio <= least) return;
    slowFrames = 0;
    pixelRatio = Math.max(least, pixelRatio * 0.75);
    resize();
  };

  // ─── Mouse and touch ──────────────────────────────────────────────────────
  const raycaster = new Raycaster();
  const groundPlane = new Plane(new Vector3(0, 1, 0), -(scene.groundHeight ?? 0));
  const groundPoint = new Vector3();
  const pointer = new Vector2();
  let isOver = false;
  let press: { id: number; x: number; y: number; azimuth: number; polar: number; isDrag: boolean } | null = null;

  const aim = (e: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - bounds.left) / bounds.width) * 2 - 1, 1 - ((e.clientY - bounds.top) / bounds.height) * 2);
  };
  const getHit = (): Intersection | null => {
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(scene.targets, false)[0] ?? null;
  };
  const getGround = (): Vector3 | null => {
    raycaster.setFromCamera(pointer, camera);
    return raycaster.ray.intersectPlane(groundPlane, groundPoint);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    aim(e);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, azimuth: goalAzimuth, polar: goalPolar, isDrag: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    aim(e);
    isOver = e.pointerType === 'mouse';
    wake();
    if (!press || press.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    if (!press.isDrag && Math.hypot(dx, dy) > DRAG_START) {
      press.isDrag = true;
      canvas.setPointerCapture(e.pointerId);
    }
    if (!press.isDrag) return;
    goalAzimuth = press.azimuth - dx * 0.007;
    if (e.pointerType === 'mouse') goalPolar = clamp(press.polar - dy * 0.005, 0.5, 1.36);
  };
  const onPointerUp = (e: PointerEvent) => {
    if (press?.id === e.pointerId && !press.isDrag && intro === 1) {
      aim(e);
      scene.press?.(getHit(), getGround());
      wake();
    }
    press = null;
  };
  const onPointerLeave = () => {
    isOver = false;
    press = null;
    wake();
  };

  // ─── Drawing ──────────────────────────────────────────────────────────────
  const place = new Vector3();
  let frame = 0;
  let last = 0;
  let time = 0;
  let drawn = 0;
  let isVisible = false;
  let activeUntil = 0;
  /** The model waits with building itself up until enough of it can be seen. */
  let isSeen = false;
  let intro = 0;

  const draw = () => {
    // Everything grows out of the ground, a little too high at first, while the camera swings into place.
    const left = 1 - intro;
    scene.root.scale.y = Math.max(0.01, 1 - left * left * (2.1 * left - 1.1));
    const swing = left ** 3;
    const angle = azimuth + Math.sin(time * 0.32) * 0.07 + swing * 0.7;
    camera.position
      .set(Math.sin(polar) * Math.sin(angle), Math.cos(polar), Math.sin(polar) * Math.cos(angle))
      .multiplyScalar(distance * (1 + swing * 0.3))
      .add(view.center);
    camera.lookAt(view.center);
    ensureSharedSize(shared, backingW, backingH);
    // WebGL's origin is bottom-left; align it with top-left of the offscreen canvas for drawImage.
    const vpY = shared.height - backingH;
    shared.renderer.toneMappingExposure = exposure;
    shared.renderer.setViewport(0, vpY, backingW, backingH);
    shared.renderer.setScissor(0, vpY, backingW, backingH);
    // Shadows are half the work, and nobody sees them move at half speed.
    shared.renderer.shadowMap.needsUpdate = drawn++ % (isLite() ? 4 : 2) === 0;
    shared.renderer.render(world, camera);
    ctx.clearRect(0, 0, backingW, backingH);
    ctx.drawImage(shared.renderer.domElement, 0, 0, backingW, backingH, 0, 0, backingW, backingH);

    for (const { element, position } of labels) {
      place.copy(position).project(camera);
      element.style.transform = `translate3d(${(((place.x + 1) / 2) * width).toFixed(1)}px, ${(((1 - place.y) / 2) * height).toFixed(1)}px, 0)`;
    }
  };

  const tick = (now: number) => {
    frame = 0;
    if (!isVisible) return;
    const root = document.documentElement;
    const isStill = isMotionPaused() || root.classList.contains('is-scroll-locked');
    if (!isSeen || (isStill && now > activeUntil)) return;
    if (now - last < (isLite() ? LITE_FRAME_TIME : FRAME_TIME)) {
      frame = requestAnimationFrame(tick);
      return;
    }

    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    const step = isStill ? 0 : delta;
    time += step;
    azimuth = approach(azimuth, goalAzimuth, 9, delta);
    polar = approach(polar, goalPolar, 9, delta);
    if (intro < 1) {
      if (intro === 0) onPhase('growing');
      intro = isStill ? 1 : Math.min(1, intro + delta / INTRO_TIME);
      if (intro === 1) onPhase('playing');
    }
    const canPoint = isOver && !press?.isDrag && intro === 1;
    scene.hover?.(canPoint ? getHit() : null);
    scene.update({ time, delta, step, intro, ground: canPoint ? getGround() : null });
    draw();
    if (!isStill) watchSpeed(delta);
    frame = requestAnimationFrame(tick);
  };

  function wake(): void {
    activeUntil = performance.now() + SETTLE_TIME;
    if (frame || !isVisible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const redraw = () => {
    resize();
    scene.update({ time, delta: 0, step: 0, intro, ground: null });
    draw();
    wake();
  };

  const onThemeChange = () => {
    const theme = getTheme();
    applyTheme(theme);
    scene.setTheme(theme);
    // Drawn right away, because the theme animation takes its picture of the page now.
    if (isVisible && isSeen) redraw();
  };

  resize();
  scene.update({ time: 0, delta: 0, step: 0, intro, ground: null });
  await breathe();
  // The graphics card prepares the materials meanwhile, and the page does not wait for it.
  const parts: Object3D[] = [];
  const materials = new Set<unknown>();
  world.traverseVisible((part) => {
    if ('material' in part) parts.push(part);
  });
  for (const part of parts) {
    const { material } = part as Mesh;
    if (materials.has(material)) continue;
    materials.add(material);
    shared.renderer.compile(part, camera, world);
    await breathe();
  }
  await shared.renderer.compileAsync(world, camera);
  await breathe();
  // Nobody sees these pictures. They hand the shapes to the graphics card, a few at a time.
  parts.forEach((part) => (part.visible = false));
  for (let i = 0; i < parts.length; i += PARTS_AT_ONCE) {
    const some = parts.slice(i, i + PARTS_AT_ONCE);
    some.forEach((part) => (part.visible = true));
    drawn = 0;
    draw();
    some.forEach((part) => (part.visible = false));
    await breathe();
  }
  parts.forEach((part) => (part.visible = true));

  new ResizeObserver(redraw).observe(canvas);
  new IntersectionObserver(
    ([entry]) => {
      isVisible = entry.isIntersecting;
      isSeen ||= entry.intersectionRatio >= SEEN_SHARE;
      if (isVisible) wake();
    },
    { threshold: [0, SEEN_SHARE] }
  ).observe(canvas);
  new MutationObserver(wake).observe(document.documentElement, { attributeFilter: ['class'] });
  window.addEventListener('themechange', onThemeChange);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerLeave);
  canvas.addEventListener('pointerleave', onPointerLeave);
  shared.listeners.add(wake);

  return {
    command: (name, value = 0, valueY = 0) => {
      scene.command(name, value, valueY);
      wake();
    },
    redraw,
  };
}

/** Starts a model once the ones before it are ready. */
export function createStage(options: StageOptions): Promise<Stage> {
  const stage = queue.then(breathe).then(() => startStage(options));
  queue = stage.catch(() => undefined);
  return stage;
}
