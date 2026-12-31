import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  RGBAFormat,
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
  gable,
  mix,
  Model,
  Paint,
  smoothstep,
  type Theme,
} from './kit';
import { addPerson, createCloth } from './props';
import type { SceneFactory } from './stage';

const WIDTH = 10;
const DEPTH = 8;
const BASE = -0.75;
/** Water height at the two ends of the slider. */
const LOWEST = 0.1;
const HIGHEST = 0.98;
/** The satellite's memory of the land: a small picture that fades. */
const SCAN_COLUMNS = 100;
const SCAN_ROWS = 80;

const VILLAGES = [
  { x: 1.5, z: 2.5, height: 0.42 },
  { x: -3.4, z: 1.6, height: 0.53 },
  { x: 3.5, z: 0.5, height: 0.64 },
  { x: -1.35, z: -0.75, height: 0.75 },
  { x: -3.7, z: -1.6, height: 0.9 },
];

/** The mound of the school. */
const SHELTER = { x: 3.35, z: 2.7, height: 0.62 };

/** Rice fields, a little turned. */
const FIELD = { width: 0.86, depth: 0.52 };

const riverAt = (z: number) => 0.35 + Math.sin(z * 0.85 + 0.5) * 1.25 + Math.sin(z * 1.9) * 0.28;
const branchAt = (z: number) => riverAt(0.4) + (0.4 - z) * 1.05 + Math.sin(z * 2.4) * 0.22;

const noise = (x: number, z: number) =>
  Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(x * 0.7 - z * 1.9 + 1.3) * 0.3 + Math.sin(x * 3.3 + z * 2.7) * 0.2;

/** Distance to the nearest river. */
function riverDistance(x: number, z: number): number {
  const main = Math.abs(x - riverAt(z)) * 0.82;
  const branch = z < 0.5 ? Math.abs(x - branchAt(z)) * 0.72 : 9;
  return Math.min(main, branch * 1.15);
}

/** The height of the land: hills in the north, a flat basin with rivers, and a mound under every village. */
function landAt(x: number, z: number): number {
  const hills = smoothstep(-1.5, -4, z);
  const ridge = 1 - Math.abs(Math.sin(x * 0.9 + z * 0.35 + 0.8));
  let height = 0.36 + noise(x, z) * 0.055 + smoothstep(1, 4.8, Math.abs(x)) * 0.12;
  height += hills * (0.55 + ridge * 1.05 + noise(x * 1.6, z * 1.4) * 0.22);
  const river = riverDistance(x, z);
  height -= (1 - smoothstep(0.1, 0.52, river)) * (0.42 + hills * 0.75);
  for (const village of VILLAGES) {
    const away = Math.hypot(x - village.x, z - village.z);
    height = mix(height, village.height, 1 - smoothstep(0.46, 0.86, away));
  }
  const toShelter = Math.hypot((x - SHELTER.x) * 0.8, z - SHELTER.z);
  return mix(height, SHELTER.height, 1 - smoothstep(0.42, 0.7, toShelter));
}

const createFlood: SceneFactory = async ({ theme, addLabel, report, slide }) => {
  const root = new Group();
  const random = createRandom(23);
  const paint = new Paint(theme);
  const lights = createLights(theme, 7, [-5, 8, 5]);
  root.add(lights.group);

  // ─── The scan picture ─────────────────────────────────────────────────────
  const scanned = new Float32Array(SCAN_COLUMNS * SCAN_ROWS);
  const scanPixels = new Uint8Array(SCAN_COLUMNS * SCAN_ROWS * 4);
  const scanTexture = new DataTexture(scanPixels, SCAN_COLUMNS, SCAN_ROWS, RGBAFormat);
  scanTexture.minFilter = scanTexture.magFilter = LinearFilter;
  scanTexture.needsUpdate = true;
  const uniforms = {
    uScan: { value: scanTexture },
    uWater: { value: LOWEST },
    uTime: { value: 0 },
  };

  const GLSL = `
    varying vec3 vPlace;
    uniform sampler2D uScan;
    uniform float uWater;
    uniform float uTime;
    vec3 heightColor(float h) {
      vec3 low = vec3(0.05, 0.45, 1.0);
      vec3 middle = vec3(0.1, 0.95, 0.85);
      vec3 high = vec3(1.0, 0.82, 0.25);
      return h < 0.5 ? mix(low, middle, h * 2.0) : mix(middle, high, h * 2.0 - 1.0);
    }
    float scanAt() { return texture2D(uScan, vec2(vPlace.x / ${WIDTH.toFixed(1)} + 0.5, vPlace.z / ${DEPTH.toFixed(1)} + 0.5)).r; }
  `;

  // ─── Land ─────────────────────────────────────────────────────────────────
  const [columns, rows] = [200, 160];
  const landShape = new PlaneGeometry(WIDTH, DEPTH, columns, rows).rotateX(-Math.PI / 2);
  const spots = landShape.attributes.position as BufferAttribute;
  for (let i = 0; i < spots.count; i++) {
    if (i % 3000 === 0) await breathe();
    spots.setY(i, landAt(spots.getX(i), spots.getZ(i)));
  }
  await breathe();
  landShape.computeVertexNormals();
  await breathe();
  landShape.setAttribute('color', new BufferAttribute(new Float32Array(spots.count * 3), 3));

  const PALETTE = {
    bed: ['#27425f', '#c9b993'],
    soil: ['#2f625a', '#9cc06c'],
    forest: ['#1f5f55', '#5a9e68'],
    peak: ['#4a7f95', '#8fb8a4'],
    mound: ['#5b7f63', '#cdbf7e'],
    fields: [
      ['#7f9a3f', '#e8b93c'],
      ['#3f8f5c', '#8fcb4f'],
      ['#a1963c', '#f2cf55'],
      ['#2f7a63', '#5fb558'],
    ],
  } as const;
  /** How much of a place is farmland, from 0 to 1. */
  const farmlandAt = (x: number, z: number, height: number): number => {
    let share = smoothstep(-2.1, -1.6, z) * (1 - smoothstep(0.6, 0.68, height)) * smoothstep(0.46, 0.56, riverDistance(x, z));
    for (const village of VILLAGES) share *= smoothstep(0.62, 0.74, Math.hypot(x - village.x, z - village.z));
    return share * smoothstep(0.58, 0.7, Math.hypot((x - SHELTER.x) * 0.8, z - SHELTER.z));
  };
  /** The color of the rice field that a place belongs to. The land's shader does the same sum. */
  const fieldAt = (x: number, z: number): number => {
    const [u, v] = [(x * 0.93 + z * 0.36) / FIELD.width, (z * 0.93 - x * 0.36) / FIELD.depth];
    const [cell, line] = [Math.floor(u), Math.floor(v)];
    return (((cell * 7 + line * 13 + Math.floor(line / 3) * 5) % 4) + 4) % 4;
  };

  const fieldColors = PALETTE.fields.map(() => new Color());
  const paintLand = (next: Theme) => {
    const colors = landShape.attributes.color as BufferAttribute;
    const read = (pair: readonly [string, string]) => new Color(choose(next, pair));
    const bed = read(PALETTE.bed);
    const soil = read(PALETTE.soil);
    const forest = read(PALETTE.forest);
    const peak = read(PALETTE.peak);
    const mound = read(PALETTE.mound);
    PALETTE.fields.forEach((pair, i) => fieldColors[i].set(choose(next, pair)));
    const color = new Color();
    for (let i = 0; i < spots.count; i++) {
      const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
      color.copy(soil);
      color.lerp(bed, 1 - smoothstep(0.02, 0.24, y));
      color.lerp(forest, smoothstep(0.62, 0.95, y) * smoothstep(-1, -2, z));
      color.lerp(peak, smoothstep(1.35, 2, y));
      for (const village of VILLAGES) color.lerp(mound, (1 - smoothstep(0.4, 0.62, Math.hypot(x - village.x, z - village.z))) * 0.85);
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    colors.needsUpdate = true;
  };

  const landMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  landMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uFields: { value: fieldColors } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nattribute float farmland;\nvarying float vFarmland;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;\nvFarmland = farmland;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}\nvarying float vFarmland;\nuniform vec3 uFields[4];`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float scan = scanAt();
        vec2 field = vec2(vPlace.x * 0.93 + vPlace.z * 0.36, vPlace.z * 0.93 - vPlace.x * 0.36) / vec2(${FIELD.width}, ${FIELD.depth});
        vec2 cell = floor(field);
        int pick = int(mod(cell.x * 7.0 + cell.y * 13.0 + floor(cell.y / 3.0) * 5.0, 4.0) + 0.5);
        vec3 crop = pick == 0 ? uFields[0] : pick == 1 ? uFields[1] : pick == 2 ? uFields[2] : uFields[3];
        vec2 toEdge = abs(fract(field - 0.5) - 0.5) * vec2(${FIELD.width}, ${FIELD.depth});
        float inside = smoothstep(0.018, 0.034, min(toEdge.x, toEdge.y));
        crop *= 0.94 + 0.06 * sin(field.y * 75.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, crop, smoothstep(0.35, 0.65, vFarmland) * inside);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.6, 0.78), smoothstep(uWater + 0.01, uWater - 0.06, vPlace.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, heightColor(clamp(vPlace.y / 1.5, 0.0, 1.0)) * 0.22, scan * 0.85);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float level = vPlace.y * 13.0;
        float contour = 1.0 - smoothstep(0.0, 1.6, abs(fract(level - 0.5) - 0.5) / max(fwidth(level), 0.0001));
        vec3 data = heightColor(clamp(vPlace.y / 1.5, 0.0, 1.0));
        totalEmissiveRadiance += data * (contour * 1.5 + 0.16) * scan;
        float shore = 1.0 - smoothstep(0.0, 0.022, abs(vPlace.y - uWater - 0.008));
        totalEmissiveRadiance += vec3(0.35, 0.8, 1.0) * shore * 0.55;`
      );
  };
  const farmland = new Float32Array(spots.count);
  for (let i = 0; i < spots.count; i++) {
    if (i % 3000 === 0) await breathe();
    farmland[i] = farmlandAt(spots.getX(i), spots.getZ(i), spots.getY(i));
  }
  landShape.setAttribute('farmland', new BufferAttribute(farmland, 1));
  const land = new Mesh(landShape, landMaterial);
  land.castShadow = land.receiveShadow = true;
  root.add(land);

  await breathe();
  // The cut sides of the land, with layers of earth.
  const layers = [
    { depth: 0.1, coat: paint.coat(['#3a6a62', '#a9c587']) },
    { depth: 0.34, coat: paint.coat(['#2a4468', '#d6bd92']) },
    { depth: 0.62, coat: paint.coat(['#1f3557', '#c09f76']) },
    { depth: 9, coat: paint.coat(['#162846', '#a78661']) },
  ];
  const border: Vector3[] = [];
  const steps = 120;
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  corners.forEach(([cx, cz], side) => {
    const [nx, nz] = corners[(side + 1) % 4];
    for (let i = 0; i < steps; i++) {
      const [x, z] = [(mix(cx, nx, i / steps) * WIDTH) / 2, (mix(cz, nz, i / steps) * DEPTH) / 2];
      border.push(new Vector3(x, landAt(x, z), z));
    }
  });
  border.push(border[0]);
  let previousDepth = 0;
  for (const { depth, coat } of layers) {
    const points: number[] = [];
    const wave = (at: Vector3, amount: number) =>
      amount === 0 ? at.y : Math.max(BASE, at.y - amount - Math.sin(at.x * 1.7 + at.z * 1.3) * 0.05);
    for (let i = 1; i < border.length; i++) {
      const [a, b] = [border[i - 1], border[i]];
      const [aTop, bTop] = [wave(a, previousDepth), wave(b, previousDepth)];
      const [aLow, bLow] = [wave(a, depth), wave(b, depth)];
      points.push(a.x, aLow, a.z, b.x, bLow, b.z, b.x, bTop, b.z, a.x, aLow, a.z, b.x, bTop, b.z, a.x, aTop, a.z);
    }
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    shape.computeVertexNormals();
    root.add(new Mesh(shape, coat));
    previousDepth = depth;
  }
  const floor = new Model().add(box(WIDTH + 0.5, 0.2, DEPTH + 0.5, 0.09), paint.coat(['#0b1830', '#c3d3ec']), { at: [0, BASE - 0.09, 0] });
  root.add(floor.build());

  await breathe();
  // ─── Water ────────────────────────────────────────────────────────────────
  const size = 128;
  const ripplePixels = new Uint8Array(size * size * 4);
  const turn = (Math.PI * 2) / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let [dx, dy] = [0, 0];
      for (const [a, b, power, shift] of [[2, 1, 0.5, 0], [-1, 3, 0.4, 1.7], [4, -2, 0.28, 0.6], [3, 5, 0.2, 2.9], [-6, 3, 0.14, 4.1]]) {
        const wave = Math.cos(x * turn * a + y * turn * b + shift) * power;
        dx += wave * a * 0.22;
        dy += wave * b * 0.22;
      }
      const length = Math.hypot(dx, dy, 2.2);
      ripplePixels.set([(dx / length) * 127 + 128, (dy / length) * 127 + 128, (2.2 / length) * 127 + 128, 255], (y * size + x) * 4);
    }
  }
  const ripples = new DataTexture(ripplePixels, size, size, RGBAFormat);
  ripples.wrapS = ripples.wrapT = RepeatWrapping;
  ripples.minFilter = ripples.magFilter = LinearFilter;
  ripples.repeat.set(3.2, 2.6);
  ripples.needsUpdate = true;

  const waterMaterial = new MeshStandardMaterial({ roughness: 0.12, metalness: 0.28, transparent: true, opacity: 0.86, normalMap: ripples });
  waterMaterial.normalScale.set(0.55, 0.55);
  waterMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float scan = scanAt();
        vec2 grid = abs(fract(vPlace.xz * 7.0) - 0.5);
        float dots = 1.0 - smoothstep(0.1, 0.2, length(grid));
        totalEmissiveRadiance += vec3(0.1, 0.75, 1.0) * scan * (dots * 1.5 + 0.22);`
      );
  };
  const water = new Mesh(new PlaneGeometry(WIDTH - 0.01, DEPTH - 0.01, 1, 1).rotateX(-Math.PI / 2), waterMaterial);
  water.receiveShadow = true;
  water.renderOrder = 1;
  root.add(water);
  // The side of the water, where it reaches the edge of the model.
  const waterSide = new Mesh(new BufferGeometry(), new MeshStandardMaterial({ transparent: true, opacity: 0.8, roughness: 0.2, side: DoubleSide }));
  waterSide.renderOrder = 1;
  const sidePoints = new Float32Array((border.length - 1) * 18);
  waterSide.geometry.setAttribute('position', new BufferAttribute(sidePoints, 3));
  waterSide.frustumCulled = false;
  root.add(waterSide);
  let builtLevel = -1;
  const buildWaterSide = (level: number) => {
    if (Math.abs(level - builtLevel) < 0.002) return;
    builtLevel = level;
    for (let i = 1; i < border.length; i++) {
      const [a, b] = [border[i - 1], border[i]];
      const [aTop, bTop] = [Math.max(level, a.y), Math.max(level, b.y)];
      sidePoints.set([a.x, a.y, a.z, b.x, b.y, b.z, b.x, bTop, b.z, a.x, a.y, a.z, b.x, bTop, b.z, a.x, aTop, a.z], (i - 1) * 18);
    }
    (waterSide.geometry.attributes.position as BufferAttribute).needsUpdate = true;
    waterSide.geometry.computeVertexNormals();
  };

  await breathe();
  // ─── Rice, trees, houses and boats ────────────────────────────────────────
  const matrix = new Matrix4();
  const riceSpots: { x: number; y: number; z: number; field: number }[] = [];
  for (let i = 0; i < 9000 && riceSpots.length < 2400; i++) {
    const [x, z] = [(random() - 0.5) * (WIDTH - 0.2), random() * 5.4 - 1.6];
    const y = landAt(x, z);
    if (farmlandAt(x, z, y) > 0.8) riceSpots.push({ x, y, z, field: fieldAt(x, z) });
  }
  const rice = new InstancedMesh(cylinder(0.001, 0.017, 0.1, 5), new MeshStandardMaterial({ roughness: 0.9 }), riceSpots.length);
  riceSpots.forEach(({ x, y, z }, i) => rice.setMatrixAt(i, matrix.makeScale(1, 0.8 + random() * 0.6, 1).setPosition(x, y + 0.045, z)));
  root.add(rice);

  await breathe();
  const treeSpots: Vector3[] = [];
  for (let i = 0; i < 1600 && treeSpots.length < 210; i++) {
    const [x, z] = [(random() - 0.5) * (WIDTH - 0.3), -1.7 - random() * 2.15];
    const y = landAt(x, z);
    if (y > 0.7 && y < 1.75 && riverDistance(x, z) > 0.45) treeSpots.push(new Vector3(x, y, z));
  }
  for (const village of VILLAGES) {
    for (let i = 0; i < 5; i++) {
      const angle = random() * Math.PI * 2;
      const [x, z] = [village.x + Math.cos(angle) * 0.47, village.z + Math.sin(angle) * 0.47];
      treeSpots.push(new Vector3(x, landAt(x, z), z));
    }
  }
  const trees = new InstancedMesh(cylinder(0.004, 0.085, 0.27, 7), paint.coat(['#2e8f78', '#4aa56b'], { roughness: 0.9 }), treeSpots.length);
  treeSpots.forEach(({ x, y, z }, i) => {
    const scale = 0.7 + random() * 0.65;
    trees.setMatrixAt(i, matrix.makeScale(scale, scale, scale).setPosition(x, y + 0.11 * scale, z));
    trees.setColorAt(i, new Color().setHSL(0.42, 0.25, 0.7 + random() * 0.28));
  });
  trees.castShadow = true;
  root.add(trees);

  await breathe();
  const wall = paint.coat(['#c9d6ee', '#fff8ec']);
  const roofs = [paint.coat(['#d9654a', '#e2683f']), paint.coat(['#5f8fd6', '#5b8fdb']), paint.coat(['#c79a4a', '#dba445'])];
  const lamp = paint.coat(['#ffd27a', '#5b6f8f'], { glow: ['#ffb84a', '#000000'], glowPower: [2.4, 0] });
  const houses = new Model();
  for (const village of VILLAGES) {
    [[0, 0.02, 0.2], [-0.25, 0.1, -0.5], [0.24, 0.14, 0.9], [-0.08, -0.24, 1.5], [0.2, -0.16, 2.5]].forEach(([dx, dz, angle], i) => {
      const [x, z] = [village.x + dx, village.z + dz];
      const [w, h, d] = [0.17 + random() * 0.05, 0.09 + random() * 0.03, 0.12];
      houses.add(box(w, h, d, 0.006), wall, { at: [x, village.height + h / 2, z], turn: [0, angle, 0] });
      houses.add(gable(w + 0.05, 0.075, d + 0.06), roofs[i % 3], { at: [x, village.height + h, z], turn: [0, angle, 0] });
      houses.add(box(0.03, 0.035, d + 0.006, 0.002), lamp, { at: [x, village.height + 0.045, z], turn: [0, angle, 0] });
    });
    houses.add(cylinder(0.009, 0.012, 0.62, 8), wall, { at: [village.x + 0.02, village.height + 0.31, village.z + 0.3] });
  }
  await breathe();
  // A school on stilts, where people go when the water comes.
  const [sx, sz] = [SHELTER.x, SHELTER.z];
  const shelterFloor = SHELTER.height + 0.44;
  const pillar = paint.coat(['#8fa6cc', '#e6e0d2']);
  const clothes = createCloth(paint);
  for (const dx of [-0.4, 0, 0.4]) for (const dz of [-0.15, 0.15]) houses.add(cylinder(0.02, 0.024, 0.6, 8), pillar, { at: [sx + dx, shelterFloor - 0.27, sz + dz] });
  houses.add(box(1, 0.04, 0.5, 0.01), pillar, { at: [sx, shelterFloor, sz] });
  houses.add(box(0.92, 0.26, 0.3, 0.008), wall, { at: [sx, shelterFloor + 0.15, sz - 0.06] });
  houses.add(box(1.02, 0.03, 0.54, 0.008), roofs[1], { at: [sx, shelterFloor + 0.3, sz] });
  for (let i = 0; i < 4; i++) houses.add(box(0.1, 0.12, 0.31, 0.003), lamp, { at: [sx - 0.33 + i * 0.22, shelterFloor + 0.16, sz - 0.06] });
  for (let i = 0; i < 6; i++) houses.add(box(0.12, 0.018, 0.07, 0.003), pillar, { at: [sx + 0.56 + i * 0.045, shelterFloor - 0.03 - i * 0.072, sz + 0.1] });
  houses.add(cylinder(0.007, 0.007, 0.42, 6), pillar, { at: [sx - 0.42, shelterFloor + 0.5, sz - 0.1] });
  houses.add(box(0.17, 0.1, 0.01, 0.002), paint.coat(['#0c8f5f', '#0b8a57']), { at: [sx - 0.33, shelterFloor + 0.65, sz - 0.1] });
  houses.add(cylinder(0.032, 0.032, 0.014, 16), paint.coat(['#f0364d', '#ea2f45']), { at: [sx - 0.34, shelterFloor + 0.65, sz - 0.1], turn: [Math.PI / 2, 0, 0] });
  // People and their cattle.
  const cattle = paint.coat(['#c9a983', '#b98558']);
  for (const [i, village] of VILLAGES.entries()) {
    addPerson(houses, clothes, { shirt: ['#d8345c', '#2f8fd0', '#e8a02c', '#7a55c7', '#2a9d74'][i], trousers: '#4a3a4a' }, { at: [village.x + 0.3, village.height, village.z + 0.2], turn: i, size: 0.17 });
    if (i % 2) continue;
    const [cx, cz] = [village.x - 0.36, village.z + 0.2];
    houses.add(box(0.13, 0.065, 0.055, 0.02), cattle, { at: [cx, village.height + 0.085, cz] });
    houses.add(box(0.05, 0.045, 0.04, 0.014), cattle, { at: [cx - 0.085, village.height + 0.115, cz] });
    for (const dx of [-0.045, 0.045]) for (const dz of [-0.016, 0.016]) houses.add(box(0.014, 0.06, 0.014, 0.003), cattle, { at: [cx + dx, village.height + 0.03, cz + dz] });
  }
  // The pole that measures the river.
  const [gx, gz] = [riverAt(2.9) - 0.3, 2.9];
  for (let i = 0; i < 8; i++) houses.add(box(0.05, 0.13, 0.05, 0.006), i % 2 ? roofs[0] : wall, { at: [gx, 0.06 + i * 0.13, gz] });
  root.add(houses.build());

  await breathe();
  const wood = paint.coat(['#8a5a34', '#9a6236']);
  const canvas = paint.coat(['#e8eefb', '#ffffff']);
  const createBoat = () => {
    const boat = new Model();
    boat.add(ball(0.12, 14), wood, { at: [0, 0.012, 0], scale: [1.9, 0.32, 0.55] });
    boat.add(cylinder(0.062, 0.062, 0.17, 14), canvas, { at: [-0.03, 0.055, 0], turn: [0, 0, Math.PI / 2], scale: [1, 1, 0.9] });
    return boat.build();
  };
  const boats = [3.3, 1.2, -0.6].map((z, i) => {
    const boat = createBoat();
    root.add(boat);
    return { boat, z, direction: i % 2 ? -1 : 1 };
  });

  await breathe();
  // ─── Warning lights ───────────────────────────────────────────────────────
  const beacons = VILLAGES.map((village, i) => {
    const material = new MeshBasicMaterial({ toneMapped: false });
    const bulb = new Mesh(ball(0.05, 14), material);
    bulb.position.set(village.x + 0.02, village.height + 0.65, village.z + 0.3);
    const glow = createGlow('#ffffff', 0.8, 0.9);
    glow.position.copy(bulb.position);
    const ring = new Mesh(new TorusGeometry(0.55, 0.012, 8, 56), new MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(village.x, village.height + 0.03, village.z);
    ring.renderOrder = 3;
    root.add(bulb, glow, ring);
    const label = addLabel(`Village ${i + 1}`, new Vector3(village.x + 0.02, village.height + 0.76, village.z + 0.3), 'showcase-label--dot');
    return { village, material, glow, ring, label, danger: -1 };
  });
  const DANGER = [
    { color: new Color('#2ee6b6'), kind: 'calm' },
    { color: new Color('#ffb52e'), kind: 'warn' },
    { color: new Color('#ff3b4e'), kind: 'alert' },
  ];

  await breathe();
  // ─── The satellite ────────────────────────────────────────────────────────
  const cells = document.createElement('canvas');
  cells.width = 256;
  cells.height = 128;
  const ink = cells.getContext('2d')!;
  ink.fillStyle = '#1a3f93';
  ink.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 4; y++) {
      const shine = ink.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32);
      shine.addColorStop(0, '#2a5fd0');
      shine.addColorStop(1, '#122e78');
      ink.fillStyle = shine;
      ink.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
    }
  }
  const cellTexture = new CanvasTexture(cells);
  cellTexture.colorSpace = SRGBColorSpace;
  cellTexture.anisotropy = 8;

  const satellite = new Group();
  const gold = new MeshStandardMaterial({ color: '#f0b23c', roughness: 0.3, metalness: 0.92, flatShading: true });
  const silver = new MeshStandardMaterial({ color: '#e8eef8', roughness: 0.32, metalness: 0.6 });
  const dark = new MeshStandardMaterial({ color: '#26334d', roughness: 0.45, metalness: 0.5 });
  const craft = new Model();
  craft.add(box(0.44, 0.44, 0.62, 0.02), gold);
  craft.add(box(0.46, 0.06, 0.64, 0.015), silver, { at: [0, 0.2, 0] });
  craft.add(box(0.46, 0.05, 0.64, 0.015), silver, { at: [0, -0.2, 0] });
  craft.add(cylinder(0.17, 0.05, 0.1, 32), silver, { at: [0, -0.3, 0.1], turn: [Math.PI, 0, 0] });
  craft.add(cylinder(0.012, 0.012, 0.14, 8), dark, { at: [0, -0.36, 0.1] });
  // SWOT's own mark: a long mast with a radar antenna at each end.
  craft.add(box(2.5, 0.035, 0.035, 0.008), silver, { at: [0, -0.1, 0] });
  for (let x = -1.15; x <= 1.16; x += 0.23) craft.add(box(0.012, 0.07, 0.07, 0.003), dark, { at: [x, -0.1, 0] });
  for (const side of [-1, 1]) {
    craft.add(box(0.1, 0.03, 0.78, 0.008), silver, { at: [side * 1.24, -0.12, 0], turn: [0, 0, side * 0.5] });
    craft.add(box(0.16, 0.012, 0.8, 0.004), gold, { at: [side * 1.255, -0.14, 0], turn: [0, 0, side * 0.5] });
    craft.add(cylinder(0.014, 0.014, 0.34, 8), silver, { at: [0, 0.04, side * 0.46], turn: [Math.PI / 2, 0, 0] });
  }
  satellite.add(craft.build({ receive: false }));
  const panelMaterial = new MeshStandardMaterial({ map: cellTexture, roughness: 0.22, metalness: 0.55, emissive: '#1b48b8', emissiveIntensity: 0.3 });
  const panelShape = box(0.78, 0.022, 0.5, 0.006);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const panel = new Mesh(new PlaneGeometry(0.76, 0.48), panelMaterial);
      const back = new Mesh(panelShape, dark);
      const z = side * (0.88 + i * 0.53);
      panel.rotation.x = -Math.PI / 2;
      panel.position.set(0, 0.056, z);
      back.position.set(0, 0.04, z);
      back.castShadow = true;
      satellite.add(back, panel);
    }
  }
  satellite.scale.setScalar(0.86);
  root.add(satellite);

  await breathe();
  // Two radar beams, one on each side of the path, as on the real satellite.
  const beamMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false });
  const beams = [-1, 1].map((side) => {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(4 * 9), 3));
    const colors = new Float32Array(4 * 12);
    for (let i = 0; i < 4; i++) colors.set([1, 1, 1, 0.62, 1, 1, 1, 0.05, 1, 1, 1, 0.05], i * 12);
    shape.setAttribute('color', new BufferAttribute(colors, 4));
    const mesh = new Mesh(shape, beamMaterial);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    root.add(mesh);
    return { side, mesh };
  });
  const footprintMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.9, toneMapped: false });
  const footprint = new LineSegments(new BufferGeometry(), footprintMaterial);
  footprint.geometry.setAttribute('position', new BufferAttribute(new Float32Array(2 * 24), 3));
  footprint.frustumCulled = false;
  footprint.renderOrder = 4;
  root.add(footprint);

  // ─── Rain ─────────────────────────────────────────────────────────────────
  const DROPS = 460;
  const drops = Array.from({ length: DROPS }, () => [(random() - 0.5) * WIDTH, random() * 3.4, (random() - 0.5) * DEPTH]);
  const rainShape = new BufferGeometry();
  rainShape.setAttribute('position', new BufferAttribute(new Float32Array(DROPS * 6), 3));
  const rainMaterial = new LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const rain = new LineSegments(rainShape, rainMaterial);
  rain.frustumCulled = false;
  root.add(rain);

  await breathe();
  // Clouds gather over the hills, and darken when it storms.
  const cloudMaterial = new MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.94 });
  const clouds = [[-3.3, -2.9, 1], [1.1, -3.3, 0.85], [3.9, -2.6, 1.05]].map(([x, z, size]) => {
    const puff = new Model();
    for (const [dx, dy, radius] of [[0, 0, 0.34], [0.36, -0.05, 0.25], [-0.36, -0.05, 0.27], [0.15, 0.15, 0.25], [-0.17, 0.13, 0.23]]) {
      puff.add(ball(radius, 18), cloudMaterial, { at: [dx, dy, 0], scale: [1, 0.72, 0.8] });
    }
    const cloud = puff.build({ cast: false, receive: false });
    cloud.scale.setScalar(size);
    root.add(cloud);
    return { cloud, x, z };
  });

  await breathe();
  // ─── State ────────────────────────────────────────────────────────────────
  let goal = 0.12;
  let level = 0.12;
  let storm = 0;
  let surge = 0;
  /** From the flash flood until the water is back. The slider follows the water meanwhile. */
  let isFlooding = false;
  let saidDanger = '';
  const aim = new Vector3(0.4, 0, 0.6);
  const aimGoal = aim.clone();
  let holdUntil = 0;
  let clock = 0;

  const clearSky = new Color();
  const stormSky = new Color();
  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
    paintLand(next);
    const fields = PALETTE.fields.map((pair) => new Color(choose(next, pair)).multiplyScalar(1.25));
    riceSpots.forEach(({ field }, i) => rice.setColorAt(i, fields[field]));
    if (rice.instanceColor) rice.instanceColor.needsUpdate = true;
    waterMaterial.color.set(choose(next, ['#1c6fc4', '#3d9be0']));
    (waterSide.material as MeshStandardMaterial).color.set(choose(next, ['#1f78cf', '#58b0ea']));
    beamMaterial.color.set(choose(next, ['#59e6ff', '#1d8fe8']));
    footprintMaterial.color.set(choose(next, ['#a5f3ff', '#0a6fd0']));
    clearSky.set(choose(next, ['#8fb0ea', '#ffffff']));
    stormSky.set(choose(next, ['#33476f', '#8b9ab3']));
    rainMaterial.color.set(choose(next, ['#a9d4ff', '#4f8fd6']));
  };
  setTheme(theme);

  const waterHeight = () => mix(LOWEST, HIGHEST, level);

  const say = (dangers: number[]) => {
    const key = dangers.join('') + isFlooding;
    if (key === saidDanger) return;
    saidDanger = key;
    const flooded = dangers.filter((danger) => danger === 2).length;
    const watched = dangers.filter((danger) => danger === 1).length;
    const active = isFlooding ? ['flood'] : [];
    if (flooded > 0) {
      report({ lead: 'Flood warning', text: `Water has reached ${flooded} of ${VILLAGES.length} villages · go to the school shelter`, tone: 'alert', active });
    } else if (watched > 0) {
      report({ lead: 'Harvest early', text: 'The water is close to the lowest village', tone: 'warn', active });
    } else {
      report({ lead: 'River normal', text: `All ${VILLAGES.length} villages are above the water`, tone: 'calm', active });
    }
  };

  const corner = new Vector3();
  const apex = new Vector3();

  return {
    root,
    view: { center: new Vector3(0, 0.72, 0.1), width: 12.7, height: 8.3, azimuth: 0.42, polar: 0.98 },
    groundHeight: 0.4,
    targets: [land],
    setTheme,
    press: (_, ground) => {
      if (!ground) return;
      aimGoal.set(clamp(ground.x, -4, 4), 0, clamp(ground.z, -3.4, 3.4));
      holdUntil = clock + 5;
    },
    command: (name, value) => {
      if (name === 'level') {
        surge = 0;
        isFlooding = false;
        goal = clamp(value);
      }
      if (name === 'flood') {
        surge = 7;
        isFlooding = true;
      }
    },
    update: ({ time, delta, step, ground }) => {
      clock = time;
      uniforms.uTime.value = time;

      // Water. A flash flood rises fast, stays, and drains again.
      if (surge > 0) surge -= delta;
      const target = surge > 0 ? 0.92 : goal;
      level = delta === 0 ? level : approach(level, target, surge > 0 ? 1.3 : 2.2, delta);
      if (isFlooding) {
        if (surge <= 0 && Math.abs(level - goal) < 0.004) {
          isFlooding = false;
          level = goal;
        }
        slide('level', level);
      }
      const height = waterHeight();
      water.position.y = height;
      uniforms.uWater.value = height;
      buildWaterSide(height);
      ripples.offset.set(time * 0.022, time * 0.035);

      const dangers = beacons.map((beacon, i) => {
        const room = beacon.village.height - height;
        const danger = room < 0.015 ? 2 : room < 0.11 ? 1 : 0;
        if (danger !== beacon.danger) {
          beacon.danger = danger;
          const { color, kind } = DANGER[danger];
          beacon.material.color.copy(color);
          beacon.glow.material.color.copy(color);
          (beacon.ring.material as MeshBasicMaterial).color.copy(color);
          beacon.label.element.dataset.tone = kind;
        }
        const beat = danger === 0 ? 0.55 : 0.5 + 0.5 * Math.sin(time * (danger === 2 ? 8 : 4) + i);
        beacon.glow.scale.setScalar(0.5 + danger * 0.35 + beat * 0.25);
        const wave = (time * (0.4 + danger * 0.3) + i * 0.2) % 1;
        beacon.ring.scale.setScalar(danger === 0 ? 1 : 0.85 + wave * 0.55);
        beacon.ring.position.y = Math.max(beacon.village.height, height) + 0.03;
        (beacon.ring.material as MeshBasicMaterial).opacity = danger === 0 ? 0.35 : 1 - wave;
        return danger;
      });
      say(dangers);

      boats.forEach(({ boat, z, direction }, i) => {
        const at = clamp(z + Math.sin(time * 0.16 + i * 2) * 1.1, -1.4, 3.7);
        boat.position.set(riverAt(at), height + 0.01 + Math.sin(time * 1.6 + i) * 0.008, at);
        const slope = (riverAt(at + 0.05) - riverAt(at - 0.05)) / 0.1;
        boat.rotation.y = Math.atan2(-direction, slope * direction);
        boat.rotation.z = Math.sin(time * 1.3 + i) * 0.05;
      });

      // The satellite follows the mouse, or flies its own path.
      if (ground) aimGoal.set(clamp(ground.x, -4.2, 4.2), 0, clamp(ground.z, -3.5, 3.6));
      else if (time > holdUntil) aimGoal.set(Math.sin(time * 0.36 + 0.5) * 3.1, 0, Math.sin(time * 0.23 + 1.2) * 2.4 + 0.3);
      const before = aim.x;
      if (delta > 0) aim.lerp(aimGoal, 1 - Math.exp(-2.6 * delta));
      satellite.position.set(aim.x * 0.86, 3.35 + Math.sin(time * 0.9) * 0.05, aim.z * 0.7 - 0.35);
      const lean = delta > 0 ? clamp((aim.x - before) / delta, -4, 4) : 0;
      satellite.rotation.z = approach(satellite.rotation.z, -lean * 0.07, 4, delta);
      satellite.rotation.y = Math.sin(time * 0.4) * 0.05;

      // The beams reach the ground on both sides, and paint what they see.
      const outline = footprint.geometry.attributes.position as BufferAttribute;
      let line = 0;
      for (const { side, mesh } of beams) {
        const [near, far] = [aim.x + side * 0.16, aim.x + side * 1.15];
        const [front, back] = [aim.z + 0.24, aim.z - 0.24];
        const feet = [[near, front], [far, front], [far, back], [near, back]].map(([x, z]) => {
          const [px, pz] = [clamp(x, -WIDTH / 2, WIDTH / 2), clamp(z, -DEPTH / 2, DEPTH / 2)];
          return new Vector3(px, Math.max(landAt(px, pz), height) + 0.025, pz);
        });
        satellite.updateMatrix();
        apex.set(side * 1.24, -0.16, 0).applyMatrix4(satellite.matrix);
        const positions = mesh.geometry.attributes.position as BufferAttribute;
        feet.forEach((foot, i) => {
          const next = feet[(i + 1) % 4];
          positions.setXYZ(i * 3, apex.x, apex.y, apex.z);
          positions.setXYZ(i * 3 + 1, foot.x, foot.y, foot.z);
          positions.setXYZ(i * 3 + 2, next.x, next.y, next.z);
          for (let k = 0; k < 6; k++) {
            corner.lerpVectors(foot, next, k / 6);
            if (k % 2 === 0) {
              const end = foot.clone().lerp(next, (k + 1.3) / 6);
              if (line < outline.count - 1) {
                outline.setXYZ(line++, corner.x, corner.y + 0.01, corner.z);
                outline.setXYZ(line++, end.x, end.y + 0.01, end.z);
              }
            }
          }
        });
        positions.needsUpdate = true;
      }
      footprint.geometry.setDrawRange(0, line);
      outline.needsUpdate = true;
      beamMaterial.opacity = 0.62 + Math.sin(time * 5) * 0.06;

      const fade = Math.exp(-step * 0.42);
      for (let row = 0; row < SCAN_ROWS; row++) {
        const z = ((row + 0.5) / SCAN_ROWS - 0.5) * DEPTH;
        const inRow = 1 - smoothstep(0.2, 0.32, Math.abs(z - aim.z));
        for (let column = 0; column < SCAN_COLUMNS; column++) {
          const i = row * SCAN_COLUMNS + column;
          let value = scanned[i] * fade;
          if (inRow > 0) {
            const across = Math.abs(((column + 0.5) / SCAN_COLUMNS - 0.5) * WIDTH - aim.x);
            value = Math.max(value, inRow * smoothstep(0.08, 0.2, across) * (1 - smoothstep(1.08, 1.2, across)));
          }
          scanned[i] = value;
          scanPixels[i * 4] = value * 255;
        }
      }
      scanTexture.needsUpdate = true;

      // Rain falls while the water is rising.
      storm = approach(storm, surge > 2 || goal - level > 0.02 ? 1 : 0, 2.4, delta);
      cloudMaterial.color.copy(clearSky).lerp(stormSky, storm);
      clouds.forEach(({ cloud, x, z }, i) => cloud.position.set(x + Math.sin(time * 0.12 + i * 2) * 0.5, 2.75 + Math.sin(time * 0.3 + i) * 0.05, z + storm * 0.7));
      rain.visible = storm > 0.02;
      rainMaterial.opacity = storm * 0.6;
      if (rain.visible) {
        const positions = rainShape.attributes.position as BufferAttribute;
        drops.forEach((drop, i) => {
          drop[1] -= step * 7;
          if (drop[1] < 0.2) drop[1] += 3.2;
          positions.setXYZ(i * 2, drop[0], drop[1], drop[2]);
          positions.setXYZ(i * 2 + 1, drop[0] + 0.02, drop[1] + 0.16, drop[2]);
        });
        positions.needsUpdate = true;
      }
    },
  };
};

export default createFlood;
