import {
  CanvasTexture,
  Euler,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Color,
  type MeshStandardMaterial,
} from 'three';
import { ball, box, createGlow, cylinder, Model, rock, type Paint, type Triple } from './kit';

// Things that several models share: people, trees, screens with real text, and lights that travel.

// ─── Screens ─────────────────────────────────────────────────────────────────

export const MONO = "'JetBrains Mono', ui-monospace, Consolas, monospace";
export const SANS = "'Space Grotesk', 'Plus Jakarta Sans', system-ui, sans-serif";

export type Draw = (ink: CanvasRenderingContext2D, width: number, height: number) => void;

export interface Screen {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  draw: (paint: Draw) => void;
}

/** A flat surface that text and charts can be drawn on. `resolution` is in pixels per unit. */
export function createScreen(width: number, height: number, resolution = 200): Screen {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * resolution);
  canvas.height = Math.round(height * resolution);
  const ink = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  return {
    mesh,
    draw: (paint) => {
      ink.clearRect(0, 0, canvas.width, canvas.height);
      paint(ink, canvas.width, canvas.height);
      texture.needsUpdate = true;
    },
  };
}

/** Writes one line of text. `size` is a share of the canvas height. */
export function write(
  ink: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  { font = SANS, align = 'left', weight = 700 }: { font?: string; align?: CanvasTextAlign; weight?: number } = {}
): void {
  ink.font = `${weight} ${Math.round(size)}px ${font}`;
  ink.textAlign = align;
  ink.textBaseline = 'middle';
  ink.fillStyle = color;
  ink.fillText(text, x, y);
}

// ─── People ──────────────────────────────────────────────────────────────────

export interface Clothes {
  shirt: string;
  trousers?: string;
  skin?: string;
  hair?: string;
  /** A safety helmet in this color. */
  helmet?: string;
}

/** One material for all people of a model. Every part brings its own color. */
export const createCloth = (paint: Paint): MeshStandardMaterial =>
  paint.coat(['#c9d6f2', '#ffffff'], { vertexColors: true, roughness: 0.82 });

type Put = (shape: ReturnType<typeof ball>, tint: string, at: Triple, scale?: Triple, lean?: number) => void;

function addUpperBody(put: Put, { shirt, skin = '#b9805a', hair = '#1f1b1d', helmet }: Clothes, hip: number, reach: number): void {
  put(cylinder(0.13, 0.15, 0.36, 14), shirt, [0, hip + 0.17, 0], [1, 1, 0.72]);
  put(ball(0.13, 14), shirt, [0, hip + 0.34, 0], [1.12, 0.55, 0.78]);
  put(cylinder(0.045, 0.05, 0.08, 10), skin, [0, hip + 0.42, 0]);
  put(ball(0.125, 16), skin, [0, hip + 0.54, 0.005], [0.92, 1.05, 0.95]);
  if (helmet) {
    put(ball(0.142, 16), helmet, [0, hip + 0.595, -0.005], [1, 0.78, 1.08]);
    put(cylinder(0.16, 0.165, 0.02, 18), helmet, [0, hip + 0.575, 0.03]);
  } else {
    put(ball(0.134, 16), hair, [0, hip + 0.575, -0.022], [0.96, 0.95, 0.94]);
  }
  for (const side of [-1, 1]) {
    // Arms hang down, or reach forward to a desk.
    put(cylinder(0.042, 0.038, 0.32, 10), shirt, [side * 0.185, hip + 0.2 + reach * 0.03, reach * 0.12], [1, 1, 1], -reach * 1.05);
    put(ball(0.044, 10), skin, [side * 0.185, hip + 0.04 + reach * 0.085, 0.01 + reach * 0.27]);
  }
}

interface PersonPlace {
  at: Triple;
  /** Which way the person looks. 0 is toward the front of the model. */
  turn?: number;
  size?: number;
  isSitting?: boolean;
  /** 0: arms hang down. 1: hands reach forward. */
  reach?: number;
}

function getAngles(turn: number, lean: number): Triple {
  const { x, y, z } = new Euler().setFromRotationMatrix(new Matrix4().makeRotationY(turn).multiply(new Matrix4().makeRotationX(lean)));
  return [x, y, z];
}

/** Adds a person who stays in one place. A standing person is 1.1 units tall at size 1. */
export function addPerson(model: Model, cloth: MeshStandardMaterial, clothes: Clothes, place: PersonPlace): void {
  const { at, turn = 0, size = 1, isSitting = false, reach = 0 } = place;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const put: Put = (shape, tint, [x, y, z], scale = [1, 1, 1], lean = 0) => {
    model.add(shape, cloth, {
      at: [at[0] + (x * cos + z * sin) * size, at[1] + y * size, at[2] + (z * cos - x * sin) * size],
      // Leaning comes before turning.
      turn: lean === 0 ? [0, turn, 0] : getAngles(turn, lean),
      scale: [scale[0] * size, scale[1] * size, scale[2] * size],
      tint,
    });
  };
  const trousers = clothes.trousers ?? '#2f3d58';
  for (const side of [-1, 1]) {
    if (isSitting) {
      put(box(0.12, 0.12, 0.34, 0.05), trousers, [side * 0.08, 0.42, 0.14]);
      put(cylinder(0.055, 0.048, 0.36, 10), trousers, [side * 0.08, 0.2, 0.28]);
      put(box(0.09, 0.05, 0.16, 0.02), '#1d2433', [side * 0.08, 0.025, 0.31]);
    } else {
      put(cylinder(0.068, 0.055, 0.46, 10), trousers, [side * 0.078, 0.25, 0]);
      put(box(0.09, 0.05, 0.17, 0.02), '#1d2433', [side * 0.078, 0.025, 0.03]);
    }
  }
  addUpperBody(put, clothes, isSitting ? 0.42 : 0.46, reach);
}

export interface Walker {
  group: Group;
  /** Swings the legs. `stride` is 0 while standing still. */
  walk: (phase: number, stride: number) => void;
}

/** A person who can walk around. */
export function createWalker(cloth: MeshStandardMaterial, clothes: Clothes, size = 1): Walker {
  const group = new Group();
  const upper = new Model();
  addUpperBody((shape, tint, at, scale = [1, 1, 1], lean = 0) => upper.add(shape, cloth, { at, scale, turn: [lean, 0, 0], tint }), clothes, 0.46, 0);
  const body = upper.build({ receive: false });
  group.add(body);
  const legs = [-1, 1].map((side) => {
    const leg = new Model()
      .add(cylinder(0.068, 0.055, 0.44, 10), cloth, { at: [0, -0.21, 0], tint: clothes.trousers ?? '#2f3d58' })
      .add(box(0.09, 0.05, 0.17, 0.02), cloth, { at: [0, -0.435, 0.03], tint: '#1d2433' })
      .build({ receive: false });
    leg.position.set(side * 0.078, 0.46, 0);
    group.add(leg);
    return leg;
  });
  group.scale.setScalar(size);
  return {
    group,
    walk: (phase, stride) => {
      legs[0].rotation.x = Math.sin(phase) * 0.55 * stride;
      legs[1].rotation.x = -legs[0].rotation.x;
      body.position.y = Math.abs(Math.cos(phase)) * 0.025 * stride;
    },
  };
}

// ─── Plants ──────────────────────────────────────────────────────────────────

/** A round tree made of a few leafy balls. */
export function addTree(model: Model, trunk: MeshStandardMaterial, leaf: MeshStandardMaterial, x: number, z: number, size = 1, ground = 0.05): void {
  model.add(cylinder(0.035, 0.06, 0.6, 8), trunk, { at: [x, ground + 0.3 * size, z], scale: size });
  const crowns = [[0, 0.82, 0, 0.3], [0.17, 0.68, 0.08, 0.21], [-0.16, 0.7, 0.1, 0.22], [0.02, 0.7, -0.18, 0.22], [0.04, 1.02, 0.03, 0.2]];
  for (const [dx, dy, dz, radius] of crowns) {
    model.add(rock(radius, 2), leaf, { at: [x + dx * size, ground + dy * size, z + dz * size], scale: size });
  }
}

/** A low bush. */
export function addBush(model: Model, leaf: MeshStandardMaterial, x: number, z: number, size = 1, ground = 0.05): void {
  for (const [dx, dz, radius] of [[0, 0, 0.16], [0.14, 0.04, 0.12], [-0.13, 0.03, 0.125]]) {
    model.add(rock(radius, 2), leaf, { at: [x + dx * size, ground + radius * 0.6 * size, z + dz * size], scale: [size, size * 0.85, size] });
  }
}

// ─── Lights that travel ──────────────────────────────────────────────────────

export interface Spark {
  group: Group;
  tint: (color: Color) => void;
  /** 0 hides it. */
  show: (strength: number) => void;
}

/** A small solid light with a glow. Unlike a glow alone, it keeps its color on a bright background. */
export function createSpark(size = 0.36): Spark {
  const group = new Group();
  const material = new MeshBasicMaterial({ transparent: true, toneMapped: false });
  const core = new Mesh(ball(0.05, 10), material);
  core.scale.setScalar(size / 0.36);
  const glow = createGlow('#ffffff', size, 0.8);
  group.add(core, glow);
  return {
    group,
    tint: (color) => {
      material.color.copy(color);
      glow.material.color.copy(color);
    },
    show: (strength) => {
      group.visible = strength > 0.03;
      material.opacity = Math.min(1, strength);
      glow.material.opacity = strength * 0.8;
    },
  };
}
