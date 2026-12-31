import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {
  approach,
  ball,
  box,
  breathe,
  choose,
  createGlow,
  createLights,
  cylinder,
  mix,
  Model,
  Paint,
  rock,
  Track,
  type Theme,
} from './kit';
import { addPerson, createCloth, createScreen, write } from './props';
import type { SceneFactory } from './stage';

// The same rooms, devices and numbers as in the OfficeVolt backend.
const FAN_WATTS = 60;
const LIGHT_WATTS = 15;
const ROOMS = [
  { name: 'Work Room 1', x: -1.85, z: -1.45, width: 3.5, depth: 2.7 },
  { name: 'Work Room 2', x: 1.85, z: -1.45, width: 3.5, depth: 2.7 },
  { name: 'Drawing Room', x: 0, z: 1.45, width: 7.2, depth: 2.7 },
];
const MAX_WATTS = ROOMS.length * (2 * FAN_WATTS + 3 * LIGHT_WATTS);
const WALL = 1.95;
const RAIL = 1.86;
const GAUGE = { x: 4.35, z: 2.1, height: 2.1, radius: 0.19 };
/** The devices that are on when the model starts. */
const STARTS_ON = new Set(['0-fan-0', '0-light-0', '0-light-1', '1-light-1', '1-fan-1', '1-light-2', '2-light-0', '2-light-1', '2-fan-0', '2-light-2']);

interface Device {
  kind: 'fan' | 'light';
  room: number;
  name: string;
  watts: number;
  isOn: boolean;
  /** Fades between 0, off, and 1. */
  power: number;
  target: Mesh;
  group: Group;
  apply: (device: Device, step: number) => void;
}

const createOffice: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.6, [-3.5, 9, 6.5]);
  root.add(lights.group);

  // ─── The building ─────────────────────────────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.6 });
  const wallCoat = paint.coat(['#2b4270', '#dfe9f8'], { roughness: 0.85 });
  const trim = paint.coat(['#4a6aa6', '#9db5da'], { roughness: 0.6 });
  const floorWood = paint.coat(['#5a4a58', '#d9b98d'], { roughness: 0.62 });
  const floorCarpet = paint.coat(['#24457a', '#8fb0de'], { roughness: 0.95 });
  const floorTile = paint.coat(['#33507f', '#c4d4ea'], { roughness: 0.4 });
  const plank = paint.coat(['#473a4a', '#c49f70']);
  const furniture = paint.coat(['#e8eefb', '#ffffff'], { roughness: 0.55 });
  const wood = paint.coat(['#b98552', '#c98f55'], { roughness: 0.6 });
  const fabric = paint.coat(['#3f74d6', '#4c86e8'], { roughness: 0.95 });
  const fabricSoft = paint.coat(['#7aa6f0', '#8db4f4'], { roughness: 0.95 });
  const dark = paint.coat(['#111c33', '#2b3a55'], { roughness: 0.4 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.3, metalness: 0.55 });
  const leaf = paint.coat(['#2fa37a', '#3fae6c'], { roughness: 0.9 });
  const pot = paint.coat(['#e8eefb', '#ffffff'], { roughness: 0.5 });
  const rug = paint.coat(['#2f5fb0', '#5f8fe0'], { roughness: 1 });

  const building = new Model();
  building.add(box(9.9, 0.36, 6.7, 0.17), slab, { at: [0.35, -0.23, 0] });
  building.add(box(7.4, 0.08, 5.8, 0.02), trim, { at: [0, -0.03, 0] });
  building.add(box(3.6, 0.04, 2.8, 0.005), floorCarpet, { at: [-1.83, 0.02, -1.45] });
  building.add(box(3.6, 0.04, 2.8, 0.005), floorTile, { at: [1.83, 0.02, -1.45] });
  building.add(box(7.26, 0.04, 2.8, 0.005), floorWood, { at: [0, 0.02, 1.42] });
  for (let z = 0.2; z < 2.8; z += 0.28) building.add(box(7.24, 0.004, 0.012, 0.001), plank, { at: [0, 0.042, z] });
  for (let i = 1; i < 6; i++) building.add(box(0.01, 0.004, 2.76, 0.001), trim, { at: [0.03 + i * 0.6, 0.042, -1.45] });
  // Two tall walls at the back. The front is open, like a doll's house.
  building.add(box(0.12, WALL, 5.8, 0.02), wallCoat, { at: [-3.68, WALL / 2, 0] });
  const window = { width: 1.9, height: 0.95, y: 1.16 };
  for (const x of [-1.85, 1.85]) {
    const side = (3.64 - window.width) / 2;
    building.add(box(3.76, window.y - window.height / 2, 0.12, 0.01), wallCoat, { at: [x, (window.y - window.height / 2) / 2, -2.88] });
    building.add(box(3.76, WALL - window.y - window.height / 2, 0.12, 0.01), wallCoat, { at: [x, (WALL + window.y + window.height / 2) / 2, -2.88] });
    for (const s of [-1, 1]) building.add(box(side + 0.06, window.height + 0.02, 0.12, 0.004), wallCoat, { at: [x + s * (window.width / 2 + side / 2), window.y, -2.88] });
    for (const s of [-1, 0, 1]) building.add(box(0.035, window.height, 0.05, 0.004), trim, { at: [x + s * (window.width / 2), window.y, -2.86] });
    building.add(box(window.width + 0.1, 0.04, 0.17, 0.008), trim, { at: [x, window.y - window.height / 2, -2.82] });
  }
  building.add(box(0.14, 0.05, 5.84, 0.01), trim, { at: [-3.68, WALL + 0.02, 0] });
  building.add(box(7.5, 0.05, 0.14, 0.01), trim, { at: [0, WALL + 0.02, -2.88] });
  await breathe();
  // Glass walls between the rooms.
  const frame = [
    { at: [-2.35, 0, 0], length: 2.55, isAcross: true },
    { at: [2.35, 0, 0], length: 2.55, isAcross: true },
    { at: [0, 0, -1.42], length: 2.8, isAcross: false },
  ];
  const glass = paint.coat(['#8fc2ff', '#9cc8f5'], { roughness: 0.05, metalness: 0.1, opacity: 0.13 });
  const panes = new Model();
  for (const { at: [x, , z], length, isAcross } of frame) {
    const long = (size: number, y: number, height: number) =>
      building.add(isAcross ? box(size, height, 0.05, 0.008) : box(0.05, height, size, 0.008), trim, { at: [x, y, z] });
    long(length, 0.07, 0.07);
    long(length, 1.5, 0.05);
    for (const t of [-0.5, 0, 0.5]) {
      building.add(box(0.045, 1.5, 0.045, 0.008), trim, { at: [x + (isAcross ? t * length : 0), 0.76, z + (isAcross ? 0 : t * length)] });
    }
    panes.add(isAcross ? box(length, 1.4, 0.015, 0.002) : box(0.015, 1.4, length, 0.002), glass, { at: [x, 0.79, z] });
  }
  // Ceiling rails that carry the devices.
  building.add(box(7.3, 0.05, 0.07, 0.012), metal, { at: [0, RAIL, -1.45] });
  building.add(box(7.3, 0.05, 0.07, 0.012), metal, { at: [0, RAIL, 1.45] });
  for (const z of [-1.45, 1.45]) building.add(cylinder(0.028, 0.028, RAIL, 12), metal, { at: [3.6, RAIL / 2, z] });

  await breathe();
  // ─── Furniture ────────────────────────────────────────────────────────────
  const plant = (x: number, z: number, size = 1) => {
    building.add(cylinder(0.11 * size, 0.08 * size, 0.2 * size, 18), pot, { at: [x, 0.14 * size, z] });
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4;
      building.add(rock(0.1 * size, 1), leaf, {
        at: [x + Math.cos(angle) * 0.075 * size, (0.33 + (i % 3) * 0.09) * size, z + Math.sin(angle) * 0.075 * size],
        scale: [0.8, 1.25, 0.8],
      });
    }
  };
  const chair = (x: number, z: number, angle: number, coat: MeshStandardMaterial) => {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    building.add(box(0.24, 0.05, 0.24, 0.022), coat, { at: [x, 0.27, z], turn: [0, angle, 0] });
    building.add(box(0.24, 0.27, 0.045, 0.02), coat, { at: [x + sin * 0.115, 0.42, z + cos * 0.115], turn: [0.1 * cos, angle, 0] });
    building.add(cylinder(0.016, 0.016, 0.2, 8), metal, { at: [x, 0.15, z] });
    building.add(cylinder(0.1, 0.11, 0.02, 16), metal, { at: [x, 0.055, z] });
  };
  const screens = new Model();
  const screenCoat = paint.coat(['#10203d', '#23385c'], { glow: ['#4aa3ff', '#58a6ff'], glowPower: [1.5, 0.7], roughness: 0.3 });
  const desk = (x: number, z: number) => {
    building.add(box(1.12, 0.04, 0.5, 0.014), wood, { at: [x, 0.44, z] });
    for (const dx of [-0.5, 0.5]) building.add(box(0.035, 0.4, 0.44, 0.008), furniture, { at: [x + dx, 0.24, z] });
    for (const dx of [-0.24, 0.28]) {
      building.add(box(0.4, 0.25, 0.022, 0.01), dark, { at: [x + dx, 0.65, z - 0.14] });
      screens.add(new PlaneGeometry(0.37, 0.215), screenCoat, { at: [x + dx, 0.652, z - 0.127] });
      building.add(box(0.03, 0.1, 0.02, 0.004), metal, { at: [x + dx, 0.5, z - 0.15] });
      building.add(box(0.3, 0.012, 0.09, 0.004), dark, { at: [x + dx, 0.466, z + 0.08] });
    }
    chair(x - 0.22, z + 0.42, 0.15, fabric);
    chair(x + 0.3, z + 0.44, -0.2, fabric);
  };
  desk(-2.75, -2.15);
  desk(-1, -2.15);
  desk(-2.75, -0.95);
  desk(-1, -0.95);

  await breathe();
  building.add(box(1.9, 0.05, 0.8, 0.022), wood, { at: [1.85, 0.46, -1.4] });
  for (const dx of [-0.6, 0.6]) building.add(box(0.07, 0.42, 0.5, 0.015), dark, { at: [1.85 + dx, 0.24, -1.4] });
  for (const dx of [-0.6, 0, 0.6]) {
    chair(1.85 + dx, -0.78, 0, fabricSoft);
    chair(1.85 + dx, -2.02, Math.PI, fabricSoft);
    building.add(box(0.2, 0.012, 0.14, 0.004), dark, { at: [1.85 + dx, 0.492, -1.22 - (dx === 0 ? 0.3 : 0)] });
  }
  plant(3.3, -2.45, 1.25);
  plant(0.3, -2.5, 1.1);

  building.add(cylinder(1.02, 1.02, 0.014, 48), rug, { at: [-1.75, 0.048, 1.5] });
  building.add(box(1.75, 0.2, 0.62, 0.07), fabric, { at: [-1.75, 0.22, 0.62] });
  building.add(box(1.75, 0.34, 0.18, 0.07), fabric, { at: [-1.75, 0.42, 0.36] });
  for (const dx of [-0.86, 0.86]) building.add(box(0.17, 0.3, 0.62, 0.06), fabric, { at: [-1.75 + dx, 0.3, 0.62] });
  for (const dx of [-0.4, 0.4]) building.add(box(0.74, 0.1, 0.5, 0.045), fabricSoft, { at: [-1.75 + dx, 0.36, 0.68] });
  building.add(cylinder(0.36, 0.36, 0.035, 36), wood, { at: [-1.75, 0.27, 1.55] });
  building.add(cylinder(0.05, 0.16, 0.22, 18), dark, { at: [-1.75, 0.15, 1.55] });
  building.add(box(0.6, 0.2, 0.6, 0.07), fabricSoft, { at: [-3.05, 0.22, 1.55] });
  building.add(box(0.17, 0.34, 0.6, 0.06), fabricSoft, { at: [-3.3, 0.38, 1.55] });
  await breathe();
  // Reception desk and shelves.
  building.add(box(1.5, 0.56, 0.4, 0.05), furniture, { at: [1.6, 0.32, 1.35] });
  building.add(box(1.62, 0.05, 0.5, 0.02), wood, { at: [1.6, 0.62, 1.35] });
  building.add(box(0.4, 0.25, 0.022, 0.01), dark, { at: [1.75, 0.8, 1.3], turn: [0, Math.PI, 0] });
  screens.add(new PlaneGeometry(0.37, 0.215), screenCoat, { at: [1.75, 0.8, 1.287], turn: [0, Math.PI, 0] });
  chair(1.6, 0.82, Math.PI, fabric);
  plant(3.25, 0.45, 1.3);
  plant(-3.3, 2.5, 1.1);
  // A television on the left wall.
  building.add(box(0.035, 0.52, 0.95, 0.012), dark, { at: [-3.6, 1.12, 1.55] });
  screens.add(new PlaneGeometry(0.9, 0.47), screenCoat, { at: [-3.578, 1.12, 1.55], turn: [0, Math.PI / 2, 0] });
  await breathe();
  root.add(building.build(), panes.build({ cast: false, receive: false }), screens.build({ cast: false, receive: false }));

  // A bookshelf, pictures and a whiteboard.
  const decor = new Model();
  const books = paint.coat(['#dfe7f8', '#ffffff'], { vertexColors: true, roughness: 0.8 });
  decor.add(box(0.28, 1.2, 1, 0.012), wood, { at: [-3.46, 0.64, 0.4] });
  for (let row = 0; row < 3; row++) {
    decor.add(box(0.02, 0.31, 0.9, 0.004), dark, { at: [-3.315, 0.29 + row * 0.37, 0.4] });
    for (let i = 0; i < 9; i++) {
      const tall = 0.18 + ((i * 5 + row * 3) % 4) * 0.025;
      decor.add(box(0.05, tall, 0.065, 0.005), books, { at: [-3.285, 0.14 + row * 0.37 + tall / 2, 0.06 + i * 0.083], tint: ['#e4574f', '#4a90d9', '#f2b134', '#5fb56a', '#f4f1e8', '#b06fc4'][(i + row * 2) % 6] });
    }
  }
  for (const [z, tint] of [[-2.25, '#f2b134'], [-1.6, '#5fb5a0'], [-0.95, '#e4775f']] as const) {
    decor.add(box(0.03, 0.42, 0.5, 0.008), dark, { at: [-3.6, 1.2, z] });
    decor.add(box(0.034, 0.34, 0.42, 0.004), books, { at: [-3.598, 1.2, z], tint });
    decor.add(cylinder(0.09, 0.09, 0.036, 24), books, { at: [-3.596, 1.23, z + 0.05], turn: [0, 0, Math.PI / 2], tint: '#fff7e6' });
  }
  for (const [x, z] of [[-3.05, -1.98], [-0.72, -1.98], [-3.05, -0.78]]) decor.add(cylinder(0.03, 0.026, 0.07, 14), pot, { at: [x + 0.08, 0.5, z - 0.05] });
  root.add(decor.build());
  // The people go home when the office closes.
  const cloth = createCloth(paint);
  const staff = new Model();
  addPerson(staff, cloth, { shirt: '#e8773a', trousers: '#33415e' }, { at: [-2.97, 0.05, -1.68], turn: Math.PI, size: 0.6, isSitting: true, reach: 0.8 });
  addPerson(staff, cloth, { shirt: '#36a585', trousers: '#33415e' }, { at: [-0.7, 0.05, -1.66], turn: Math.PI, size: 0.6, isSitting: true, reach: 0.8 });
  addPerson(staff, cloth, { shirt: '#c9496f', trousers: '#2b3350' }, { at: [-1.22, 0.05, -0.48], turn: Math.PI, size: 0.6, isSitting: true, reach: 0.8 });
  addPerson(staff, cloth, { shirt: '#f0b43a', trousers: '#33415e' }, { at: [1.25, 0.05, -2.02], size: 0.6, isSitting: true, reach: 0.6 });
  addPerson(staff, cloth, { shirt: '#5b7be0', trousers: '#2b3350' }, { at: [2.45, 0.05, -0.78], turn: Math.PI, size: 0.6, isSitting: true, reach: 0.6 });
  addPerson(staff, cloth, { shirt: '#e9edf6', trousers: '#33415e' }, { at: [1.6, 0.05, 0.78], size: 0.66 });
  addPerson(staff, cloth, { shirt: '#8a63cf', trousers: '#33415e' }, { at: [-1.35, 0.24, 0.66], size: 0.58, isSitting: true });
  const people = staff.build();
  root.add(people);
  // The clock over the television wall knows when that is.
  const wallClock = createScreen(0.62, 0.26, 240);
  wallClock.mesh.position.set(-3.6, 1.6, 1.55);
  wallClock.mesh.rotation.y = Math.PI / 2;
  root.add(wallClock.mesh);
  const showTime = (text: string, color: string) =>
    wallClock.draw((ink, w, h) => {
      ink.fillStyle = '#0a1428';
      ink.fillRect(0, 0, w, h);
      write(ink, text, w / 2, h * 0.55, h * 0.62, color, { align: 'center' });
    });

  // The sky behind the windows.
  const skyMaterial = new MeshBasicMaterial({ toneMapped: false });
  for (const x of [-1.85, 1.85]) {
    const sky = new Mesh(new PlaneGeometry(window.width, window.height), skyMaterial);
    sky.position.set(x, window.y, -2.9);
    root.add(sky);
  }

  await breathe();
  // ─── Devices ──────────────────────────────────────────────────────────────
  const shade = paint.coat(['#f3f7ff', '#ffffff'], { roughness: 0.4 });
  const shadeModel = new Model()
    .add(cylinder(0.035, 0.15, 0.13, 28), shade, { at: [0, 0.065, 0] })
    .add(cylinder(0.02, 0.035, 0.04, 14), metal, { at: [0, 0.145, 0] })
    .add(cylinder(0.006, 0.006, 0.42, 6), metal, { at: [0, 0.36, 0] });

  const coneTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const fade = ctx.createLinearGradient(0, 0, 0, 128);
    fade.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
    fade.addColorStop(0.4, 'rgba(255, 255, 255, 0.24)');
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 4, 128);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  })();
  const poolTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    fade.addColorStop(0.5, 'rgba(255, 255, 255, 0.4)');
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  })();
  const additive = { transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false } as const;
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const devices: Device[] = [];

  const addLight = (room: number, index: number, x: number, z: number) => {
    const group = new Group();
    group.position.set(x, RAIL - 0.57, z);
    const bulbMaterial = new MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffcf70', roughness: 0.3 });
    const bulb = new Mesh(ball(0.062, 18), bulbMaterial);
    bulb.position.y = 0.02;
    const glow = createGlow('#ffb84d', 1.15, 0);
    glow.position.y = 0.01;
    const reach = RAIL - 0.57 - 0.05;
    const coneMaterial = new MeshBasicMaterial({ map: coneTexture, color: '#ffb547', side: DoubleSide, ...additive });
    const cone = new Mesh(new CylinderGeometry(0.13, 0.72, reach, 40, 1, true), coneMaterial);
    cone.position.y = -reach / 2 + 0.01;
    cone.renderOrder = 5;
    const poolMaterial = new MeshBasicMaterial({ map: poolTexture, color: '#ffab3d', ...additive });
    const pool = new Mesh(new PlaneGeometry(2.1, 2.1), poolMaterial);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -reach + 0.012;
    pool.renderOrder = 4;
    const target = new Mesh(box(0.42, 0.62, 0.42), hitMaterial);
    target.position.y = 0.12;
    group.add(shadeModel.build({ receive: false }), bulb, glow, cone, pool, target);
    root.add(group);
    devices.push({
      kind: 'light',
      room,
      name: `Light ${index + 1}`,
      watts: LIGHT_WATTS,
      isOn: false,
      power: 0,
      target,
      group,
      apply: ({ power }) => {
        const strength = power * mix(choose(paint.theme, [0.75, 0.42]), 1, night);
        bulbMaterial.emissiveIntensity = power * 3.4;
        glow.material.opacity = strength;
        coneMaterial.opacity = strength * 0.42;
        poolMaterial.opacity = strength * 0.62;
        cone.visible = pool.visible = glow.visible = power > 0.01;
      },
    });
  };

  const blade = paint.coat(['#e8eefb', '#7f97bd'], { roughness: 0.45 });
  const addFan = (room: number, index: number, x: number, z: number, radius: number) => {
    const group = new Group();
    group.position.set(x, RAIL - 0.3, z);
    const still = new Model()
      .add(cylinder(0.014, 0.014, 0.27, 8), metal, { at: [0, 0.16, 0] })
      .add(cylinder(0.05, 0.03, 0.04, 16), metal, { at: [0, 0.27, 0] });
    const rotor = new Model()
      .add(cylinder(0.085, 0.085, 0.05, 28), metal)
      .add(cylinder(0.05, 0.075, 0.035, 28), blade, { at: [0, -0.035, 0] });
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const middle = 0.07 + (radius - 0.05) / 2;
      rotor.add(box(radius - 0.05, 0.012, 0.115, 0.005), blade, {
        at: [Math.cos(angle) * middle, 0, -Math.sin(angle) * middle],
        turn: [0.16, angle, 0],
      });
    }
    const spinner = rotor.build({ receive: false });
    const blur = new Mesh(new RingGeometry(0.09, radius, 48), new MeshBasicMaterial({ color: '#cfe2ff', side: DoubleSide, transparent: true, depthWrite: false }));
    blur.rotation.x = -Math.PI / 2;
    blur.renderOrder = 3;
    const target = new Mesh(box(radius * 2, 0.4, radius * 1.5), hitMaterial);
    target.position.y = 0.08;
    group.add(still.build({ receive: false }), spinner, blur, target);
    root.add(group);
    devices.push({
      kind: 'fan',
      room,
      name: `Fan ${index + 1}`,
      watts: FAN_WATTS,
      isOn: false,
      power: 0,
      target,
      group,
      apply: ({ power }, step) => {
        spinner.rotation.y += step * power * 15;
        blur.material.opacity = power * 0.17;
        blur.visible = power > 0.02;
      },
    });
  };

  for (const [index, room] of ROOMS.entries()) {
    await breathe();
    const isWide = room.width > 5;
    const [far, half] = isWide ? [2.75, 1.38] : [1.45, 0.74];
    [-far, 0, far].forEach((dx, i) => addLight(index, i, room.x + dx, room.z));
    [-half, half].forEach((dx, i) => addFan(index, i, room.x + dx, room.z, isWide ? 0.6 : 0.46));
  }
  /** These switch on one after another while the model builds itself up. */
  const opening = devices.filter(({ room, kind, name }) => STARTS_ON.has(`${room}-${kind}-${Number(name.split(' ')[1]) - 1}`));

  await breathe();
  // One real light per room, as strong as the lamps that are on.
  const roomLights = ROOMS.map((room) => {
    const light = new PointLight('#ffc070', 0, 5.5, 1.6);
    light.position.set(room.x, 1.45, room.z + 0.1);
    root.add(light);
    return light;
  });
  // A red outline for rooms that waste power at night.
  const alarms = ROOMS.map((room) => {
    const material = new MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const outline = new Model();
    const [w, d] = [room.width - 0.1, room.depth - 0.08];
    for (const s of [-1, 1]) {
      outline.add(box(w, 0.012, 0.045, 0.004), material, { at: [room.x, 0.055, room.z + (s * d) / 2] });
      outline.add(box(0.045, 0.012, d, 0.004), material, { at: [room.x + (s * w) / 2, 0.055, room.z] });
    }
    root.add(outline.build({ cast: false, receive: false }));
    return material;
  });
  const roomLabels = ROOMS.map((room) => addLabel(room.name, new Vector3(room.x, 2.12, room.z), 'showcase-label--room'));

  await breathe();
  // ─── The power gauge ──────────────────────────────────────────────────────
  const gauge = new Model();
  gauge.add(cylinder(0.34, 0.38, 0.12, 36), dark, { at: [GAUGE.x, 0.02, GAUGE.z] });
  gauge.add(cylinder(0.25, 0.25, 0.07, 36), metal, { at: [GAUGE.x, 0.1, GAUGE.z] });
  gauge.add(cylinder(0.25, 0.25, 0.07, 36), metal, { at: [GAUGE.x, 0.16 + GAUGE.height, GAUGE.z] });
  for (let i = 0; i <= 5; i++) gauge.add(box(i % 5 === 0 ? 0.13 : 0.08, 0.012, 0.012, 0.003), metal, { at: [GAUGE.x + 0.27, 0.16 + (i / 5) * (GAUGE.height - 0.05), GAUGE.z] });
  root.add(gauge.build());
  const tube = new Mesh(new CylinderGeometry(GAUGE.radius + 0.03, GAUGE.radius + 0.03, GAUGE.height, 40, 1, true), paint.coat(['#a9d0ff', '#8fbdf0'], { roughness: 0.04, metalness: 0.2, opacity: 0.2 }));
  tube.position.set(GAUGE.x, 0.13 + GAUGE.height / 2, GAUGE.z);
  tube.renderOrder = 6;
  const liquidMaterial = new MeshStandardMaterial({ roughness: 0.25, emissiveIntensity: 1.25 });
  const liquid = new Mesh(new CylinderGeometry(GAUGE.radius, GAUGE.radius, 1, 40).translate(0, 0.5, 0), liquidMaterial);
  liquid.position.set(GAUGE.x, 0.14, GAUGE.z);
  const liquidGlow = createGlow('#ffb52e', 1.6, 0.7);
  root.add(tube, liquid, liquidGlow);
  const gaugeLabel = addLabel('0 W', new Vector3(GAUGE.x, 0.5 + GAUGE.height, GAUGE.z), 'showcase-label--meter');

  // Power runs from every room to the gauge.
  const cable = paint.coat(['#4f8fff', '#5b9bff'], { glow: ['#2f6fe8', '#5b9bff'], glowPower: [0.8, 0.3] });
  const cables = new Model();
  const flows = ROOMS.map((room, index) => {
    const exit = 3.98 + index * 0.09;
    const start = room.z < 0 ? -2.98 : 2.98;
    const from = new Vector3(room.x, 0, start);
    const points = [from, new Vector3(exit, 0, start), new Vector3(exit, 0, GAUGE.z)];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const middle = a.clone().add(b).multiplyScalar(0.5);
      const length = a.distanceTo(b);
      const isAcross = a.z === b.z;
      cables.add(isAcross ? box(length, 0.022, 0.03, 0.008) : box(0.03, 0.022, length, 0.008), cable, { at: [middle.x, -0.035 + index * 0.002, middle.z] });
    }
    const track = new Track(points);
    const pulses = Array.from({ length: 5 }, () => {
      const pulse = createGlow('#ffd27a', 0.34, 1);
      root.add(pulse);
      return pulse;
    });
    return { track, pulses };
  });
  root.add(cables.build({ cast: false }));

  await breathe();
  // ─── State ────────────────────────────────────────────────────────────────
  let isAfterHours = false;
  let night = 0;
  let watts = 0;
  let shownWatts = -1;
  let hovered: Device | null = null;
  let quietUntil = 7;
  let clock = 0;
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');
  const daySky = new Color();
  const nightSky = new Color('#0b1a3a');
  const calm = new Color('#ffb52e');
  const high = new Color('#ff4d3d');

  const roomDevices = (room: number) => devices.filter((device) => device.room === room);
  const say = () => {
    const on = devices.filter((device) => device.isOn);
    const total = on.reduce((sum, device) => sum + device.watts, 0);
    const wasteful = ROOMS.map((room, i) => ({ room, count: roomDevices(i).filter((device) => device.isOn).length })).filter(({ count }) => count > 0);
    const base = { lead: `${total} W`, meter: total / MAX_WATTS, active: isAfterHours ? ['night'] : [], isNight: isAfterHours };
    if (isAfterHours && wasteful.length > 0) {
      const [{ room, count }] = [...wasteful].sort((a, b) => b.count - a.count);
      report({ ...base, tone: 'alert', text: `${room.name}: ${count} device${count === 1 ? ' is' : 's are'} on outside office hours` });
    } else if (isAfterHours) {
      report({ ...base, tone: 'calm', text: 'Everything is off. The alerts have cleared' });
    } else {
      report({ ...base, tone: 'calm', text: `${on.length} of ${devices.length} devices are on` });
    }
    ROOMS.forEach((_, i) => {
      const count = roomDevices(i).filter((device) => device.isOn).length;
      roomLabels[i].element.dataset.tone = isAfterHours && count > 0 ? 'alert' : 'calm';
    });
  };

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
    daySky.set(choose(next, ['#2a4f94', '#8fcbf7']));
  };
  setTheme(theme);
  showTime('11:30', '#6fd3ff');
  say();

  const byTarget = new Map<Object3D, Device>(devices.map((device) => [device.target, device]));

  return {
    root,
    view: { center: new Vector3(0.42, 0.5, 0.05), width: 11.3, height: 7.7, azimuth: 0.5, polar: 0.92 },
    targets: devices.map((device) => device.target),
    setTheme,
    hover: (hit) => {
      hovered = hit ? (byTarget.get(hit.object) ?? null) : null;
      tip.element.classList.toggle('is-shown', hovered !== null);
      if (!hovered) return;
      tip.position.copy(hovered.group.position).setY(RAIL + 0.12);
      tip.element.textContent = `${hovered.name} · ${hovered.isOn ? `${hovered.watts} W` : 'off'}`;
    },
    press: (hit) => {
      const device = hit && byTarget.get(hit.object);
      if (!device) return;
      device.isOn = !device.isOn;
      quietUntil = clock + 25;
      say();
    },
    command: (name) => {
      quietUntil = clock + 25;
      if (name === 'night') {
        isAfterHours = !isAfterHours;
        showTime(isAfterHours ? '21:00' : '11:30', isAfterHours ? '#ff8b97' : '#6fd3ff');
      }
      if (name === 'on' || name === 'off') devices.forEach((device) => (device.isOn = name === 'on'));
      say();
    },
    update: ({ time, delta, step, intro }) => {
      clock = time;
      while (opening.length > 0 && intro > 1 - opening.length / 14) {
        opening.shift()!.isOn = true;
        say();
      }
      // Like the real backend, the office switches something by itself now and then.
      if (time > quietUntil && !isAfterHours) {
        quietUntil = time + 6;
        const device = devices[Math.floor(Math.random() * devices.length)];
        device.isOn = !device.isOn;
        say();
      }

      night = approach(night, isAfterHours ? 1 : 0, 3, delta);
      lights.setPower(mix(1, choose(paint.theme, [0.4, 0.17]), night));
      skyMaterial.color.copy(daySky).lerp(nightSky, night);
      people.visible = night < 0.5;
      people.scale.y = Math.max(0.01, 1 - night * 2);

      let total = 0;
      for (const device of devices) {
        device.power = approach(device.power, device.isOn ? 1 : 0, device.kind === 'fan' ? 1.7 : 9, delta);
        device.apply(device, step);
        if (device.isOn) total += device.watts;
        const scale = approach(device.group.scale.x, device === hovered ? 1.12 : 1, 12, delta);
        device.group.scale.setScalar(scale);
      }
      ROOMS.forEach((_, i) => {
        const lamps = roomDevices(i).filter((device) => device.kind === 'light');
        const strength = lamps.reduce((sum, lamp) => sum + lamp.power, 0) / lamps.length;
        roomLights[i].intensity = strength * mix(choose(paint.theme, [5.2, 1.2]), 6.5, night);
        const isWasting = isAfterHours && roomDevices(i).some((device) => device.isOn);
        alarms[i].opacity = approach(alarms[i].opacity, isWasting ? 0.55 + Math.sin(time * 5) * 0.4 : 0, 9, delta);
      });

      // The gauge.
      watts = delta === 0 ? total : approach(watts, total, 4.5, delta);
      const share = watts / MAX_WATTS;
      liquid.scale.y = Math.max(0.01, share * (GAUGE.height - 0.05));
      liquidMaterial.color.copy(calm).lerp(high, share);
      liquidMaterial.emissive.copy(liquidMaterial.color);
      liquidGlow.material.color.copy(liquidMaterial.color);
      liquidGlow.position.set(GAUGE.x, 0.14 + liquid.scale.y, GAUGE.z);
      liquidGlow.material.opacity = 0.25 + share * 0.75;
      const rounded = Math.round(watts);
      if (rounded !== shownWatts) {
        shownWatts = rounded;
        gaugeLabel.element.textContent = `${rounded} W`;
      }
      flows.forEach(({ track, pulses }, i) => {
        const power = roomDevices(i).reduce((sum, device) => sum + device.power * device.watts, 0) / (MAX_WATTS / ROOMS.length);
        pulses.forEach((pulse, k) => {
          pulse.visible = power > 0.02 && k < Math.ceil(power * pulses.length);
          track.at(((time * 0.32 + k / pulses.length + i * 0.13) % 1) * track.length, pulse.position);
          pulse.position.y = 0;
          pulse.scale.setScalar(0.24 + power * 0.16);
        });
      });
    },
  };
};

export default createOffice;
