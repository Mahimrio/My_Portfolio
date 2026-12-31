import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  approach,
  ball,
  box,
  breathe,
  clamp,
  createGlow,
  createLights,
  cylinder,
  mix,
  Model,
  Paint,
  type Theme,
  type Triple,
} from './kit';
import { addPerson, createCloth, createScreen, MONO, write } from './props';
import type { SceneFactory } from './stage';

const STAGE_PCTS = [30, 60, 95, 100] as const;
const STAGE_NAMES = ['Formwork', 'Rebar', 'Concrete', 'Curing'] as const;

const SLAB_X = -1.35;
const SLAB_Z = 0.1;
const GATE_X = 3.55;
const UP = new Vector3(0, 1, 0);

/** Adds a cylindrical strut/brace cleanly between two 3D points. */
function addStrut(
  model: Model,
  material: MeshStandardMaterial,
  from: Triple,
  to: Triple,
  radius = 0.022,
  radialSegments = 8,
): void {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const diff = b.clone().sub(a);
  const len = diff.length();
  if (len < 0.001) return;
  const mid = a.clone().addScaledVector(diff, 0.5);
  const quat = new Quaternion().setFromUnitVectors(UP, diff.normalize());
  const euler = new Euler().setFromQuaternion(quat);
  model.add(cylinder(radius, radius, len, radialSegments), material, {
    at: [mid.x, mid.y, mid.z],
    turn: [euler.x, euler.y, euler.z],
  });
}

/**
 * SitePulse-5D — Smartphone-to-EVM Vision Engine 3D Diorama.
 * Features a full lattice tower crane, shored 4-stage RCC slab deck (Formwork -> Rebar ->
 * Concrete -> Curing), hovering smartphone YOLOv11+Gemini dual-vision rig with 3D bounding-box
 * detector, live telemetry conduit, and a mechanical 6-rule Payment Gate vault with barrier arm.
 */
const createSitePulseScene: SceneFactory = async ({ theme, addLabel, report, slide }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 8.2, [-5.6, 10.2, 5.8]);
  root.add(lights.group);

  // ─── Materials (theme-reactive via Paint) ─────────────────────────────────
  const slabBase = paint.coat(['#0a162c', '#a9bfe2'], { roughness: 0.62 });
  const groundPad = paint.coat(['#16243d', '#dbe5f3'], { roughness: 0.88 });
  const apron = paint.coat(['#20314f', '#cbd7ea'], { roughness: 0.82 });
  const concrete = paint.coat(['#7e93b4', '#d8e1ee'], { roughness: 0.72 });
  const dark = paint.coat(['#0f192d', '#24324c'], { roughness: 0.36, metalness: 0.25 });
  const slateTrim = paint.coat(['#23334e', '#4b5f7e'], { roughness: 0.42, metalness: 0.45 });
  const metal = paint.coat(['#9cb3db', '#a7b8d4'], { roughness: 0.26, metalness: 0.72 });
  const craneYellow = paint.coat(['#eab308', '#f59e0b'], { roughness: 0.4, metalness: 0.24 });
  const timber = paint.coat(['#b87f44', '#d29c5c'], { roughness: 0.76 });
  const timberDark = paint.coat(['#7e5125', '#9c6c39'], { roughness: 0.82 });
  const rebarMetal = paint.coat(['#6fb3e8', '#3e6285'], { roughness: 0.3, metalness: 0.8 });
  const coneOrange = paint.coat(['#f97316', '#ea580c'], { roughness: 0.48 });
  const coneWhite = paint.coat(['#e2e8f0', '#f8fafc'], { roughness: 0.42 });
  const cabGlass = paint.coat(['#0c4a6e', '#93c5fd'], {
    roughness: 0.08,
    metalness: 0.2,
    glow: ['#38bdf8', '#60a5fa'],
    glowPower: [0.55, 0.28],
  });
  const conduitGlowMat = paint.coat(['#103766', '#93c5fd'], {
    roughness: 0.2,
    glow: ['#38bdf8', '#0284c7'],
    glowPower: [0.75, 0.35],
  });

  // ─── 1. Site Base, Telemetry Conduit & Perimeter Safety Details ───────────
  const base = new Model();
  // Multi-tier chamfered foundation plinth
  base.add(box(11.6, 0.48, 8.2, 0.22), slabBase, { at: [0, -0.26, 0] });
  base.add(box(11.0, 0.07, 7.6, 0.04), groundPad, { at: [0, 0.01, 0] });
  // Concrete perimeter apron strips
  base.add(box(10.65, 0.016, 0.24, 0.008), apron, { at: [0, 0.048, -3.5] });
  base.add(box(10.65, 0.016, 0.24, 0.008), apron, { at: [0, 0.048, 3.5] });
  // Recessed dark work pad under the RCC slab
  base.add(box(5.6, 0.03, 4.6, 0.02), dark, { at: [SLAB_X, 0.055, SLAB_Z] });
  base.add(box(5.35, 0.016, 4.35, 0.012), apron, { at: [SLAB_X, 0.068, SLAB_Z] });

  // Illuminated recessed telemetry conduit channel from slab pad -> Payment Gate
  base.add(box(2.35, 0.05, 0.92, 0.02), dark, { at: [1.72, 0.065, 0] });
  base.add(box(2.12, 0.02, 0.42, 0.008), slateTrim, { at: [1.72, 0.095, 0] });
  base.add(box(2.08, 0.024, 0.14, 0.006), conduitGlowMat, { at: [1.72, 0.105, -0.09] });
  base.add(box(2.08, 0.024, 0.14, 0.006), conduitGlowMat, { at: [1.72, 0.105, 0.09] });
  // Conduit collar flanges
  for (const fx of [0.88, 1.72, 2.55]) {
    base.add(box(0.09, 0.08, 0.96, 0.01), metal, { at: [fx, 0.085, 0] });
  }

  // Front safety stanchions & caution rails
  const railZ = 2.62;
  for (let i = 0; i < 6; i++) {
    const sx = SLAB_X - 2.35 + i * 0.94;
    base.add(box(0.16, 0.04, 0.16, 0.008), dark, { at: [sx, 0.065, railZ] });
    base.add(cylinder(0.026, 0.026, 0.44, 8), i % 2 === 0 ? craneYellow : dark, { at: [sx, 0.28, railZ] });
    if (i < 5) {
      base.add(box(0.94, 0.05, 0.04, 0.006), i % 2 === 0 ? craneYellow : dark, { at: [sx + 0.47, 0.44, railZ] });
      base.add(box(0.94, 0.035, 0.03, 0.006), i % 2 === 0 ? dark : craneYellow, { at: [sx + 0.47, 0.26, railZ] });
    }
  }
  // Caution curb markers along front work pad edge
  for (let i = 0; i < 7; i++) {
    base.add(box(0.54, 0.028, 0.11, 0.006), i % 2 === 0 ? craneYellow : dark, {
      at: [SLAB_X - 2.1 + i * 0.7, 0.072, 2.3],
    });
  }

  // 4 miniature orange/white traffic cones at perimeter corners
  const conePositions: Triple[] = [
    [-4.35, 0.045, 2.45],
    [1.38, 0.045, 2.45],
    [1.38, 0.045, -2.25],
    [5.05, 0.045, 2.45],
  ];
  for (const [tx, ty, tz] of conePositions) {
    base.add(box(0.24, 0.035, 0.24, 0.006), dark, { at: [tx, ty + 0.017, tz] });
    base.add(cylinder(0.025, 0.095, 0.28, 12), coneOrange, { at: [tx, ty + 0.16, tz] });
    base.add(cylinder(0.046, 0.068, 0.07, 12), coneWhite, { at: [tx, ty + 0.18, tz] });
  }

  // Materials staging rack (back-center pad: timber beams + bundled steel rebar rods)
  const rx0 = 0.85;
  const rz0 = -2.45;
  base.add(box(1.9, 0.04, 1.15, 0.01), slateTrim, { at: [rx0, 0.065, rz0] });
  for (const dx of [-0.62, 0.62]) {
    base.add(box(0.1, 0.12, 0.96, 0.01), timberDark, { at: [rx0 + dx, 0.14, rz0] });
  }
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 4; k++) {
      base.add(box(1.62, 0.09, 0.14, 0.01), row === 0 ? timber : timberDark, {
        at: [rx0, 0.245 + row * 0.095, rz0 - 0.34 + k * 0.16],
      });
    }
  }
  for (let b = 0; b < 5; b++) {
    base.add(cylinder(0.026, 0.026, 1.56, 8), rebarMetal, {
      at: [rx0, 0.22 + (b % 2) * 0.04, rz0 + 0.32 + Math.floor(b / 2) * 0.055],
      turn: [0, 0, Math.PI / 2],
    });
  }
  // The crew.
  const cloth = createCloth(paint);
  addPerson(base, cloth, { shirt: '#f08a24', trousers: '#33415e', helmet: '#ffd23f' }, { at: [0.75, 0.05, 3.0], turn: -0.9, size: 0.74 });
  addPerson(base, cloth, { shirt: '#2f7fd6', trousers: '#33415e', helmet: '#ffffff' }, { at: [1.2, 0.05, 3.12], turn: -1.5, size: 0.76, reach: 0.7 });
  addPerson(base, cloth, { shirt: '#f08a24', trousers: '#4a4038', helmet: '#ffd23f' }, { at: [2.15, 0.05, -2.2], turn: -1.4, size: 0.74, reach: 0.9 });
  addPerson(base, cloth, { shirt: '#e9edf6', trousers: '#2b3350' }, { at: [4.2, 0.05, 2.35], turn: 3, size: 0.76, reach: 0.4 });
  root.add(base.build());
  await breathe();

  // Animated glowing telemetry packets pulsing through the conduit
  const packetMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const packets: Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const pkt = new Mesh(box(0.18, 0.05, 0.09, 0.015), packetMat);
    pkt.position.set(0.7 + i * 0.5, 0.135, i % 2 === 0 ? -0.09 : 0.09);
    root.add(pkt);
    packets.push(pkt);
  }

  // ─── 2. Fully Visible Lattice Tower Crane (back-left) ─────────────────────
  const cx = -4.45;
  const cz = -2.15;
  const crane = new Model();
  // Concrete ballast footing + anchor bolts
  crane.add(box(1.18, 0.12, 1.18, 0.02), concrete, { at: [cx, 0.1, cz] });
  crane.add(box(0.86, 0.14, 0.86, 0.02), concrete, { at: [cx, 0.23, cz] });

  // 4-leg open steel lattice mast (y = 0.30..2.66)
  const mastHalf = 0.19;
  const mastBaseY = 0.3;
  const mastTopY = 2.66;
  const levels = 5;
  const legCorners: readonly [number, number][] = [
    [-mastHalf, -mastHalf],
    [mastHalf, -mastHalf],
    [mastHalf, mastHalf],
    [-mastHalf, mastHalf],
  ];
  for (const [ox, oz] of legCorners) {
    crane.add(box(0.052, mastTopY - mastBaseY, 0.052, 0.006), craneYellow, {
      at: [cx + ox, (mastBaseY + mastTopY) / 2, cz + oz],
    });
  }
  for (let lvl = 0; lvl < levels; lvl++) {
    const y0 = mix(mastBaseY, mastTopY, lvl / levels);
    const y1 = mix(mastBaseY, mastTopY, (lvl + 1) / levels);
    for (let s = 0; s < 4; s++) {
      const [ax, az] = legCorners[s];
      const [bx, bz] = legCorners[(s + 1) % 4];
      addStrut(crane, craneYellow, [cx + ax, y1, cz + az], [cx + bx, y1, cz + bz], 0.018, 6);
      // Alternating diagonal X-bracing
      if (lvl % 2 === 0) {
        addStrut(crane, craneYellow, [cx + ax, y0, cz + az], [cx + bx, y1, cz + bz], 0.014, 6);
      } else {
        addStrut(crane, craneYellow, [cx + bx, y0, cz + bz], [cx + ax, y1, cz + az], 0.014, 6);
      }
    }
  }

  // Slewing ring + side-mounted operator cabin with glowing cyan glass
  crane.add(cylinder(0.28, 0.3, 0.12, 16), dark, { at: [cx, 2.72, cz] });
  crane.add(box(0.46, 0.36, 0.44, 0.025), slateTrim, { at: [cx + 0.3, 2.58, cz + 0.24] });
  crane.add(box(0.32, 0.22, 0.03, 0.01), cabGlass, { at: [cx + 0.3, 2.6, cz + 0.465] });
  crane.add(box(0.03, 0.22, 0.3, 0.01), cabGlass, { at: [cx + 0.535, 2.6, cz + 0.24] });

  // Horizontal triangular jib boom (+X, y = 2.86) & rear counter-jib
  const jibY = 2.86;
  const jibStartX = cx - 1.15;
  const jibEndX = cx + 3.15;
  const jibSpan = jibEndX - jibStartX;
  const jibMidX = (jibStartX + jibEndX) / 2;
  // Two bottom chords + one top chord forming a crisp triangular truss
  crane.add(box(jibSpan, 0.042, 0.042, 0.005), craneYellow, { at: [jibMidX, jibY, cz - 0.16] });
  crane.add(box(jibSpan, 0.042, 0.042, 0.005), craneYellow, { at: [jibMidX, jibY, cz + 0.16] });
  crane.add(box(jibSpan - 0.3, 0.042, 0.042, 0.005), craneYellow, { at: [jibMidX, jibY + 0.24, cz] });
  const jibSteps = 8;
  for (let i = 0; i <= jibSteps; i++) {
    const jx = mix(jibStartX + 0.15, jibEndX - 0.1, i / jibSteps);
    addStrut(crane, craneYellow, [jx, jibY, cz - 0.16], [jx, jibY, cz + 0.16], 0.013, 6);
    addStrut(crane, craneYellow, [jx, jibY, cz - 0.16], [jx, jibY + 0.24, cz], 0.013, 6);
    addStrut(crane, craneYellow, [jx, jibY, cz + 0.16], [jx, jibY + 0.24, cz], 0.013, 6);
  }
  // Stacked concrete counterweight blocks on rear counter-jib
  for (let cw = 0; cw < 3; cw++) {
    crane.add(box(0.24, 0.34, 0.36, 0.015), concrete, { at: [cx - 0.98 + cw * 0.27, jibY - 0.08, cz] });
  }
  // Short A-frame apex (tip y = 3.25, comfortably inside viewport) + angled tie-rods
  const apexY = 3.25;
  addStrut(crane, craneYellow, [cx - 0.14, jibY + 0.2, cz - 0.1], [cx, apexY, cz], 0.024, 6);
  addStrut(crane, craneYellow, [cx - 0.14, jibY + 0.2, cz + 0.1], [cx, apexY, cz], 0.024, 6);
  addStrut(crane, craneYellow, [cx + 0.14, jibY + 0.2, cz - 0.1], [cx, apexY, cz], 0.024, 6);
  addStrut(crane, craneYellow, [cx + 0.14, jibY + 0.2, cz + 0.1], [cx, apexY, cz], 0.024, 6);
  addStrut(crane, metal, [cx, apexY, cz], [cx + 2.55, jibY + 0.24, cz], 0.012, 6);
  addStrut(crane, metal, [cx, apexY, cz], [cx - 0.98, jibY + 0.08, cz], 0.012, 6);
  // Subtle red aviation beacon at apex
  crane.add(ball(0.045, 10), paint.coat(['#ef4444', '#dc2626'], { glow: ['#ff4257', '#ef4444'], glowPower: [1.5, 0.7] }), {
    at: [cx, apexY + 0.05, cz],
  });
  root.add(crane.build());

  // Animated trolley + hoist cable + yellow/black hook block
  const trolleyGroup = new Group();
  trolleyGroup.position.set(cx + 2.0, jibY - 0.05, cz);
  const trolleyModel = new Model();
  trolleyModel.add(box(0.28, 0.08, 0.34, 0.015), dark, { at: [0, 0, 0] });
  trolleyModel.add(cylinder(0.01, 0.01, 1.05, 6), metal, { at: [-0.04, -0.56, 0] });
  trolleyModel.add(cylinder(0.01, 0.01, 1.05, 6), metal, { at: [0.04, -0.56, 0] });
  // Yellow/black hook block
  trolleyModel.add(box(0.16, 0.14, 0.1, 0.015), craneYellow, { at: [0, -1.12, 0] });
  trolleyModel.add(box(0.17, 0.045, 0.11, 0.008), dark, { at: [0, -1.12, 0] });
  trolleyModel.add(cylinder(0.016, 0.016, 0.09, 6), metal, { at: [0, -1.23, 0] });
  trolleyModel.add(box(0.07, 0.025, 0.025, 0.006), metal, { at: [0.03, -1.27, 0] });
  // A bundle of steel hangs from the hook.
  for (let i = 0; i < 6; i++) trolleyModel.add(cylinder(0.022, 0.022, 0.95, 8), rebarMetal, { at: [0, -1.52 - (i % 2) * 0.04, -0.06 + i * 0.024], turn: [0, 0, Math.PI / 2] });
  for (const side of [-1, 1]) addStrut(trolleyModel, metal, [0, -1.28, 0], [side * 0.3, -1.5, 0], 0.008, 6);
  trolleyGroup.add(trolleyModel.build());
  root.add(trolleyGroup);
  await breathe();

  // ─── 3. Architectural 4-Stage RCC Slab Deck ───────────────────────────────
  const slabGroup = new Group();
  slabGroup.position.set(SLAB_X, 0.075, SLAB_Z);

  const shoring = new Model();
  const propXs = [-2.02, 0, 2.02] as const;
  const propZs = [-1.46, 0, 1.46] as const;
  for (const px of propXs) {
    for (const pz of propZs) {
      // Concrete footing pad + adjustable steel prop + collar
      shoring.add(box(0.32, 0.06, 0.32, 0.01), concrete, { at: [px, 0.03, pz] });
      shoring.add(cylinder(0.072, 0.072, 0.42, 12), slateTrim, { at: [px, 0.27, pz] });
      shoring.add(cylinder(0.056, 0.056, 0.56, 12), metal, { at: [px, 0.74, pz] });
      shoring.add(cylinder(0.095, 0.095, 0.045, 12), craneYellow, { at: [px, 0.47, pz] });
      shoring.add(box(0.22, 0.035, 0.22, 0.006), dark, { at: [px, 1.0, pz] });
    }
  }
  // Horizontal ledger rails connecting props
  for (const pz of propZs) {
    shoring.add(box(4.06, 0.042, 0.042, 0.006), metal, { at: [0, 0.58, pz] });
  }
  for (const px of propXs) {
    shoring.add(box(0.042, 0.042, 2.94, 0.006), metal, { at: [px, 0.58, 0] });
  }
  // Diagonal cross-bracing on outer bays
  for (const pz of [-1.46, 1.46]) {
    addStrut(shoring, metal, [-2.02, 0.14, pz], [0, 0.94, pz], 0.016, 6);
    addStrut(shoring, metal, [2.02, 0.14, pz], [0, 0.94, pz], 0.016, 6);
  }
  // 5 timber H20 primary joists under the plywood formwork
  for (const jx of [-2.0, -1.0, 0, 1.0, 2.0]) {
    shoring.add(box(0.11, 0.1, 3.52, 0.01), timberDark, { at: [jx, 1.06, 0] });
  }

  // Stage 1: Timber plywood formwork deck + recessed plank seams + shutters + raker struts
  shoring.add(box(4.66, 0.1, 3.56, 0.018), timber, { at: [0, 1.15, 0] });
  for (let i = -3; i <= 3; i++) {
    shoring.add(box(4.56, 0.012, 0.02, 0.003), timberDark, { at: [0, 1.202, i * 0.44] });
  }
  // Perimeter edge shutters
  shoring.add(box(4.78, 0.24, 0.09, 0.01), timber, { at: [0, 1.28, -1.8] });
  shoring.add(box(4.78, 0.24, 0.09, 0.01), timber, { at: [0, 1.28, 1.8] });
  shoring.add(box(0.09, 0.24, 3.68, 0.01), timber, { at: [-2.36, 1.28, 0] });
  shoring.add(box(0.09, 0.24, 3.68, 0.01), timber, { at: [2.36, 1.28, 0] });
  // Angled steel raker struts bracing the exterior edge shutters
  for (const sx of [-1.45, 0, 1.45]) {
    addStrut(shoring, metal, [sx, 1.34, 1.85], [sx, 1.05, 2.06], 0.017, 6);
    addStrut(shoring, metal, [sx, 1.34, -1.85], [sx, 1.05, -2.06], 0.017, 6);
  }
  for (const sz of [-0.95, 0.95]) {
    addStrut(shoring, metal, [-2.41, 1.34, sz], [-2.62, 1.05, sz], 0.017, 6);
    addStrut(shoring, metal, [2.41, 1.34, sz], [2.62, 1.05, sz], 0.017, 6);
  }
  // 4 corner starter-column rebar cages (4 vertical rods + tie hoops + safety caps)
  for (const cx0 of [-2.12, 2.12]) {
    for (const cz0 of [-1.56, 1.56]) {
      for (const dx of [-0.075, 0.075]) {
        for (const dz of [-0.075, 0.075]) {
          shoring.add(cylinder(0.014, 0.014, 0.52, 6), rebarMetal, { at: [cx0 + dx, 1.44, cz0 + dz] });
          shoring.add(cylinder(0.022, 0.022, 0.032, 6), coneOrange, { at: [cx0 + dx, 1.71, cz0 + dz] });
        }
      }
      for (const hy of [1.34, 1.52]) {
        shoring.add(box(0.175, 0.014, 0.014, 0.003), rebarMetal, { at: [cx0, hy, cz0 - 0.08] });
        shoring.add(box(0.175, 0.014, 0.014, 0.003), rebarMetal, { at: [cx0, hy, cz0 + 0.08] });
        shoring.add(box(0.014, 0.014, 0.175, 0.003), rebarMetal, { at: [cx0 - 0.08, hy, cz0] });
        shoring.add(box(0.014, 0.014, 0.175, 0.003), rebarMetal, { at: [cx0 + 0.08, hy, cz0] });
      }
    }
  }
  slabGroup.add(shoring.build());
  await breathe();

  // Stage 2: Dense two-way steel rebar mat (11 x 8 rods + perimeter tie bars)
  const rebarModel = new Model();
  for (let i = 0; i < 11; i++) {
    const rx = -2.05 + i * 0.41;
    rebarModel.add(cylinder(0.022, 0.022, 3.3, 8), rebarMetal, { at: [rx, 1.255, 0], turn: [Math.PI / 2, 0, 0] });
  }
  for (let j = 0; j < 8; j++) {
    const rz = -1.48 + j * 0.422;
    rebarModel.add(cylinder(0.022, 0.022, 4.38, 8), rebarMetal, { at: [0, 1.285, rz], turn: [0, 0, Math.PI / 2] });
  }
  // Perimeter tie-beam bars
  for (const tz of [-1.62, 1.62]) {
    rebarModel.add(cylinder(0.028, 0.028, 4.42, 8), rebarMetal, { at: [0, 1.31, tz], turn: [0, 0, Math.PI / 2] });
  }
  const rebarLayer = rebarModel.build();
  slabGroup.add(rebarLayer);

  // Stage 3: Freshly poured chamfered grey-slate RCC slab + animated aluminum screed rail
  const pouredMat = paint.coat(['#8c9fbb', '#c9d5e6'], { roughness: 0.36, metalness: 0.08 });
  const pouredSlab = new Mesh(box(4.58, 0.21, 3.48, 0.028), pouredMat);
  pouredSlab.castShadow = true;
  pouredSlab.receiveShadow = true;
  pouredSlab.position.y = 1.305;
  slabGroup.add(pouredSlab);

  const screedGroup = new Group();
  const screedModel = new Model();
  screedModel.add(box(0.09, 0.08, 3.58, 0.012), metal, { at: [0, 1.445, 0] });
  screedModel.add(box(0.14, 0.09, 0.24, 0.015), craneYellow, { at: [0, 1.49, 0] });
  screedModel.add(box(0.06, 0.04, 0.18, 0.008), dark, { at: [-0.08, 1.48, -1.7] });
  screedModel.add(box(0.06, 0.04, 0.18, 0.008), dark, { at: [-0.08, 1.48, 1.7] });
  screedGroup.add(screedModel.build());
  slabGroup.add(screedGroup);

  // Stage 4: Raised mortar curing bund grid dividing slab into 6 recessed cyan water ponds
  const curingGroup = new Group();
  const bundModel = new Model();
  // Perimeter & inner grid bund walls
  for (const bz of [-1.62, 0, 1.62]) {
    bundModel.add(box(4.42, 0.065, 0.09, 0.012), concrete, { at: [0, 1.43, bz] });
  }
  for (const bx of [-2.17, -0.72, 0.72, 2.17]) {
    bundModel.add(box(0.09, 0.065, 3.32, 0.012), concrete, { at: [bx, 1.43, 0] });
  }
  curingGroup.add(bundModel.build());

  const curingMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.56,
    roughness: 0.06,
    metalness: 0.18,
    depthWrite: false,
  });
  const waterGeo = box(1.36, 0.036, 1.52, 0.01);
  for (const bx of [-1.45, 0, 1.45]) {
    for (const bz of [-0.81, 0.81]) {
      const pond = new Mesh(waterGeo, curingMat);
      pond.position.set(bx, 1.425, bz);
      pond.renderOrder = 4;
      curingGroup.add(pond);
    }
  }
  slabGroup.add(curingGroup);

  // Invisible click/hover target covering the slab deck
  const slabTarget = new Mesh(box(5.0, 2.0, 4.0), new MeshBasicMaterial({ visible: false }));
  slabTarget.position.set(0, 0.95, 0);
  slabGroup.add(slabTarget);
  root.add(slabGroup);

  const slabLabel = addLabel('Formwork · 30%', new Vector3(SLAB_X, 2.0, 1.65), 'showcase-label--dot');
  await breathe();

  // ─── 4. Hovering Smartphone Dual-Vision Rig & 3D YOLOv11 Bounding Box ─────
  const scannerGroup = new Group();
  scannerGroup.position.set(SLAB_X, 2.52, SLAB_Z);

  const phoneRig = new Group();
  phoneRig.rotation.x = 0.14;
  const rigModel = new Model();
  // Dark gimbal cradle frame with twin side arms & LED accents
  rigModel.add(box(0.76, 0.08, 0.22, 0.018), slateTrim, { at: [0, 0.02, 0] });
  rigModel.add(box(0.08, 0.14, 0.22, 0.012), dark, { at: [-0.36, 0.08, 0] });
  rigModel.add(box(0.08, 0.14, 0.22, 0.012), dark, { at: [0.36, 0.08, 0] });
  rigModel.add(ball(0.026, 8), paint.coat(['#22c55e', '#16a34a'], { glow: ['#4ade80', '#22c55e'], glowPower: [1.5, 0.6] }), {
    at: [-0.36, 0.155, 0.06],
  });
  rigModel.add(ball(0.026, 8), paint.coat(['#f59e0b', '#d97706'], { glow: ['#fbbf24', '#f59e0b'], glowPower: [1.5, 0.6] }), {
    at: [0.36, 0.155, 0.06],
  });
  // Titanium-frame smartphone body + glowing UI slab-scan display
  rigModel.add(box(0.62, 0.075, 1.04, 0.032), metal, { at: [0, 0.08, 0] });
  rigModel.add(box(0.56, 0.078, 0.98, 0.026), dark, { at: [0, 0.082, 0] });
  rigModel.add(
    box(0.5, 0.016, 0.88, 0.014),
    paint.coat(['#123468', '#93c5fd'], { glow: ['#38bdf8', '#60a5fa'], glowPower: [0.8, 0.38] }),
    { at: [0, 0.122, 0] },
  );
  // Minimal scan HUD grid lines on the phone screen
  rigModel.add(box(0.36, 0.02, 0.028, 0.004), paint.coat(['#38bdf8', '#0284c7'], { glow: ['#7dd3fc', '#38bdf8'], glowPower: [1.2, 0.5] }), {
    at: [0, 0.126, -0.14],
  });
  rigModel.add(box(0.28, 0.02, 0.028, 0.004), paint.coat(['#ffb52e', '#d97706'], { glow: ['#fcd34d', '#f59e0b'], glowPower: [1.2, 0.5] }), {
    at: [-0.04, 0.126, 0.12],
  });
  // Underside twin-lens dual-model camera pod (YOLOv11 amber + Gemini cyan)
  rigModel.add(cylinder(0.11, 0.11, 0.055, 16), dark, { at: [-0.14, 0.02, 0.12] });
  rigModel.add(cylinder(0.08, 0.08, 0.068, 16), paint.coat(['#ffb52e', '#f59e0b'], { glow: ['#ffb52e', '#f59e0b'], glowPower: [1.6, 0.8] }), {
    at: [-0.14, 0.012, 0.12],
  });
  rigModel.add(cylinder(0.11, 0.11, 0.055, 16), dark, { at: [0.14, 0.02, -0.12] });
  rigModel.add(cylinder(0.08, 0.08, 0.068, 16), paint.coat(['#38bdf8', '#0284c7'], { glow: ['#38bdf8', '#0ea5e9'], glowPower: [1.6, 0.8] }), {
    at: [0.14, 0.012, -0.12],
  });
  phoneRig.add(rigModel.build());
  scannerGroup.add(phoneRig);

  // Volumetric angled dual-color scan frustums
  const beamAmberMat = new MeshBasicMaterial({
    color: '#ffb52e',
    transparent: true,
    opacity: 0.14,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const beamCyanMat = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.14,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const frustumGeo = new CylinderGeometry(0.09, 1.05, 1.08, 4, 1, true);
  const frustumAmber = new Mesh(frustumGeo, beamAmberMat);
  frustumAmber.rotation.y = Math.PI / 4;
  frustumAmber.position.set(-0.22, -0.56, 0.08);
  const frustumCyan = new Mesh(frustumGeo, beamCyanMat);
  frustumCyan.rotation.y = Math.PI / 4;
  frustumCyan.position.set(0.22, -0.56, -0.06);
  const scanSheet = new Mesh(
    new PlaneGeometry(3.1, 1.08),
    new MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.09,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: DoubleSide,
    }),
  );
  scanSheet.rotation.y = Math.PI / 2;
  scanSheet.position.set(0, -0.56, 0);
  scannerGroup.add(frustumAmber, frustumCyan, scanSheet);
  root.add(scannerGroup);

  // 3D YOLOv11 detection bounding-box wireframe hovering just above the active slab layer
  const bboxGroup = new Group();
  bboxGroup.position.set(SLAB_X, 1.54, SLAB_Z);
  const bboxMat = new MeshBasicMaterial({ color: '#ffb52e', toneMapped: false });
  const bw = 1.48;
  const bd = 1.18;
  const seg = 0.28;
  const thick = 0.032;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = new Mesh(box(seg, thick, thick, 0.004), bboxMat);
      lx.position.set(sx * (bw / 2 - seg / 2), 0, sz * (bd / 2));
      const lz = new Mesh(box(thick, thick, seg, 0.004), bboxMat);
      lz.position.set(sx * (bw / 2), 0, sz * (bd / 2 - seg / 2));
      bboxGroup.add(lx, lz);
    }
  }
  const laserMat = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.85,
    toneMapped: false,
  });
  const scanLaser = new Mesh(box(0.04, 0.028, bd - 0.04, 0.006), laserMat);
  bboxGroup.add(scanLaser);
  root.add(bboxGroup);

  addLabel('YOLOv11 + Gemini', new Vector3(SLAB_X, 3.04, SLAB_Z), 'showcase-label--dot');
  await breathe();

  // ─── 5. Deterministic 6-Rule Payment Gate Console & Mechanical Vault Arm ──
  const gateGroup = new Group();
  gateGroup.position.set(GATE_X, 0.075, 0);

  const consoleModel = new Model();
  // Stepped dark anodized console plinth + recessed conduit receiver dock
  consoleModel.add(box(2.65, 0.16, 2.5, 0.04), dark, { at: [0, 0.08, 0] });
  consoleModel.add(box(2.38, 0.14, 2.2, 0.03), slateTrim, { at: [0, 0.23, 0] });
  consoleModel.add(box(2.14, 0.09, 1.98, 0.02), concrete, { at: [0, 0.345, 0] });
  // Receiver dock on left edge (-X) meeting the telemetry conduit
  consoleModel.add(box(0.26, 0.22, 0.88, 0.02), dark, { at: [-1.24, 0.11, 0] });
  consoleModel.add(box(0.16, 0.05, 0.42, 0.008), conduitGlowMat, { at: [-1.36, 0.09, 0] });

  // Vertical calibrated scale rails + 25%/50%/75%/100% tick rings for Claimed & Verified towers
  const colXs = [-0.58, 0.58] as const;
  for (const bx of colXs) {
    consoleModel.add(cylinder(0.39, 0.43, 0.09, 20), metal, { at: [bx, 0.43, 0] });
    consoleModel.add(cylinder(0.39, 0.39, 0.08, 20), metal, { at: [bx, 2.52, 0] });
    // Twin vertical calibration rails framing each column
    consoleModel.add(cylinder(0.022, 0.022, 2.08, 8), metal, { at: [bx - 0.39, 1.48, 0.16] });
    consoleModel.add(cylinder(0.022, 0.022, 2.08, 8), metal, { at: [bx + 0.39, 1.48, 0.16] });
    // 25%, 50%, 75%, 100% horizontal tick markers
    for (const frac of [0.25, 0.5, 0.75, 1.0]) {
      const ty = 0.48 + frac * 1.9;
      consoleModel.add(box(0.12, 0.024, 0.028, 0.004), dark, { at: [bx, ty, 0.35] });
    }
  }

  // Mechanical Vault Gate Arch overhead
  consoleModel.add(box(0.18, 2.48, 0.24, 0.02), dark, { at: [-1.06, 1.56, 0] });
  consoleModel.add(box(0.18, 2.48, 0.24, 0.02), dark, { at: [1.06, 1.56, 0] });
  consoleModel.add(box(2.38, 0.16, 0.52, 0.03), dark, { at: [0, 2.64, 0] });
  consoleModel.add(box(2.06, 0.06, 0.34, 0.015), slateTrim, { at: [0, 2.75, 0] });

  // 3-light traffic-signal housing above the arch
  consoleModel.add(box(0.98, 0.32, 0.34, 0.04), dark, { at: [0, 2.96, 0] });
  // Barrier arm hinge pedestal (front-right corner)
  consoleModel.add(box(0.24, 0.76, 0.24, 0.025), dark, { at: [1.06, 0.72, 1.02] });
  consoleModel.add(cylinder(0.1, 0.1, 0.16, 14), metal, { at: [1.06, 1.02, 1.02], turn: [Math.PI / 2, 0, 0] });
  gateGroup.add(consoleModel.build());

  // Front illuminated console status strip
  const frontStripMat = new MeshBasicMaterial({ color: '#ff4257', toneMapped: false });
  const frontStrip = new Mesh(box(1.68, 0.045, 0.03, 0.01), frontStripMat);
  frontStrip.position.set(0, 0.22, 1.11);
  gateGroup.add(frontStrip);

  // Frosted glass cylinders for Claimed % and Verified %
  const glassTubeMat = paint.coat(['#8ec5ff', '#b9daff'], { roughness: 0.08, metalness: 0.18, opacity: 0.18 });
  const tubeGeo = cylinder(0.34, 0.34, 2.02, 24);
  const claimedTube = new Mesh(tubeGeo, glassTubeMat);
  claimedTube.position.set(-0.58, 1.48, 0);
  claimedTube.renderOrder = 5;
  const verifiedTube = new Mesh(tubeGeo, glassTubeMat);
  verifiedTube.position.set(0.58, 1.48, 0);
  verifiedTube.renderOrder = 5;
  gateGroup.add(claimedTube, verifiedTube);

  // Animated inner level bars (bottom anchored at y=0.48)
  const claimedBarMat = new MeshStandardMaterial({
    color: '#ffb52e',
    emissive: '#ffb52e',
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.45,
  });
  const claimedBar = new Mesh(cylinder(0.24, 0.24, 1.9, 20), claimedBarMat);
  claimedBar.position.set(-0.58, 0.48, 0);

  const verifiedBarMat = new MeshStandardMaterial({
    color: '#2ee6b6',
    emissive: '#2ee6b6',
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.45,
  });
  const verifiedBar = new Mesh(cylinder(0.24, 0.24, 1.9, 20), verifiedBarMat);
  verifiedBar.position.set(0.58, 0.48, 0);

  // Variance Gap Bridge spanning between Claimed % and Verified %
  const gapBridgeMat = new MeshStandardMaterial({
    color: '#ff4257',
    emissive: '#ff4257',
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.68,
    roughness: 0.2,
    depthWrite: false,
  });
  const gapBridge = new Mesh(box(0.72, 1.0, 0.08, 0.015), gapBridgeMat);
  gapBridge.position.set(0, 0.9, 0.02);
  gapBridge.renderOrder = 4;

  // 3-light traffic-signal lenses (Green Release / Amber Part-Pay / Red Hold)
  const lampRedMat = new MeshBasicMaterial({ color: '#ff4257', toneMapped: false });
  const lampAmberMat = new MeshBasicMaterial({ color: '#3b2e16', toneMapped: false });
  const lampGreenMat = new MeshBasicMaterial({ color: '#14382c', toneMapped: false });
  const lampGeo = ball(0.092, 16);
  const lampGreen = new Mesh(lampGeo, lampGreenMat);
  lampGreen.position.set(-0.28, 2.96, 0.14);
  const lampAmber = new Mesh(lampGeo, lampAmberMat);
  lampAmber.position.set(0, 2.96, 0.14);
  const lampRed = new Mesh(lampGeo, lampRedMat);
  lampRed.position.set(0.28, 2.96, 0.14);

  const gateBeaconMat = new MeshBasicMaterial({ toneMapped: false });
  const gateGlow = createGlow('#ff4257', 1.35, 0.72);
  gateGlow.position.copy(lampRed.position);

  // Animated Mechanical Vault Barrier Gate Arm (pivots from front-right hinge pointing -X)
  const armPivot = new Group();
  armPivot.position.set(1.06, 1.02, 1.02);
  const armModel = new Model();
  for (let i = 0; i < 6; i++) {
    armModel.add(box(0.32, 0.085, 0.055, 0.01), i % 2 === 0 ? slateTrim : metal, {
      at: [-0.22 - i * 0.34, 0, 0.08],
    });
  }
  armPivot.add(armModel.build());
  const armLedMat = new MeshBasicMaterial({ color: '#ff4257', toneMapped: false });
  const armLed = new Mesh(box(1.94, 0.026, 0.024, 0.005), armLedMat);
  armLed.position.set(-1.08, 0.0, 0.115);
  armPivot.add(armLed);

  // Base alert/pulse halo ring
  const gateRingMat = new MeshBasicMaterial({ transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false });
  const gateRing = new Mesh(new TorusGeometry(1.58, 0.024, 8, 56), gateRingMat);
  gateRing.rotation.x = Math.PI / 2;
  gateRing.position.set(0, 0.04, 0);
  gateRing.renderOrder = 3;

  gateGroup.add(
    claimedBar,
    verifiedBar,
    gapBridge,
    lampGreen,
    lampAmber,
    lampRed,
    gateGlow,
    armPivot,
    gateRing,
  );
  // What the gate decided, in numbers.
  const readout = createScreen(1.72, 0.3, 240);
  readout.mesh.position.set(0, 2.64, 0.27);
  const signs = [-0.72, 0.24].map((x) => {
    const sign = createScreen(0.86, 0.24, 240);
    sign.mesh.position.set(x, 0.42, 1.0);
    sign.mesh.rotation.x = -0.5;
    gateGroup.add(sign.mesh);
    return sign;
  });
  gateGroup.add(readout.mesh);
  root.add(gateGroup);

  addLabel('Payment Gate', new Vector3(GATE_X, 3.42, 0), 'showcase-label--dot');

  // ─── State & Deterministic 6-Rule Payout Gate Logic ───────────────────────
  const colorCalm = new Color('#2ee6b6');
  const colorWarn = new Color('#ffb52e');
  const colorAlert = new Color('#ff4257');
  const dimRed = new Color('#471920');
  const dimAmber = new Color('#473514');
  const dimGreen = new Color('#123d30');

  let visibleStage = 1; // 1: Formwork (30%), 2: Rebar (60%), 3: Concrete (95%), 4: Curing (100%)
  let claimedPct = 70;
  let shownClaimed = 0.7;
  let shownVerified = 0.3;
  let shownArmRz = 0;
  let rebarMix = 0;
  let concreteMix = 0;
  let curingMix = 0;
  let isHovered = false;

  const getVerifiedPct = () => STAGE_PCTS[visibleStage - 1];

  const getOutcome = () => {
    const verified = getVerifiedPct();
    const gap = claimedPct - verified;
    if (gap <= 5) return { lead: 'Release payout', tone: 'calm' as const, color: colorCalm, gap, verified, armTarget: -1.36 };
    if (gap <= 12) return { lead: 'Part payment', tone: 'warn' as const, color: colorWarn, gap, verified, armTarget: -0.66 };
    return { lead: 'Hold & Inspect · ₹0', tone: 'alert' as const, color: colorAlert, gap, verified, armTarget: 0 };
  };

  const say = () => {
    const { lead, tone, color, gap, verified } = getOutcome();
    const sign = gap > 0 ? `+${gap}` : `${gap}`;
    slabLabel.element.textContent = `${STAGE_NAMES[visibleStage - 1]} · ${verified}%`;
    slabLabel.element.dataset.tone = tone === 'alert' ? 'warn' : '';
    gateBeaconMat.color.copy(color);
    gateGlow.material.color.copy(color);
    gateRingMat.color.copy(color);
    frontStripMat.color.copy(color);
    armLedMat.color.copy(color);

    lampGreenMat.color.copy(tone === 'calm' ? colorCalm : dimGreen);
    lampAmberMat.color.copy(tone === 'warn' ? colorWarn : dimAmber);
    lampRedMat.color.copy(tone === 'alert' ? colorAlert : dimRed);
    gateGlow.position.copy(tone === 'calm' ? lampGreen.position : tone === 'warn' ? lampAmber.position : lampRed.position);

    readout.draw((ink, w, h) => {
      ink.fillStyle = '#071226';
      ink.fillRect(0, 0, w, h);
      const [word, tint] = tone === 'calm' ? ['RELEASE', '#5cf0c0'] : tone === 'warn' ? ['PART PAYMENT', '#ffc65a'] : ['HOLD', '#ff7a88'];
      write(ink, word, w / 2, h * 0.55, h * 0.6, tint, { align: 'center', font: MONO });
    });
    [['Claimed', claimedPct, '#ffc65a'], ['Verified', verified, '#5cf0c0']].forEach(([name, value, tint], i) =>
      signs[i].draw((ink, w, h) => {
        ink.fillStyle = '#071226';
        ink.fillRect(0, 0, w, h);
        write(ink, name as string, w * 0.06, h * 0.55, h * 0.46, '#c9d8f2', { weight: 600 });
        write(ink, `${value}%`, w * 0.95, h * 0.55, h * 0.56, tint as string, { align: 'right' });
      })
    );

    report({
      lead,
      text: `Claimed ${claimedPct}% vs Verified ${verified}% · Gap ${sign} pts`,
      tone,
      meter: verified / 100,
    });
  };

  say();

  return {
    root,
    view: {
      center: new Vector3(0.05, 1.12, 0),
      width: 13,
      height: 7.9,
      azimuth: 0.34,
      polar: 1.03,
    },
    targets: [slabTarget],
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      isHovered = Boolean(hit);
    },
    press: () => {
      visibleStage = (visibleStage % 4) + 1;
      say();
    },
    command: (name, value) => {
      if (name === 'claimed') {
        claimedPct = Math.round(clamp(value) * 100);
        say();
      } else if (name === 'stage') {
        visibleStage = (visibleStage % 4) + 1;
        say();
      } else if (name === 'inflated') {
        visibleStage = 1;
        claimedPct = 70;
        slide('claimed', 0.7);
        say();
      }
    },
    update: ({ time, delta }) => {
      const targetVerified = getVerifiedPct() / 100;
      const targetClaimed = Math.max(0.02, claimedPct / 100);
      shownVerified = approach(shownVerified, targetVerified, 5.5, delta);
      shownClaimed = approach(shownClaimed, targetClaimed, 6.5, delta);

      // Animate RCC construction stages smoothly
      rebarMix = approach(rebarMix, visibleStage >= 2 ? 1 : 0, 6, delta);
      concreteMix = approach(concreteMix, visibleStage >= 3 ? 1 : 0, 5.5, delta);
      curingMix = approach(curingMix, visibleStage >= 4 ? 1 : 0, 5.5, delta);

      rebarLayer.visible = rebarMix > 0.02;
      rebarLayer.scale.y = Math.max(0.01, rebarMix);
      rebarLayer.position.y = (1 - rebarMix) * -0.16;

      pouredSlab.visible = concreteMix > 0.02;
      pouredSlab.scale.set(1, Math.max(0.02, concreteMix), 1);
      pouredSlab.position.y = mix(1.2, 1.305, concreteMix);

      // Vibrating aluminum screed rail sweeps when concrete is poured (stage 3)
      screedGroup.visible = visibleStage === 3 && concreteMix > 0.55;
      screedGroup.position.x = Math.sin(time * 1.1) * 1.95;

      curingGroup.visible = curingMix > 0.02;
      curingGroup.position.y = (1 - curingMix) * -0.08;
      curingMat.opacity = curingMix * (0.48 + 0.1 * Math.sin(time * 2.6));

      const hoverLift = approach(slabGroup.scale.y, isHovered ? 1.03 : 1, 12, delta);
      slabGroup.scale.set(1, hoverLift, 1);

      // Tower crane trolley gliding smoothly along jib
      trolleyGroup.position.x = cx + 1.95 + Math.sin(time * 0.42) * 0.72;

      // Telemetry data packets pulsing from slab -> Payment Gate
      for (let i = 0; i < packets.length; i++) {
        const u = (time * 0.62 + i / packets.length) % 1;
        packets[i].position.x = mix(0.66, 2.74, u);
      }

      // Hovering smartphone dual-vision sweep & 3D bounding-box tracker
      const sweepX = Math.sin(time * 0.88) * 1.35;
      const sweepZ = Math.cos(time * 0.52) * 0.48;
      scannerGroup.position.x = SLAB_X + sweepX * 0.45;
      scannerGroup.position.z = SLAB_Z + sweepZ * 0.4;
      scannerGroup.position.y = 2.52 + Math.sin(time * 1.75) * 0.06;
      beamAmberMat.opacity = 0.11 + 0.055 * Math.sin(time * 3.1);
      beamCyanMat.opacity = 0.11 + 0.055 * Math.cos(time * 3.1);

      bboxGroup.position.x = SLAB_X + sweepX * 0.85;
      bboxGroup.position.z = SLAB_Z + sweepZ * 0.7;
      bboxGroup.position.y = visibleStage >= 4 ? 1.56 : visibleStage >= 3 ? 1.52 : 1.44;
      scanLaser.position.x = Math.sin(time * 2.8) * (bw * 0.42);

      const { color, tone, armTarget } = getOutcome();
      bboxMat.color.lerp(tone === 'calm' ? colorCalm : tone === 'warn' ? colorWarn : colorAlert, 1 - Math.exp(-5 * delta));
      packetMat.color.lerp(tone === 'calm' ? colorCalm : color, 1 - Math.exp(-4 * delta));

      // Payment Gate calibrated columns (bottom anchored at y=0.48)
      const hC = Math.max(0.04, shownClaimed);
      const hV = Math.max(0.04, shownVerified);
      claimedBar.scale.y = hC;
      claimedBar.position.y = 0.48 + hC * 0.95;
      verifiedBar.scale.y = hV;
      verifiedBar.position.y = 0.48 + hV * 0.95;

      // Variance Gap Bridge spanning between the top of Verified and Claimed levels
      const topC = 0.48 + hC * 1.9;
      const topV = 0.48 + hV * 1.9;
      const diff = Math.abs(topC - topV);
      gapBridge.visible = diff > 0.03;
      gapBridge.scale.y = Math.max(0.02, diff);
      gapBridge.position.y = (topC + topV) / 2;
      gapBridgeMat.color.lerp(color, 1 - Math.exp(-5 * delta));
      gapBridgeMat.emissive.copy(gapBridgeMat.color);

      claimedBarMat.color.lerp(color, 1 - Math.exp(-5 * delta));
      claimedBarMat.emissive.copy(claimedBarMat.color);
      verifiedBarMat.color.copy(colorCalm);
      verifiedBarMat.emissive.copy(colorCalm);

      // Smooth mechanical vault barrier gate arm angle
      shownArmRz = approach(shownArmRz, armTarget, 5.5, delta);
      armPivot.rotation.z = shownArmRz;

      // Halo pulse & base status ring
      const wave = (time * (tone === 'alert' ? 1.0 : 0.45)) % 1;
      gateRing.scale.setScalar(tone === 'alert' ? 0.92 + wave * 0.2 : 1);
      gateRingMat.opacity = tone === 'alert' ? (1 - wave) * 0.85 : 0.42;
      gateGlow.scale.setScalar(1.25 + 0.26 * Math.sin(time * (tone === 'alert' ? 6.5 : 2.6)));
    },
  };
};

export default createSitePulseScene;
