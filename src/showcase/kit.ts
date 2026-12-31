import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type Material,
} from 'three';

export type Theme = 'dark' | 'light';
/** A value for dark mode and one for light mode. */
export type Pair<T> = readonly [dark: T, light: T];
export type Triple = readonly [x: number, y: number, z: number];

export const choose = <T>(theme: Theme, pair: Pair<T>): T => (theme === 'dark' ? pair[0] : pair[1]);
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
export const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Moves a value toward its goal at the same speed on every screen. */
export const approach = (value: number, goal: number, speed: number, delta: number) =>
  mix(value, goal, 1 - Math.exp(-speed * delta));

/** How long work may go on before the browser gets time to draw, in milliseconds. */
const SLICE = 5;
let sliceEnd = 0;

/** Building a model takes many small steps with this in between, so that scrolling stays smooth meanwhile. */
export async function breathe(): Promise<void> {
  if (performance.now() < sliceEnd) return;
  await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
  sliceEnd = performance.now() + SLICE;
}

/** Random numbers that come out the same every time, so a model always looks like its picture. */
export function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Colours that follow the theme ───────────────────────────────────────────

interface CoatOptions {
  roughness?: number;
  metalness?: number;
  opacity?: number;
  glow?: Pair<string>;
  glowPower?: Pair<number>;
  vertexColors?: boolean;
}

interface Coat {
  material: MeshStandardMaterial;
  color: Pair<string>;
  glow?: Pair<string>;
  glowPower: Pair<number>;
}

/** Makes materials and repaints them all when the theme changes. */
export class Paint {
  theme: Theme;
  private coats: Coat[] = [];

  constructor(theme: Theme) {
    this.theme = theme;
  }

  coat(color: Pair<string>, options: CoatOptions = {}): MeshStandardMaterial {
    const { roughness = 0.78, metalness = 0, opacity = 1, glow, glowPower = [1, 1], vertexColors = false } = options;
    const material = new MeshStandardMaterial({
      roughness,
      metalness,
      vertexColors,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity >= 1,
    });
    this.coats.push({ material, color, glow, glowPower });
    this.apply(this.coats[this.coats.length - 1]);
    return material;
  }

  setTheme(theme: Theme): void {
    this.theme = theme;
    this.coats.forEach((coat) => this.apply(coat));
  }

  private apply({ material, color, glow, glowPower }: Coat): void {
    material.color.set(choose(this.theme, color));
    if (!glow) return;
    material.emissive.set(choose(this.theme, glow));
    material.emissiveIntensity = choose(this.theme, glowPower);
  }
}

// ─── Building models out of simple shapes ────────────────────────────────────

interface Placement {
  at?: Triple;
  turn?: Triple;
  scale?: Triple | number;
  /** For materials with vertex colours. */
  tint?: string;
}

interface Part {
  shape: BufferGeometry;
  matrix: Matrix4;
  tint?: string;
}

/** Writes shapes into one geometry, each in its own place. */
function join(parts: Part[], isTinted: boolean): BufferGeometry {
  const sizeOf = ({ index, attributes }: BufferGeometry) => index?.count ?? attributes.position.count;
  const total = parts.reduce((sum, { shape }) => sum + sizeOf(shape), 0);
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const colors = isTinted ? new Float32Array(total * 3) : null;
  const normalMatrix = new Matrix3();
  const color = new Color();
  let at = 0;
  for (const { shape, matrix, tint } of parts) {
    const from = shape.attributes.position.array;
    const facing = shape.attributes.normal.array;
    const m = matrix.elements;
    const n = normalMatrix.getNormalMatrix(matrix).elements;
    color.set(tint ?? '#ffffff');
    for (let k = 0, count = sizeOf(shape); k < count; k++, at += 3) {
      const i = (shape.index ? shape.index.array[k] : k) * 3;
      const [x, y, z] = [from[i], from[i + 1], from[i + 2]];
      positions[at] = m[0] * x + m[4] * y + m[8] * z + m[12];
      positions[at + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      positions[at + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const [a, b, c] = [facing[i], facing[i + 1], facing[i + 2]];
      const nx = n[0] * a + n[3] * b + n[6] * c;
      const ny = n[1] * a + n[4] * b + n[7] * c;
      const nz = n[2] * a + n[5] * b + n[8] * c;
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      normals[at] = nx / length;
      normals[at + 1] = ny / length;
      normals[at + 2] = nz / length;
      if (colors) {
        colors[at] = color.r;
        colors[at + 1] = color.g;
        colors[at + 2] = color.b;
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  if (colors) geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

const isTinted = (material: Material) => (material as MeshStandardMaterial).vertexColors === true;

/** Collects shapes and joins the ones that share a material, so a detailed model stays quick to draw. */
export class Model {
  private parts = new Map<Material, Part[]>();

  add(shape: BufferGeometry, material: Material, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1, tint }: Placement = {}): this {
    const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale);
    const matrix = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), size);
    const list = this.parts.get(material);
    if (list) list.push({ shape, matrix, tint });
    else this.parts.set(material, [{ shape, matrix, tint }]);
    return this;
  }

  /** The joined geometry of a model that uses a single material. */
  toGeometry(): BufferGeometry {
    const [[material, parts]] = this.parts;
    return join(parts, isTinted(material));
  }

  build({ cast = true, receive = true } = {}): Group {
    const group = new Group();
    for (const [material, parts] of this.parts) {
      const mesh = new Mesh(join(parts, isTinted(material)), material);
      mesh.castShadow = cast && !material.transparent;
      mesh.receiveShadow = receive;
      group.add(mesh);
    }
    return group;
  }
}

const shapes = new Map<string, BufferGeometry>();

/** Models use the same shapes many times. Each one is made once and shared. */
function getShape(key: string, create: () => BufferGeometry): BufferGeometry {
  let shape = shapes.get(key);
  if (!shape) {
    shape = create();
    shapes.set(key, shape);
  }
  return shape;
}

/** For every vertex of a box with round edges: the corner it belongs to, and the direction it faces. */
const boxTemplates = [0, 1, 2].map((steps) => {
  const segments = steps * 2 + 1;
  const { position, normal } = new BoxGeometry(1, 1, 1, segments, segments, segments).toNonIndexed().attributes;
  const corners = new Float32Array(position.array).map(Math.sign);
  const facing = new Float32Array(normal.array);
  const direction = new Vector3();
  for (let i = 0; steps > 0 && i < position.count; i++) {
    direction.fromBufferAttribute(position as BufferAttribute, i);
    for (const axis of ['x', 'y', 'z'] as const) direction[axis] -= (Math.sign(direction[axis]) * 0.5) / segments;
    direction.normalize().toArray(facing, i * 3);
  }
  return { corners, facing };
});

/** A box with round edges. Edges too small to see stay sharp, which saves a lot of triangles. */
export function box(width: number, height: number, depth: number, radius = 0.02): BufferGeometry {
  return getShape(`box ${width} ${height} ${depth} ${radius}`, () => {
    const fitting = Math.min(radius, width / 2.01, height / 2.01, depth / 2.01);
    const steps = fitting < 0.009 ? 0 : fitting < 0.035 ? 1 : 2;
    const round = steps === 0 ? 0 : fitting;
    const { corners, facing } = boxTemplates[steps];
    const inner = [width / 2 - round, height / 2 - round, depth / 2 - round];
    const positions = corners.map((side, i) => side * inner[i % 3] + facing[i] * round);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new BufferAttribute(facing, 3));
    return geometry;
  });
}
export const cylinder = (top: number, bottom: number, height: number, sides = 20) =>
  getShape(`cylinder ${top} ${bottom} ${height} ${sides}`, () => new CylinderGeometry(top, bottom, height, sides));
export const ball = (radius: number, detail = 16) =>
  getShape(`ball ${radius} ${detail}`, () => new SphereGeometry(radius, detail, Math.ceil(detail * 0.7)));
export const rock = (radius: number, detail = 1) =>
  getShape(`rock ${radius} ${detail}`, () => new IcosahedronGeometry(radius, detail));
/** A roof with two slopes. Its base is centred on the origin and it runs along x. */
export function gable(length: number, height: number, depth: number): BufferGeometry {
  const [l, d] = [length / 2, depth / 2];
  // prettier-ignore
  const points = [
    -l,0,d,  l,0,d,  l,height,0,   -l,0,d,  l,height,0,  -l,height,0,
    l,0,-d,  -l,0,-d,  -l,height,0,   l,0,-d,  -l,height,0,  l,height,0,
    l,0,d,  l,0,-d,  l,height,0,   -l,0,-d,  -l,0,d,  -l,height,0,
    -l,0,-d,  l,0,-d,  l,0,d,   -l,0,-d,  l,0,d,  -l,0,d,
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.computeVertexNormals();
  return geometry;
}

// ─── Light ───────────────────────────────────────────────────────────────────

let glowTexture: CanvasTexture | null = null;

function getGlowTexture(): CanvasTexture {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.22, 'rgba(255, 255, 255, 0.42)');
  gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.1)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new CanvasTexture(canvas);
  glowTexture.colorSpace = SRGBColorSpace;
  return glowTexture;
}

/** A soft light that always faces the viewer. */
export function createGlow(color: string, size: number, opacity = 1): Sprite {
  const sprite = new Sprite(
    new SpriteMaterial({ map: getGlowTexture(), color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending })
  );
  sprite.scale.setScalar(size);
  return sprite;
}

interface LightLevels {
  sky: Pair<string>;
  ground: Pair<string>;
  skyPower: Pair<number>;
  sun: Pair<string>;
  sunPower: Pair<number>;
  rimPower: Pair<number>;
}

const LIGHT_LEVELS: LightLevels = {
  sky: ['#7ea9f5', '#ffffff'],
  ground: ['#0a1530', '#b9cbe8'],
  skyPower: [1.15, 1.25],
  sun: ['#cfe0ff', '#fff0d6'],
  sunPower: [2.2, 3.1],
  rimPower: [2.6, 0.7],
};

/** The same three lights for every model: soft sky, one sun with shadows, and a blue rim from behind. */
export function createLights(theme: Theme, reach: number, from: Triple = [-5, 9, 6]) {
  const group = new Group();
  const sky = new HemisphereLight();
  const sun = new DirectionalLight();
  const rim = new DirectionalLight('#4d8dff');
  sun.position.set(...from);
  rim.position.set(6, 4, -8);
  sun.castShadow = true;
  // Phones draw the model small enough that nobody can see the difference.
  const shadowSize = window.innerWidth <= 768 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 30 });
  group.add(sky, sun, rim);

  let power = 1;
  let current = theme;
  const apply = () => {
    sky.color.set(choose(current, LIGHT_LEVELS.sky));
    sky.groundColor.set(choose(current, LIGHT_LEVELS.ground));
    sky.intensity = choose(current, LIGHT_LEVELS.skyPower) * power;
    sun.color.set(choose(current, LIGHT_LEVELS.sun));
    sun.intensity = choose(current, LIGHT_LEVELS.sunPower) * power;
    rim.intensity = choose(current, LIGHT_LEVELS.rimPower) * power;
  };
  apply();
  return {
    group,
    setTheme: (next: Theme) => {
      current = next;
      apply();
    },
    /** Dims everything, for example when the office closes. */
    setPower: (next: number) => {
      power = next;
      apply();
    },
  };
}

/** A line made of points that things can travel along. */
export class Track {
  readonly length: number;
  private points: Vector3[];
  private starts = [0];

  constructor(points: Vector3[]) {
    this.points = points;
    for (let i = 1; i < points.length; i++) {
      this.starts.push(this.starts[i - 1] + points[i].distanceTo(points[i - 1]));
    }
    this.length = this.starts[this.starts.length - 1];
  }

  /** Puts `target` at a distance along the track. */
  at(distance: number, target: Vector3): Vector3 {
    const { points, starts } = this;
    if (points.length < 2) return target.copy(points[0]);
    let i = 1;
    while (i < points.length - 1 && starts[i] < distance) i++;
    const span = starts[i] - starts[i - 1] || 1;
    return target.lerpVectors(points[i - 1], points[i], clamp((distance - starts[i - 1]) / span));
  }
}
