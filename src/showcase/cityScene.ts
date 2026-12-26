import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  approach,
  ball,
  box,
  breathe,
  choose,
  clamp,
  createGlow,
  createLights,
  createRandom,
  cylinder,
  mix,
  Model,
  Paint,
  rock,
  Track,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

// The streets are a grid. Every crossing is a node, and every stretch of road between two is an edge.
const COLUMNS = [-5, -3, -1, 1, 3, 5];
const ROWS = [-3.6, -1.8, 0, 1.8, 3.6];
const ROAD = 0.6;
const PAVEMENT = 0.07;
const START = nodeAt(1, 3);
const FINISH = nodeAt(4, 1);
const METRO_ROW = 2;
const METRO_HEIGHT = 0.86;

interface Edge {
  a: number;
  b: number;
  cost: number;
  isBlocked: boolean;
  /** Low streets stand under water when it rains. */
  isLow: boolean;
}

function nodeAt(column: number, row: number): number {
  return row * COLUMNS.length + column;
}

const placeOf = (node: number, y = 0) =>
  new Vector3(COLUMNS[node % COLUMNS.length], y, ROWS[Math.floor(node / COLUMNS.length)]);

function createStreets(random: () => number): Edge[] {
  const edges: Edge[] = [];
  ROWS.forEach((_, row) =>
    COLUMNS.forEach((_, column) => {
      const from = nodeAt(column, row);
      // Buses avoid the street under the metro a little, so the route stays easy to see.
      if (column < COLUMNS.length - 1) {
        edges.push({ a: from, b: from + 1, cost: (row === METRO_ROW ? 2.7 : 2) + random() * 0.2, isBlocked: false, isLow: false });
      }
      if (row < ROWS.length - 1) {
        edges.push({ a: from, b: from + COLUMNS.length, cost: 1.8 + random() * 0.2, isBlocked: false, isLow: false });
      }
    })
  );
  return edges;
}

/** The cheapest way between two crossings, or null when every way is blocked. */
function findRoute(edges: Edge[], from: number, to: number, isRaining: boolean): number[] | null {
  const best = new Map<number, number>([[from, 0]]);
  const previous = new Map<number, number>();
  const open = new Set([from]);
  while (open.size > 0) {
    const node = [...open].reduce((a, b) => (best.get(b)! < best.get(a)! ? b : a));
    if (node === to) {
      const path = [to];
      while (path[0] !== from) path.unshift(previous.get(path[0])!);
      return path;
    }
    open.delete(node);
    for (const edge of edges) {
      if (edge.isBlocked || (edge.a !== node && edge.b !== node)) continue;
      const next = edge.a === node ? edge.b : edge.a;
      const cost = best.get(node)! + edge.cost * (isRaining && edge.isLow ? 4 : 1);
      if (cost >= (best.get(next) ?? Infinity)) continue;
      best.set(next, cost);
      previous.set(next, node);
      open.add(next);
    }
  }
  return null;
}

/** Turns a list of places into a line with round corners. */
function roundCorners(places: Vector3[], radius = 0.26): Vector3[] {
  const points = [places[0]];
  for (let i = 1; i < places.length - 1; i++) {
    const [before, corner, after] = [places[i - 1], places[i], places[i + 1]];
    const enter = corner.clone().add(before.clone().sub(corner).setLength(Math.min(radius, before.distanceTo(corner) / 2)));
    const leave = corner.clone().add(after.clone().sub(corner).setLength(Math.min(radius, after.distanceTo(corner) / 2)));
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      points.push(enter.clone().lerp(corner, t).lerp(corner.clone().lerp(leave, t), t));
    }
  }
  if (places.length > 1) points.push(places[places.length - 1]);
  return points;
}

// ─── Buildings ───────────────────────────────────────────────────────────────

const WINDOW = 0.105;
const TOWER_COLORS = ['#ffdfae', '#f6a988', '#a9ccff', '#a8e0c6', '#f7b6c4', '#f4f7ff', '#ffe9c9', '#8fb6f5'];

/** Eight by eight windows. One picture for the walls, and one for the lights that are on at night. */
function createWindowTextures(random: () => number) {
  const draw = (paint: (ctx: CanvasRenderingContext2D, x: number, y: number) => void, wall: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) paint(ctx, x * 32, y * 32);
    const texture = new CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  const walls = draw((ctx, x, y) => {
    ctx.fillStyle = '#7d9cc9';
    ctx.fillRect(x + 8, y + 7, 16, 18);
  }, '#ffffff');
  const lights = draw((ctx, x, y) => {
    const luck = random();
    if (luck > 0.46) return;
    ctx.fillStyle = luck < 0.05 ? '#a5dcff' : luck < 0.2 ? '#ffe9b8' : '#ffc46b';
    ctx.globalAlpha = 0.45 + random() * 0.55;
    ctx.fillRect(x + 8, y + 7, 16, 18);
    ctx.globalAlpha = 1;
  }, '#000000');
  return { walls, lights };
}

class Towers {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private colors: number[] = [];

  add(width: number, height: number, depth: number, x: number, y: number, z: number, tint: Color, random: () => number): void {
    const [w, d] = [width / 2, depth / 2];
    const corners = [[-w, d], [w, d], [w, -d], [-w, -d]];
    const normals = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
    const floors = Math.max(1, Math.round(height / WINDOW));
    for (let side = 0; side < 4; side++) {
      const [from, to] = [corners[side], corners[(side + 1) % 4]];
      const count = Math.max(1, Math.round((side % 2 ? depth : width) / WINDOW));
      const [u, v] = [Math.floor(random() * 8) / 8, Math.floor(random() * 8) / 8];
      this.quad(
        [[from[0], 0, from[1]], [to[0], 0, to[1]], [to[0], height, to[1]], [from[0], height, from[1]]],
        normals[side],
        [[u, v], [u + count / 8, v], [u + count / 8, v + floors / 8], [u, v + floors / 8]],
        [x, y, z],
        tint
      );
    }
    this.quad(
      [[-w, height, d], [w, height, d], [w, height, -d], [-w, height, -d]],
      [0, 1, 0],
      [[0.01, 0.01], [0.01, 0.01], [0.01, 0.01], [0.01, 0.01]],
      [x, y, z],
      tint
    );
  }

  private quad(points: number[][], normal: number[], uvs: number[][], offset: number[], tint: Color): void {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.positions.push(points[i][0] + offset[0], points[i][1] + offset[1], points[i][2] + offset[2]);
      this.normals.push(...normal);
      this.uvs.push(...uvs[i]);
      this.colors.push(tint.r, tint.g, tint.b);
    }
  }

  build(material: MeshStandardMaterial): Mesh {
    const geometry = new BufferGeometry();
    const set = (name: string, values: number[], size: number) =>
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
    set('position', this.positions, 3);
    set('normal', this.normals, 3);
    set('uv', this.uvs, 2);
    set('color', this.colors, 3);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

// ─── Vehicles, drawn driving toward +x ───────────────────────────────────────

const BODY = { roughness: 0.42, metalness: 0.05, vertexColors: true } as const;

function createVehicles(material: MeshStandardMaterial) {
  const wheels = (model: Model, spots: number[][], radius = 0.028) =>
    spots.forEach(([x, z]) => model.add(cylinder(radius, radius, 0.02, 12), material, { at: [x, radius, z], turn: [Math.PI / 2, 0, 0], tint: '#10151f' }));

  const car = (color: string) => {
    const model = new Model();
    model.add(box(0.25, 0.06, 0.12, 0.025), material, { at: [0, 0.06, 0], tint: color });
    model.add(box(0.13, 0.055, 0.105, 0.025), material, { at: [-0.01, 0.105, 0], tint: '#16233a' });
    wheels(model, [[-0.075, 0.055], [0.075, 0.055], [-0.075, -0.055], [0.075, -0.055]]);
    return model.toGeometry();
  };
  const autoRickshaw = () => {
    const model = new Model();
    model.add(box(0.17, 0.1, 0.105, 0.03), material, { at: [-0.01, 0.085, 0], tint: '#12a150' });
    model.add(box(0.15, 0.03, 0.11, 0.014), material, { at: [-0.02, 0.145, 0], tint: '#10241b' });
    model.add(box(0.012, 0.05, 0.08, 0.005), material, { at: [0.076, 0.11, 0], tint: '#bfe3ff' });
    wheels(model, [[-0.055, 0.05], [-0.055, -0.05], [0.07, 0]], 0.024);
    return model.toGeometry();
  };
  const rickshaw = (hood: string) => {
    const model = new Model();
    model.add(box(0.08, 0.03, 0.09, 0.01), material, { at: [-0.045, 0.075, 0], tint: '#e11d48' });
    model.add(ball(0.056, 12), material, { at: [-0.06, 0.12, 0], scale: [0.85, 0.95, 0.95], tint: hood });
    model.add(box(0.13, 0.012, 0.012, 0.004), material, { at: [0.045, 0.062, 0], tint: '#475569' });
    model.add(box(0.03, 0.07, 0.035, 0.012), material, { at: [0.035, 0.12, 0], tint: '#f8fafc' });
    model.add(ball(0.018, 8), material, { at: [0.038, 0.17, 0], tint: '#7c4a2d' });
    wheels(model, [[-0.055, 0.052], [-0.055, -0.052], [0.1, 0]], 0.036);
    return model.toGeometry();
  };
  /** The red double-decker that every visitor of Dhaka remembers. */
  const doubleDecker = () => {
    const model = new Model();
    model.add(box(0.46, 0.27, 0.17, 0.03), material, { at: [0, 0.19, 0], tint: '#e02b2b' });
    model.add(box(0.4, 0.062, 0.176, 0.008), material, { at: [0.005, 0.155, 0], tint: '#15233b' });
    model.add(box(0.42, 0.062, 0.176, 0.008), material, { at: [0.005, 0.258, 0], tint: '#15233b' });
    model.add(box(0.012, 0.06, 0.14, 0.004), material, { at: [0.228, 0.155, 0], tint: '#a9d5ff' });
    model.add(box(0.012, 0.06, 0.14, 0.004), material, { at: [0.228, 0.258, 0], tint: '#a9d5ff' });
    model.add(box(0.462, 0.014, 0.172, 0.004), material, { at: [0, 0.208, 0], tint: '#ffd54a' });
    model.add(box(0.4, 0.016, 0.12, 0.006), material, { at: [0, 0.33, 0], tint: '#f7f7f7' });
    wheels(model, [[-0.14, 0.076], [0.14, 0.076], [-0.14, -0.076], [0.14, -0.076]], 0.042);
    return model.toGeometry();
  };
  return { car, autoRickshaw, rickshaw, doubleDecker };
}

// ─── The scene ───────────────────────────────────────────────────────────────

const createCity: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const random = createRandom(71);
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.6, [-6, 9, 5]);
  root.add(lights.group);

  const streets = createStreets(createRandom(5));
  for (const [a, b] of [[nodeAt(2, 1), nodeAt(3, 1)], [nodeAt(1, 1), nodeAt(2, 1)], [nodeAt(3, 2), nodeAt(3, 3)], [nodeAt(2, 3), nodeAt(3, 3)], [nodeAt(4, 2), nodeAt(4, 3)]]) {
    const edge = streets.find((item) => item.a === a && item.b === b);
    if (edge) edge.isLow = true;
  }

  // Ground, pavements and lane markings.
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.6 });
  const asphalt = paint.coat(['#15233f', '#7f95bb'], { roughness: 0.9 });
  const pavement = paint.coat(['#2a4270', '#e4ecf8']);
  const marking = paint.coat(['#8fb4ee', '#ffffff'], { glow: ['#5b8fe0', '#ffffff'], glowPower: [0.35, 0.1] });
  const grass = paint.coat(['#1f6b55', '#7cc987']);
  const roof = paint.coat(['#3d568a', '#c9d8ee']);
  const concrete = paint.coat(['#8ba3cb', '#f4f7fc'], { roughness: 0.6 });
  const water = paint.coat(['#1f7fd0', '#3fa9e8'], { roughness: 0.08, metalness: 0.25 });

  const ground = new Model();
  ground.add(box(12, 0.5, 9.2, 0.22), slab, { at: [0, -0.27, 0] });
  ground.add(box(11.5, 0.05, 8.7, 0.025), asphalt, { at: [0, -0.024, 0] });

  const trees: { x: number; z: number; size: number }[] = [];
  const towers = new Towers();
  const [blockWidth, blockDepth] = [2 - ROAD, 1.8 - ROAD];

  for (let row = 0; row < ROWS.length - 1; row++) {
    for (let column = 0; column < COLUMNS.length - 1; column++) {
      await breathe();
      const x = (COLUMNS[column] + COLUMNS[column + 1]) / 2;
      const z = (ROWS[row] + ROWS[row + 1]) / 2;
      const name = `${column},${row}`;
      const isPark = name === '1,3' || name === '2,3' || name === '0,1';
      ground.add(box(blockWidth, 0.08, blockDepth, 0.035), pavement, { at: [x, PAVEMENT - 0.04, z] });
      if (isPark) ground.add(box(blockWidth - 0.14, 0.04, blockDepth - 0.14, 0.02), grass, { at: [x, PAVEMENT, z] });

      if (name === '1,3') {
        // Ramna Park and its lake, next to Shahbagh.
        ground.add(cylinder(0.36, 0.36, 0.02, 32), water, { at: [x + 0.12, PAVEMENT + 0.016, z + 0.1], scale: [1.15, 1, 0.8] });
        for (let i = 0; i < 26; i++) {
          const [tx, tz] = [(random() - 0.5) * 1.2, (random() - 0.5) * 1];
          if (Math.hypot((tx - 0.12) / 1.15, (tz - 0.1) / 0.8) > 0.42) trees.push({ x: x + tx, z: z + tz, size: 0.75 + random() * 0.6 });
        }
        continue;
      }
      if (name === '2,3') {
        // Shaheed Minar: leaning white frames in front of a red sun.
        const minar = [0.34, 0.24, 0.18];
        ground.add(box(0.95, 0.05, 0.55, 0.02), concrete, { at: [x, PAVEMENT + 0.03, z] });
        ground.add(box(0.75, 0.04, 0.4, 0.02), concrete, { at: [x, PAVEMENT + 0.07, z - 0.03] });
        for (const spot of [-2, -1, 0, 1, 2]) {
          const size = minar[Math.abs(spot)] * 1.75;
          for (const side of [-1, 1]) {
            ground.add(box(0.022, size, 0.03, 0.005), concrete, { at: [x + spot * 0.17 + side * 0.045, PAVEMENT + 0.09 + size / 2, z - 0.1] });
          }
          ground.add(box(0.112, 0.024, 0.03, 0.005), concrete, { at: [x + spot * 0.17, PAVEMENT + 0.09 + size, z - 0.1] });
          ground.add(box(0.112, 0.024, 0.13, 0.005), concrete, { at: [x + spot * 0.17, PAVEMENT + 0.1 + size, z - 0.055], turn: [0.5, 0, 0] });
        }
        ground.add(cylinder(0.17, 0.17, 0.014, 36), paint.coat(['#ef2f3c', '#e11d2e'], { glow: ['#ef2f3c', '#000000'], glowPower: [0.7, 0] }), { at: [x, PAVEMENT + 0.4, z - 0.135], turn: [Math.PI / 2, 0, 0] });
        for (let i = 0; i < 12; i++) trees.push({ x: x + (i % 2 ? 0.6 : -0.6), z: z - 0.45 + Math.floor(i / 2) * 0.18, size: 0.55 + random() * 0.3 });
        continue;
      }
      if (name === '0,1') {
        // The parliament building: round and square towers standing in water.
        ground.add(box(1.18, 0.02, 0.98, 0.01), water, { at: [x, PAVEMENT + 0.02, z] });
        ground.add(cylinder(0.27, 0.27, 0.62, 8), concrete, { at: [x, PAVEMENT + 0.31, z] });
        ground.add(cylinder(0.2, 0.24, 0.08, 8), roof, { at: [x, PAVEMENT + 0.66, z] });
        const holes = paint.coat(['#10203c', '#6f8db8']);
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const [px, pz] = [x + Math.cos(angle) * 0.36, z + Math.sin(angle) * 0.36];
          if (i % 2) ground.add(cylinder(0.105, 0.105, 0.48, 20), concrete, { at: [px, PAVEMENT + 0.24, pz] });
          else ground.add(box(0.2, 0.46, 0.17, 0.008), concrete, { at: [px, PAVEMENT + 0.23, pz], turn: [0, -angle + Math.PI / 2, 0] });
          ground.add(cylinder(0.052, 0.052, 0.02, 20), holes, {
            at: [x + Math.cos(angle) * 0.452, PAVEMENT + 0.27, z + Math.sin(angle) * 0.452],
            turn: [Math.PI / 2, 0, -angle + Math.PI / 2],
          });
        }
        continue;
      }

      // Ordinary blocks. The towers grow toward Motijheel, the business district.
      const downtown = clamp(1.25 - Math.hypot(x - 3.4, (z + 2.2) * 1.15) / 5);
      const lots = random() > 0.4 ? 3 : 2;
      for (let i = 0; i < lots; i++) {
        for (let k = 0; k < 2; k++) {
          const [lotWidth, lotDepth] = [(blockWidth - 0.12) / lots, (blockDepth - 0.12) / 2];
          const [bx, bz] = [x - blockWidth / 2 + 0.06 + lotWidth * (i + 0.5), z - blockDepth / 2 + 0.06 + lotDepth * (k + 0.5)];
          if (random() < 0.09) {
            trees.push({ x: bx - 0.08, z: bz, size: 1.1 }, { x: bx + 0.1, z: bz + 0.06, size: 0.85 });
            continue;
          }
          const [w, d] = [lotWidth - 0.05 - random() * 0.06, lotDepth - 0.05 - random() * 0.07];
          const isFront = row === 3 ? 0.55 : 1;
          // Blocks in front of the route stay low, so that nobody loses sight of the bus.
          const h = (0.24 + random() * 0.26 + (row === 0 ? downtown * downtown * (0.45 + random() * 1.25) : 0)) * isFront;
          const tint = new Color(TOWER_COLORS[Math.floor(random() * TOWER_COLORS.length)]);
          towers.add(w, h, d, bx, PAVEMENT, bz, tint, random);
          const top = PAVEMENT + h;
          ground.add(box(w + 0.02, 0.03, d + 0.02, 0.008), roof, { at: [bx, top + 0.012, bz] });
          if (h > 1.2 && random() > 0.35) {
            towers.add(w * 0.62, h * 0.22, d * 0.62, bx, top + 0.02, bz, tint, random);
            ground.add(cylinder(0.006, 0.01, 0.3, 6), concrete, { at: [bx, top + h * 0.22 + 0.15, bz] });
          } else {
            ground.add(cylinder(0.045, 0.045, 0.08, 12), concrete, { at: [bx - w * 0.2, top + 0.06, bz + d * 0.15] });
            ground.add(box(0.11, 0.07, 0.09, 0.01), roof, { at: [bx + w * 0.18, top + 0.05, bz - d * 0.12] });
          }
        }
      }
    }
  }

  // Lane markings, left out at the crossings.
  for (const edge of streets) {
    const [a, b] = [placeOf(edge.a), placeOf(edge.b)];
    const isAcross = a.z === b.z;
    for (let t = 0.24; t <= 0.78; t += 0.18) {
      const at = a.clone().lerp(b, t);
      ground.add(new PlaneGeometry(0.16, 0.018), marking, { at: [at.x, 0.005, at.z], turn: [-Math.PI / 2, 0, isAcross ? 0 : Math.PI / 2] });
    }
  }
  await breathe();
  root.add(ground.build());

  await breathe();
  const windows = createWindowTextures(random);
  const wall = paint.coat(['#5877ad', '#ffffff'], { roughness: 0.55, vertexColors: true, glow: ['#ffffff', '#000000'], glowPower: [1.5, 0] });
  wall.map = windows.walls;
  wall.emissiveMap = windows.lights;
  await breathe();
  root.add(towers.build(wall));

  await breathe();
  // Trees.
  const leaves = new InstancedMesh(rock(0.085, 1), paint.coat(['#2f8f74', '#58b878'], { roughness: 0.9 }), trees.length);
  const trunks = new InstancedMesh(cylinder(0.012, 0.016, 0.1, 6), paint.coat(['#5b4634', '#8a6a4c']), trees.length);
  const matrix = new Matrix4();
  trees.forEach(({ x, z, size }, i) => {
    leaves.setMatrixAt(i, matrix.makeScale(size, size * 1.15, size).setPosition(x, PAVEMENT + 0.11 + 0.07 * size, z));
    leaves.setColorAt(i, new Color().setHSL(0.4 + random() * 0.08, 0.3, 0.72 + random() * 0.25));
    trunks.setMatrixAt(i, matrix.makeScale(1, 1, 1).setPosition(x, PAVEMENT + 0.05, z));
  });
  leaves.castShadow = true;
  root.add(leaves, trunks);

  await breathe();
  // ─── Metro Rail ───────────────────────────────────────────────────────────
  const metroZ = ROWS[METRO_ROW];
  const viaduct = new Model();
  const steel = paint.coat(['#6d88b8', '#dfe8f5'], { roughness: 0.5 });
  viaduct.add(box(11.9, 0.07, 0.34, 0.02), concrete, { at: [0, METRO_HEIGHT, metroZ] });
  for (const side of [-1, 1]) {
    viaduct.add(box(11.9, 0.07, 0.02, 0.006), concrete, { at: [0, METRO_HEIGHT + 0.065, metroZ + side * 0.165] });
    viaduct.add(box(11.9, 0.014, 0.012, 0.004), steel, { at: [0, METRO_HEIGHT + 0.042, metroZ + side * 0.05] });
  }
  for (let x = -5.5; x <= 5.6; x += 1) {
    viaduct.add(cylinder(0.042, 0.052, METRO_HEIGHT, 14), concrete, { at: [x, METRO_HEIGHT / 2, metroZ] });
    viaduct.add(box(0.12, 0.07, 0.3, 0.02), concrete, { at: [x, METRO_HEIGHT - 0.06, metroZ] });
  }
  const canopy = paint.coat(['#3f7ff0', '#4c8df5'], { roughness: 0.35, glow: ['#2c66d8', '#000000'], glowPower: [0.5, 0] });
  for (const x of [COLUMNS[1], COLUMNS[4]]) {
    viaduct.add(box(1.3, 0.04, 0.16, 0.015), concrete, { at: [x, METRO_HEIGHT + 0.06, metroZ + 0.27] });
    viaduct.add(box(1.3, 0.04, 0.16, 0.015), concrete, { at: [x, METRO_HEIGHT + 0.06, metroZ - 0.27] });
    viaduct.add(box(1.34, 0.03, 0.36, 0.014), canopy, { at: [x, METRO_HEIGHT + 0.42, metroZ + 0.17], turn: [0.24, 0, 0] });
    viaduct.add(box(1.34, 0.03, 0.36, 0.014), canopy, { at: [x, METRO_HEIGHT + 0.42, metroZ - 0.17], turn: [-0.24, 0, 0] });
    for (const dx of [-0.58, 0, 0.58]) {
      for (const dz of [-0.32, 0.32]) viaduct.add(cylinder(0.012, 0.012, 0.34, 6), steel, { at: [x + dx, METRO_HEIGHT + 0.23, metroZ + dz] });
    }
  }
  await breathe();
  root.add(viaduct.build());

  const body = paint.coat(['#ffffff', '#ffffff'], BODY);
  const carriage = new Model();
  carriage.add(box(0.62, 0.19, 0.2, 0.045), body, { tint: '#eef4fb' });
  carriage.add(box(0.54, 0.066, 0.206, 0.01), body, { at: [0, 0.026, 0], tint: '#14253f' });
  carriage.add(box(0.622, 0.018, 0.206, 0.004), body, { at: [0, -0.036, 0], tint: '#e0263a' });
  carriage.add(box(0.622, 0.018, 0.206, 0.004), body, { at: [0, -0.056, 0], tint: '#0f9f58' });
  const carriageShape = carriage.toGeometry();
  const train = Array.from({ length: 4 }, () => {
    const mesh = new Mesh(carriageShape, body);
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  });
  const trainGlow = createGlow('#8fd0ff', 1.1, 0);
  root.add(trainGlow);

  await breathe();
  // ─── Traffic ──────────────────────────────────────────────────────────────
  const vehicles = createVehicles(body);
  const shapes = [
    vehicles.car('#e8eef8'),
    vehicles.rickshaw('#f59e0b'),
    vehicles.autoRickshaw(),
    vehicles.car('#3b82f6'),
    vehicles.rickshaw('#06b6d4'),
    vehicles.autoRickshaw(),
    vehicles.car('#94a3b8'),
    vehicles.rickshaw('#ec4899'),
  ];
  const traffic = Array.from({ length: 20 }, (_, i) => {
    const mesh = new Mesh(shapes[i % shapes.length], body);
    mesh.castShadow = true;
    root.add(mesh);
    const edge = streets[Math.floor(random() * streets.length)];
    const isForward = random() > 0.5;
    return {
      mesh,
      from: isForward ? edge.a : edge.b,
      to: isForward ? edge.b : edge.a,
      distance: random() * 1.6,
      speed: i % shapes.length === 1 || i % shapes.length > 3 ? 0.34 + random() * 0.1 : 0.55 + random() * 0.2,
      isPlaced: false,
    };
  });
  const neighbours = (node: number) =>
    streets.filter((edge) => !edge.isBlocked && (edge.a === node || edge.b === node)).map((edge) => (edge.a === node ? edge.b : edge.a));

  const bus = new Group();
  const busBody = new Mesh(vehicles.doubleDecker(), body);
  busBody.castShadow = true;
  const busGlow = createGlow('#ffb52e', 1.5, 0.75);
  busGlow.position.y = 0.12;
  bus.add(busBody, busGlow);
  bus.scale.setScalar(1.12);
  root.add(bus);

  await breathe();
  // ─── The route ────────────────────────────────────────────────────────────
  const arrows = document.createElement('canvas');
  arrows.width = 64;
  arrows.height = 64;
  const arrowInk = arrows.getContext('2d')!;
  arrowInk.fillStyle = 'rgba(255, 255, 255, 0.72)';
  arrowInk.fillRect(0, 0, 64, 64);
  arrowInk.fillStyle = '#ffffff';
  arrowInk.beginPath();
  for (const [x, y] of [[8, 6], [26, 6], [50, 32], [26, 58], [8, 58], [32, 32]]) arrowInk.lineTo(x, y);
  arrowInk.fill();
  const arrowTexture = new CanvasTexture(arrows);
  arrowTexture.wrapS = RepeatWrapping;
  const ribbonMaterial = new MeshBasicMaterial({ map: arrowTexture, transparent: true, toneMapped: false, side: DoubleSide, depthWrite: false });
  const ribbon = new Mesh(new BufferGeometry(), ribbonMaterial);
  ribbon.renderOrder = 2;
  // The same line once more, faintly, where buildings hide it.
  const ghostMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0.34, toneMapped: false, side: DoubleSide, depthWrite: false, depthTest: false });
  const ghost = new Mesh(ribbon.geometry, ghostMaterial);
  ghost.renderOrder = 8;
  root.add(ribbon, ghost);
  let ribbonPoints = 0;
  let ribbonGrowth = 1;

  const layRibbon = (points: Vector3[]) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let travelled = 0;
    points.forEach((point, i) => {
      const direction = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
      if (i > 0) travelled += point.distanceTo(points[i - 1]);
      for (const side of [-1, 1]) {
        positions.push(point.x - direction.z * 0.085 * side, 0.02, point.z + direction.x * 0.085 * side);
        uvs.push(travelled / 0.24, side < 0 ? 0 : 1);
      }
      if (i > 0) indices.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    ribbon.geometry.dispose();
    ribbon.geometry = new BufferGeometry();
    ribbon.geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    ribbon.geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
    ribbon.geometry.setIndex(indices);
    ghost.geometry = ribbon.geometry;
    ribbonPoints = indices.length;
    ribbonGrowth = 0;
  };

  // Start and finish pins.
  const createPin = (node: number, color: string) => {
    const pin = new Group();
    const skin = new MeshStandardMaterial({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.35 });
    const head = new Mesh(ball(0.15, 24), skin);
    head.position.y = 0.36;
    const tip = new Mesh(cylinder(0.135, 0.004, 0.27, 24), skin);
    tip.position.y = 0.17;
    const eye = new Mesh(ball(0.065, 16), new MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    eye.position.set(0, 0.37, 0.105);
    head.castShadow = tip.castShadow = true;
    const halo = new Mesh(new TorusGeometry(0.2, 0.012, 8, 40), new MeshBasicMaterial({ color, transparent: true, toneMapped: false }));
    halo.rotation.x = Math.PI / 2;
    pin.add(head, tip, eye);
    pin.position.copy(placeOf(node));
    halo.position.copy(placeOf(node, 0.03));
    root.add(pin, halo);
    return { pin, halo };
  };
  const pins = [createPin(START, '#3b82f6'), createPin(FINISH, '#f59e0b')];
  addLabel('Shahbagh', placeOf(START, 0.72));
  addLabel('Motijheel', placeOf(FINISH, 0.72));
  const busTop = new Vector3();
  addLabel('Bus', busTop, 'showcase-label--small');

  await breathe();
  // ─── Blocking roads ───────────────────────────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const roads = streets.map((edge) => {
    const [a, b] = [placeOf(edge.a), placeOf(edge.b)];
    const isAcross = a.z === b.z;
    const road = new Mesh(new PlaneGeometry(isAcross ? 1.5 : ROAD, isAcross ? ROAD : 1.3), hitMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.copy(a).add(b).multiplyScalar(0.5).setY(0.03);
    road.userData.edge = edge;
    root.add(road);
    return road;
  });
  const cursor = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: '#7cc0ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  cursor.rotation.x = -Math.PI / 2;
  cursor.renderOrder = 1;
  root.add(cursor);

  const barrierModel = new Model();
  for (const x of [-0.2, 0.2]) barrierModel.add(box(0.025, 0.2, 0.09, 0.006), body, { at: [x, 0.1, 0], tint: '#cbd5e1' });
  for (const y of [0.1, 0.18]) {
    for (let i = 0; i < 6; i++) barrierModel.add(box(0.086, 0.05, 0.02, 0.004), body, { at: [-0.215 + i * 0.086, y, 0.03], tint: i % 2 ? '#ffffff' : '#ef2b3a' });
  }
  const barrierShape = barrierModel.toGeometry();
  const barriers = new Map<Edge, Group>();

  const placeBarrier = (edge: Edge) => {
    const [a, b] = [placeOf(edge.a), placeOf(edge.b)];
    const group = new Group();
    const isAcross = a.z === b.z;
    for (const side of [-1, 1]) {
      const mesh = new Mesh(barrierShape, body);
      mesh.position.z = side * 0.32;
      mesh.rotation.y = side < 0 ? Math.PI : 0;
      mesh.castShadow = true;
      group.add(mesh);
    }
    const patch = new Mesh(
      new PlaneGeometry(ROAD * 0.9, isAcross ? 1.3 : 1.1),
      new MeshBasicMaterial({ color: '#ff3347', transparent: true, opacity: 0.42, toneMapped: false, depthWrite: false })
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.y = 0.012;
    const glow = createGlow('#ff3347', 1.1, 0.8);
    glow.position.y = 0.25;
    group.add(patch, glow);
    group.position.copy(a).add(b).multiplyScalar(0.5);
    group.rotation.y = isAcross ? Math.PI / 2 : 0;
    group.userData.drop = 1;
    root.add(group);
    barriers.set(edge, group);
  };

  await breathe();
  // ─── Rain ─────────────────────────────────────────────────────────────────
  const DROPS = 420;
  const drops = Array.from({ length: DROPS }, () => [(random() - 0.5) * 11.4, random() * 4.6, (random() - 0.5) * 8.6]);
  const rainShape = new BufferGeometry();
  rainShape.setAttribute('position', new BufferAttribute(new Float32Array(DROPS * 6), 3));
  const rainMaterial = new LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const rain = new LineSegments(rainShape, rainMaterial);
  rain.frustumCulled = false;
  root.add(rain);

  const puddleMaterial = new MeshStandardMaterial({ color: '#2f8fe0', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0, depthWrite: false });
  for (const edge of streets.filter((item) => item.isLow)) {
    const [a, b] = [placeOf(edge.a), placeOf(edge.b)];
    const puddle = new Mesh(new PlaneGeometry(a.z === b.z ? 1.5 : ROAD * 0.95, a.z === b.z ? ROAD * 0.95 : 1.3), puddleMaterial);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.copy(a).add(b).multiplyScalar(0.5).setY(0.009);
    root.add(puddle);
  }

  const cloudMaterial = paint.coat(['#8fa7cf', '#ffffff'], { roughness: 1 });
  const cloudModel = new Model();
  for (const [x, y, z, size] of [[0, 0, 0, 0.5], [0.5, -0.06, 0.05, 0.38], [-0.52, -0.08, 0, 0.4], [0.2, 0.2, -0.1, 0.36], [-0.95, -0.16, 0.05, 0.24], [0.92, -0.16, 0, 0.24]]) {
    cloudModel.add(ball(size, 18), cloudMaterial, { at: [x, y, z], scale: [1, 0.72, 0.8] });
  }
  const clouds = [[-3.3, 3.15, -1.9], [0.4, 3.5, -2.6], [3.6, 3.2, 0.4]].map(([x, y, z]) => {
    const cloud = cloudModel.build({ receive: false });
    cloud.position.set(x, y, z);
    cloud.scale.setScalar(0.001);
    root.add(cloud);
    return { cloud, x };
  });

  await breathe();
  // ─── State ────────────────────────────────────────────────────────────────
  let isRaining = false;
  let wetness = 0;
  let goal = FINISH;
  /** The crossings on the way. The bus may start between the first two. */
  let route: number[] = [];
  /** Where the bus is at each of them. */
  let places: Vector3[] = [];
  let track = new Track([placeOf(START), placeOf(START)]);
  let travelled = 0;
  let rest = 0;
  let isOnMetro = false;
  let hovered: Object3D | null = null;
  let heading = 0;
  let trainAt = 0;
  let isFirstRoute = true;

  const say = () => {
    const blocked = streets.filter((edge) => edge.isBlocked).length;
    const active = isRaining ? ['rain'] : [];
    const roadsText = `${blocked} road${blocked === 1 ? '' : 's'} blocked`;
    if (isOnMetro) {
      report({ lead: 'Take the Metro', text: `${roadsText}. No way through by bus`, tone: 'alert', active });
    } else if (blocked > 0) {
      report({ lead: 'Rerouted', text: `${roadsText}. The bus goes another way`, tone: 'warn', active });
    } else if (isRaining) {
      report({ lead: 'Rain', text: 'Low streets are under water. The bus avoids them', tone: 'warn', active });
    } else {
      report({ lead: 'Route found', text: 'Shahbagh to Motijheel by bus', tone: 'calm', active });
    }
  };

  const getEdge = (a: number, b: number) => streets.find((edge) => (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a));

  /** Finds a new way from where the bus is now. */
  const plan = () => {
    let next = goal === FINISH ? START : FINISH;
    let behind = next;
    if (route.length > 1 && travelled > 0) {
      // The bus finishes the stretch of road it is on, or turns around when that stretch is blocked.
      // The track cuts corners, so distances are compared as a share of the whole way.
      const spans = places.slice(1).map((place, i) => place.distanceTo(places[i]));
      let left = (travelled / track.length) * spans.reduce((sum, span) => sum + span, 0);
      let index = 0;
      while (index < spans.length - 1 && left >= spans[index]) left -= spans[index++];
      [behind, next] = [route[index], route[index + 1]];
      if (getEdge(behind, next)?.isBlocked) [behind, next] = [next, behind];
    }
    const found = findRoute(streets, next, goal, isRaining);
    isOnMetro = found === null;
    if (found) {
      const here = bus.position.clone().setY(0);
      const isAtCrossing = behind === next || here.distanceTo(placeOf(next)) < 0.05;
      route = isAtCrossing ? found : [behind, ...found];
      places = found.map((node) => placeOf(node));
      if (!isAtCrossing) places.unshift(here);
      const line = roundCorners(places);
      track = new Track(line);
      layRibbon(line);
      travelled = 0;
    }
    if (isFirstRoute) ribbonGrowth = 1;
    isFirstRoute = false;
    say();
  };

  const setBlocked = (edge: Edge, isBlocked: boolean) => {
    if (edge.isBlocked === isBlocked) return;
    edge.isBlocked = isBlocked;
    if (isBlocked) placeBarrier(edge);
    else {
      const barrier = barriers.get(edge);
      if (barrier) root.remove(barrier);
      barriers.delete(edge);
    }
    plan();
  };

  /** Blocks a road the bus is about to take. */
  const blockAhead = () => {
    const ahead = route
      .slice(0, -1)
      .map((node, i) => getEdge(node, route[i + 1]))
      .filter((edge): edge is Edge => edge !== undefined && !edge.isBlocked)
      .filter((edge) => placeOf(edge.a).add(placeOf(edge.b)).multiplyScalar(0.5).distanceTo(bus.position) > 1.3);
    const options = ahead.length > 0 ? ahead : streets.filter((edge) => !edge.isBlocked);
    const edge = options[Math.floor(Math.random() * Math.min(options.length, 3))];
    if (edge) setBlocked(edge, true);
  };

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
    ribbonMaterial.color.set(choose(next, ['#ffb52e', '#ff8a00']));
    ghostMaterial.color.copy(ribbonMaterial.color);
    rainMaterial.color.set(choose(next, ['#a9d4ff', '#4f8fd6']));
    busGlow.material.opacity = choose(next, [0.75, 0.4]);
  };
  setTheme(theme);
  bus.position.copy(placeOf(START));
  plan();
  // The first picture shows the bus already on its way.
  travelled = 2.4;

  const spot = new Vector3();
  const ahead = new Vector3();

  return {
    root,
    view: { center: new Vector3(0.1, 0.3, 0.1), width: 13.4, height: 9, azimuth: -0.46, polar: 0.78 },
    targets: roads,
    setTheme,
    hover: (hit) => {
      hovered = hit?.object ?? null;
    },
    press: (hit) => {
      const edge = hit?.object.userData.edge as Edge | undefined;
      if (edge) setBlocked(edge, !edge.isBlocked);
    },
    command: (name) => {
      if (name === 'block') blockAhead();
      if (name === 'rain') {
        isRaining = !isRaining;
        plan();
      }
      if (name === 'reset') {
        isRaining = false;
        streets.forEach((edge) => (edge.isBlocked = false));
        barriers.forEach((barrier) => root.remove(barrier));
        barriers.clear();
        plan();
      }
    },
    update: ({ time, delta, step }) => {
      // The bus.
      if (isOnMetro) rest = 0;
      else if (rest > 0) {
        rest -= step;
        if (rest <= 0) {
          goal = goal === FINISH ? START : FINISH;
          travelled = 0;
          route = [];
          plan();
        }
      } else {
        travelled += step * 0.85;
        if (travelled >= track.length) {
          travelled = track.length;
          rest = 1.4;
        }
      }
      if (!isOnMetro) {
        track.at(travelled, spot);
        track.at(Math.min(travelled + 0.12, track.length), ahead);
        bus.position.copy(spot);
        if (ahead.distanceToSquared(spot) > 0.0004) {
          const angle = Math.atan2(-(ahead.z - spot.z), ahead.x - spot.x);
          const turn = Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading));
          heading += delta === 0 ? turn : turn * (1 - Math.exp(-12 * delta));
        }
        bus.rotation.y = heading;
        busBody.position.y = Math.abs(Math.sin(time * 9)) * 0.004;
        busTop.copy(bus.position).setY(0.5);
      }

      // The route grows toward its goal, and its arrows keep moving.
      ribbonGrowth = Math.min(1, ribbonGrowth + delta * 1.5);
      ribbon.geometry.setDrawRange(0, Math.ceil((ribbonPoints * ribbonGrowth) / 6) * 6);
      arrowTexture.offset.x = -((time * 0.9) % 1);
      ribbonMaterial.opacity = approach(ribbonMaterial.opacity, isOnMetro ? 0 : 1, 6, delta || 1);
      ghostMaterial.opacity = ribbonMaterial.opacity * 0.34;

      pins.forEach(({ pin, halo }, i) => {
        const isGoal = (goal === FINISH) === (i === 1);
        pin.position.y = 0.04 + Math.abs(Math.sin(time * 2.2 + i)) * (isGoal ? 0.12 : 0.03);
        const wave = (time * 0.7 + i * 0.4) % 1;
        halo.scale.setScalar(0.7 + wave * 1.1);
        halo.material.opacity = (1 - wave) * 0.9;
      });

      // Traffic keeps to the left, as it does in Dhaka.
      for (const vehicle of traffic) {
        const [a, b] = [placeOf(vehicle.from), placeOf(vehicle.to)];
        const span = a.distanceTo(b);
        vehicle.distance += step * vehicle.speed;
        if (vehicle.distance >= span) {
          vehicle.distance -= span;
          const options = neighbours(vehicle.to).filter((node) => node !== vehicle.from);
          const next = options.length > 0 ? options[Math.floor(Math.random() * options.length)] : vehicle.from;
          vehicle.from = vehicle.to;
          vehicle.to = next;
          continue;
        }
        const direction = b.sub(a).normalize();
        spot.copy(a).addScaledVector(direction, vehicle.distance);
        spot.x += direction.z * 0.175;
        spot.z -= direction.x * 0.175;
        const angle = Math.atan2(-direction.z, direction.x);
        const { mesh } = vehicle;
        if (!vehicle.isPlaced) {
          mesh.position.copy(spot);
          mesh.rotation.y = angle;
          vehicle.isPlaced = true;
        }
        const ease = 1 - Math.exp(-7 * delta);
        mesh.position.lerp(spot, ease);
        mesh.rotation.y += Math.atan2(Math.sin(angle - mesh.rotation.y), Math.cos(angle - mesh.rotation.y)) * ease;
      }

      // The metro. It keeps running whatever happens on the roads.
      trainAt = (trainAt + step * (isOnMetro ? 1.9 : 1.35)) % 17;
      train.forEach((mesh, i) => {
        const x = -7.2 + trainAt - i * 0.66;
        mesh.position.set(x, METRO_HEIGHT + 0.15, metroZ);
        mesh.visible = Math.abs(x) < 5.75;
      });
      trainGlow.position.set(-7.2 + trainAt - 1, METRO_HEIGHT + 0.2, metroZ);
      trainGlow.material.opacity = approach(trainGlow.material.opacity, isOnMetro && Math.abs(trainGlow.position.x) < 5.4 ? 1 : 0, 6, delta);
      trainGlow.scale.setScalar(isOnMetro ? 3.4 : 1.1);

      // The road under the mouse.
      const edge = hovered?.userData.edge as Edge | undefined;
      if (hovered && edge) {
        const isAcross = placeOf(edge.a).z === placeOf(edge.b).z;
        cursor.position.copy(hovered.position).setY(0.014);
        cursor.scale.set(isAcross ? 1.4 : ROAD * 0.92, isAcross ? ROAD * 0.92 : 1.2, 1);
        cursor.material.color.set(edge.isBlocked ? '#4ade80' : '#ff8a5c');
      }
      cursor.material.opacity = approach(cursor.material.opacity, edge ? 0.55 : 0, 12, delta);

      barriers.forEach((barrier) => {
        barrier.userData.drop = approach(barrier.userData.drop, 0, 8, delta);
        barrier.position.y = barrier.userData.drop * 1.4;
      });

      // Rain.
      wetness = approach(wetness, isRaining ? 1 : 0, 2.6, delta);
      rain.visible = wetness > 0.02;
      rainMaterial.opacity = wetness * 0.55;
      puddleMaterial.opacity = wetness * 0.72;
      clouds.forEach(({ cloud, x }, i) => {
        cloud.visible = wetness > 0.02;
        cloud.scale.setScalar(Math.max(0.001, wetness * (0.85 + i * 0.1)));
        cloud.position.x = x + Math.sin(time * 0.3 + i * 2) * 0.35;
      });
      if (rain.visible) {
        const positions = rainShape.attributes.position as BufferAttribute;
        drops.forEach((drop, i) => {
          drop[1] -= step * 7.5;
          if (drop[1] < 0) drop[1] += 3.6;
          positions.setXYZ(i * 2, drop[0], drop[1], drop[2]);
          positions.setXYZ(i * 2 + 1, drop[0] + 0.02, drop[1] + mix(0.1, 0.2, (i % 5) / 5), drop[2]);
        });
        positions.needsUpdate = true;
      }
    },
  };
};

export default createCity;
