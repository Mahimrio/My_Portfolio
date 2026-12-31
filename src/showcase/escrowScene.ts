import {
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, ball, box, breathe, createGlow, createLights, cylinder, gable, mix, Model, Paint, smoothstep, Track, type Theme } from './kit';
import { addBush, addPerson, addTree, createCloth, createScreen, createSpark, write } from './props';
import type { SceneFactory } from './stage';

/** The guarantors. Their stakes add up to the ৳50,000 in the vault. */
const SHOPS = [
  { name: 'Shop 1', stake: '৳15,000', x: -3.85, sign: '#c26a08', awning: ['#e08a1e', '#f59e0b'], wall: ['#7d6a5c', '#f3dcc0'], shirt: '#2f6fd0', approved: true },
  { name: 'Shop 2', stake: '৳20,000', x: -2.1, sign: '#0f766e', awning: ['#159a8c', '#14b8a6'], wall: ['#4f7488', '#d5ebec'], shirt: '#e0a030', approved: true },
  { name: 'Shop 3', stake: '৳15,000', x: -0.35, sign: '#b3173c', awning: ['#d8345c', '#f43f5e'], wall: ['#75618c', '#f3d9e2'], shirt: '#35a37c', approved: false },
] as const;
const GOODS = ['#e4574f', '#f2b134', '#4a90d9', '#5fb56a', '#f4f1e8', '#b06fc4', '#ef8354'];
const SHOP_Z = -1.95;
const VAULT = { x: 0.5, z: 0.95 };
const DEPOT = { x: 3.05, z: -1.45 };
const ROAD_Z = 2.95;
/** Seconds the truck needs from the supplier to the shops. */
const DRIVE_TIME = 4.2;

const createEscrow: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.8, [-4.5, 9, 6.5]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.62 });
  const paving = paint.coat(['#2a4274', '#e6dccb'], { roughness: 0.88 });
  const joint = paint.coat(['#1d315c', '#cdbfa8'], { roughness: 0.95 });
  const lawn = paint.coat(['#1f6b5a', '#86c97c'], { roughness: 0.95 });
  const asphalt = paint.coat(['#131f38', '#7f8ba3'], { roughness: 0.95 });
  const mark = paint.coat(['#c5d5f2', '#ffffff'], { roughness: 0.8 });
  const kerb = paint.coat(['#7388b4', '#f4f1ea'], { roughness: 0.8 });
  const concrete = paint.coat(['#8ba3cb', '#eceff5'], { roughness: 0.65 });
  const wood = paint.coat(['#a67547', '#c48d55'], { roughness: 0.68 });
  const dark = paint.coat(['#15223d', '#2c3a56'], { roughness: 0.42, metalness: 0.2 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.62 });
  const steel = paint.coat(['#5d76a6', '#8fa3c4'], { roughness: 0.34, metalness: 0.6 });
  const gold = paint.coat(['#ffc43d', '#f5b21e'], { roughness: 0.25, metalness: 0.7, glow: ['#c47a00', '#b86f00'], glowPower: [0.55, 0.3] });
  const crate = paint.coat(['#c28a49', '#d8a25f'], { roughness: 0.8 });
  const leaf = paint.coat(['#2f9a78', '#4db36b'], { roughness: 0.92 });
  const trunk = paint.coat(['#6b4c33', '#8a6242'], { roughness: 0.9 });
  const lampGlass = paint.coat(['#ffd98f', '#fff6df'], { glow: ['#ffbe55', '#000000'], glowPower: [2.6, 0] });
  const wares = paint.coat(['#dfe7f8', '#ffffff'], { vertexColors: true, roughness: 0.7 });
  const cloth = createCloth(paint);

  // ─── The market square ────────────────────────────────────────────────────
  const base = new Model();
  base.add(box(10.6, 0.44, 7.7, 0.2), slab, { at: [0, -0.24, 0] });
  base.add(box(10.1, 0.06, 7.2, 0.03), lawn, { at: [0, 0, 0] });
  base.add(box(9.7, 0.05, 5.3, 0.02), paving, { at: [0, 0.03, -0.85] });
  for (let x = -4.4; x <= 4.5; x += 0.8) base.add(box(0.018, 0.004, 5.24, 0.001), joint, { at: [x, 0.057, -0.85] });
  for (let z = -3.1; z <= 1.6; z += 0.8) base.add(box(9.64, 0.004, 0.018, 0.001), joint, { at: [0, 0.057, z] });
  base.add(box(10.1, 0.05, 1.12, 0.01), asphalt, { at: [0, 0.03, ROAD_Z] });
  for (const z of [ROAD_Z - 0.6, ROAD_Z + 0.6]) base.add(box(10.1, 0.09, 0.09, 0.02), kerb, { at: [0, 0.05, z] });
  for (let x = -4.6; x <= 4.7; x += 0.92) base.add(box(0.46, 0.006, 0.05, 0.001), mark, { at: [x, 0.058, ROAD_Z] });
  base.add(box(1.5, 0.052, 1.9, 0.01), asphalt, { at: [DEPOT.x, 0.034, 1.45] });
  await breathe();
  for (const [x, z, size] of [[-4.75, 1.55, 0.95], [0.95, -3, 1.15], [4.75, 1.4, 0.9], [-4.8, 0.2, 0.75]]) addTree(base, trunk, leaf, x, z, size);
  for (const [x, z] of [[-1.5, 1.95], [-3.4, 1.95], [1.9, 1.95]]) addBush(base, leaf, x, z, 1);
  for (const x of [-4.1, -0.95]) {
    base.add(cylinder(0.025, 0.04, 1.35, 10), dark, { at: [x, 0.72, 2.12] });
    base.add(ball(0.09, 14), lampGlass, { at: [x, 1.44, 2.12] });
  }
  addPerson(base, cloth, { shirt: '#d9476a', trousers: '#7a2d4b' }, { at: [-2.5, 0.055, 0.5], turn: -1.2, size: 0.62 });
  addPerson(base, cloth, { shirt: '#e9edf6' }, { at: [-2.86, 0.055, 0.35], turn: 1.4, size: 0.64 });
  await breathe();

  // ─── The three shops, open to the square ──────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const shops = SHOPS.map((spec, index) => {
    const group = new Group();
    group.position.set(spec.x, 0.055, SHOP_Z);
    const wall = paint.coat(spec.wall, { roughness: 0.85 });
    const inside = paint.coat(['#c98f45', '#ffe9c4'], { glow: ['#ffab40', '#ffcf80'], glowPower: [0.35, 0.08], roughness: 0.9 });
    const awning = paint.coat(spec.awning, { roughness: 0.7 });
    const store = new Model();
    store.add(box(1.62, 0.07, 1.5, 0.02), concrete, { at: [0, 0.035, 0.05] });
    store.add(box(1.5, 1.35, 0.08, 0.015), wall, { at: [0, 0.74, -0.6] });
    store.add(box(1.34, 1.1, 0.02, 0.004), inside, { at: [0, 0.65, -0.55] });
    for (const side of [-1, 1]) store.add(box(0.08, 1.35, 1.12, 0.015), wall, { at: [side * 0.71, 0.74, -0.08] });
    store.add(box(1.58, 0.08, 1.24, 0.02), wall, { at: [0, 1.45, -0.08] });
    store.add(box(1.64, 0.1, 0.06, 0.015), concrete, { at: [0, 1.5, -0.67] });
    // Two shelves full of goods, always the same ones.
    for (let row = 0; row < 3; row++) {
      const y = 0.42 + row * 0.27;
      store.add(box(1.32, 0.025, 0.2, 0.005), wood, { at: [0, y, -0.44] });
      for (let i = 0; i < 8; i++) {
        const tint = GOODS[(i * 3 + row * 2 + index) % GOODS.length];
        const height = 0.11 + ((i * 7 + row * 5) % 4) * 0.022;
        const at = [-0.56 + i * 0.16, y + 0.013 + height / 2, -0.43] as const;
        if ((i + row) % 3 === 0) store.add(cylinder(0.05, 0.05, height, 12), wares, { at, tint });
        else store.add(box(0.12, height, 0.11, 0.01), wares, { at, tint });
      }
    }
    // The counter, with baskets of fruit.
    store.add(box(1.0, 0.42, 0.26, 0.02), wood, { at: [-0.17, 0.28, 0.42] });
    store.add(box(1.08, 0.03, 0.34, 0.01), concrete, { at: [-0.17, 0.505, 0.42] });
    for (let b = 0; b < 2; b++) {
      store.add(cylinder(0.12, 0.09, 0.07, 14), crate, { at: [-0.45 + b * 0.32, 0.555, 0.42] });
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.05;
        store.add(ball(0.042, 8), wares, { at: [-0.45 + b * 0.32 + Math.cos(angle) * 0.06, 0.605 + (i % 2) * 0.02, 0.42 + Math.sin(angle) * 0.06], tint: b ? '#f08c2e' : '#d8433f' });
      }
    }
    // A striped awning that hangs over the front.
    for (let i = 0; i < 8; i++) {
      const x = -0.7 + i * 0.2;
      const coat = i % 2 ? mark : awning;
      store.add(box(0.2, 0.025, 0.46, 0.006), coat, { at: [x, 1.32, 0.68], turn: [0.4, 0, 0] });
      store.add(cylinder(0.1, 0.1, 0.024, 14), coat, { at: [x, 1.2, 0.895], turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.75] });
    }
    for (const side of [-1, 1]) store.add(cylinder(0.014, 0.014, 0.6, 6), metal, { at: [side * 0.74, 1.02, 0.66], turn: [1.1, 0, 0] });
    addPerson(store, cloth, { shirt: spec.shirt }, { at: [0.02, 0.07, 0.12], size: 0.82, reach: 0.4 });
    group.add(store.build());

    const sign = createScreen(1.36, 0.26, 260);
    sign.mesh.position.set(0, 1.6, 0.56);
    sign.mesh.rotation.x = -0.12;
    group.add(sign.mesh);
    const board = new Model().add(box(1.44, 0.32, 0.05, 0.015), dark, { at: [0, 1.6, 0.53], turn: [-0.12, 0, 0] }).build({ receive: false });

    const bulbMaterial = new MeshBasicMaterial({ toneMapped: false });
    const bulb = new Mesh(ball(0.075, 16), bulbMaterial);
    bulb.position.set(0, 1.86, 0.5);
    const glow = createGlow('#2ee6b6', 0.8, 0.8);
    glow.position.copy(bulb.position);
    // Fresh stock that the truck brings.
    const stock = new Model()
      .add(box(0.3, 0.26, 0.3, 0.015), crate, { at: [0.6, 0.2, 0.62] })
      .add(box(0.25, 0.22, 0.25, 0.015), crate, { at: [0.6, 0.44, 0.6], turn: [0, 0.3, 0] })
      .add(box(0.24, 0.2, 0.24, 0.015), crate, { at: [0.33, 0.17, 0.82], turn: [0, -0.2, 0] })
      .build();
    const target = new Mesh(box(1.7, 2, 1.9), hitMaterial);
    target.position.set(0, 1, 0.15);
    target.userData.shopIndex = index;
    group.add(board, bulb, glow, stock, target);
    root.add(group);

    const track = new Track([
      new Vector3(spec.x + 0.1, 0.16, SHOP_Z + 1.05),
      new Vector3(mix(spec.x, VAULT.x, 0.55), 0.16, -0.25),
      new Vector3(mix(spec.x, VAULT.x, 0.85), 0.16, 0.25),
    ]);
    const sparks = Array.from({ length: 4 }, () => {
      const spark = createSpark(0.3);
      root.add(spark.group);
      return spark;
    });
    const label = addLabel(spec.name, new Vector3(spec.x, 2.12, SHOP_Z + 0.5), 'showcase-label--dot');
    return { x: spec.x, stake: spec.stake, approved: spec.approved as boolean, group, sign, bulbMaterial, glow, stock, target, track, sparks, label };
  });
  await breathe();

  // ─── The vault: three locks, one for every guarantor ──────────────────────
  const vault = new Group();
  vault.position.set(VAULT.x, 0.055, VAULT.z);
  vault.scale.setScalar(0.86);
  const plate = new Shape();
  plate.moveTo(-1, 0).lineTo(1, 0).lineTo(1, 1.95).lineTo(-1, 1.95).closePath();
  const hole = new Path();
  hole.absarc(0, 0.88, 0.62, 0, Math.PI * 2, true);
  plate.holes.push(hole);
  const front = new ExtrudeGeometry(plate, { depth: 0.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 });
  const safe = new Model();
  safe.add(box(2.7, 0.1, 1.9, 0.03), concrete, { at: [0, 0.05, 0] });
  safe.add(box(2.35, 0.1, 1.55, 0.03), dark, { at: [0, 0.14, 0] });
  safe.add(front, steel, { at: [0, 0.2, 0] });
  safe.add(box(2.06, 2.01, 0.5, 0.03), steel, { at: [0, 1.18, -0.28] });
  safe.add(new TorusGeometry(0.66, 0.05, 12, 56), metal, { at: [0, 1.08, 0.54] });
  safe.add(cylinder(0.6, 0.6, 0.02, 40), gold, { at: [0, 1.08, -0.02], turn: [Math.PI / 2, 0, 0] });
  for (const [sx, sy] of [[-0.9, 0.32], [0.9, 0.32], [-0.9, 2.05], [0.9, 2.05]]) safe.add(cylinder(0.04, 0.04, 0.03, 6), metal, { at: [sx, sy, 0.55], turn: [Math.PI / 2, 0, 0] });
  // Money in the vault.
  for (const [x, count] of [[-0.3, 4], [-0.08, 7], [0.14, 5], [0.34, 3]]) {
    for (let i = 0; i < count; i++) safe.add(cylinder(0.1, 0.1, 0.045, 18), gold, { at: [x, 0.62 + Math.abs(x) * 0.18 + i * 0.05, 0.22] });
  }
  safe.add(box(0.98, 0.05, 0.4, 0.01), dark, { at: [0, 0.57, 0.22] });
  vault.add(safe.build());
  const vaultGlow = createGlow('#ffc24a', 2.1, 0);
  vaultGlow.position.set(0, 1.08, 0.5);
  const sign = createScreen(1.3, 0.24, 260);
  sign.mesh.position.set(0, 1.94, 0.535);
  vault.add(vaultGlow, sign.mesh);
  const locks = shops.map((_, i) => {
    const material = new MeshBasicMaterial({ toneMapped: false });
    const lock = new Mesh(cylinder(0.055, 0.055, 0.04, 18), material);
    lock.rotation.x = Math.PI / 2;
    lock.position.set(-0.86, 1.36 - i * 0.28, 0.55);
    vault.add(lock);
    return material;
  });
  // The round door, with its hinge on the right.
  const door = new Group();
  door.position.set(0.62, 1.08, 0.55);
  const leafOfDoor = new Model();
  leafOfDoor.add(cylinder(0.6, 0.57, 0.16, 48), metal, { at: [-0.62, 0, 0.02], turn: [Math.PI / 2, 0, 0] });
  leafOfDoor.add(cylinder(0.46, 0.46, 0.03, 48), steel, { at: [-0.62, 0, 0.11], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    leafOfDoor.add(cylinder(0.032, 0.032, 0.03, 10), dark, { at: [-0.62 + Math.cos(angle) * 0.53, Math.sin(angle) * 0.53, 0.105], turn: [Math.PI / 2, 0, 0] });
  }
  leafOfDoor.add(box(0.12, 0.36, 0.12, 0.02), dark, { at: [0.03, 0, 0.02] });
  door.add(leafOfDoor.build());
  const wheel = new Group();
  wheel.position.set(-0.62, 0, 0.2);
  const wheelModel = new Model().add(new TorusGeometry(0.24, 0.024, 10, 36), gold).add(cylinder(0.06, 0.06, 0.12, 18), dark, { at: [0, 0, -0.02], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) wheelModel.add(cylinder(0.018, 0.018, 0.5, 8), gold, { turn: [0, 0, (i / 3) * Math.PI] });
  wheel.add(wheelModel.build());
  door.add(wheel);
  vault.add(door);
  const shieldMaterial = new MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: DoubleSide });
  const shield = new Mesh(new CylinderGeometry(1.5, 1.5, 2.3, 48, 1, true), shieldMaterial);
  shield.position.y = 1.2;
  shield.renderOrder = 6;
  vault.add(shield);
  root.add(vault);
  addLabel('Escrow Vault', new Vector3(VAULT.x, 2.2, VAULT.z));
  await breathe();

  // Credit, supply and fraud: three AI agents that keep an eye on the vault.
  const eyeMaterial = new MeshStandardMaterial({ roughness: 0.3, emissiveIntensity: 1.6 });
  const drone = new Model()
    .add(ball(0.13, 18), concrete)
    .add(cylinder(0.075, 0.075, 0.05, 18), eyeMaterial, { at: [0, 0, 0.115], turn: [Math.PI / 2, 0, 0] })
    .add(new TorusGeometry(0.18, 0.014, 8, 28), metal, { turn: [Math.PI / 2, 0, 0] });
  const agents = [0, 1, 2].map(() => {
    const body = drone.build({ receive: false });
    root.add(body);
    return body;
  });

  // ─── The supplier ─────────────────────────────────────────────────────────
  const depot = new Model();
  const depotWall = paint.coat(['#4a6799', '#dfe6f1'], { roughness: 0.75 });
  const depotRoof = paint.coat(['#2c5bb0', '#4f7fd0'], { roughness: 0.5, metalness: 0.2 });
  const place = (x: number, y: number, z: number) => [DEPOT.x + x, 0.055 + y, DEPOT.z + z] as const;
  depot.add(box(3.1, 0.1, 2.6, 0.02), concrete, { at: place(0, 0.05, 0.05) });
  depot.add(box(2.8, 1.5, 1.7, 0.02), depotWall, { at: place(0, 0.85, -0.3) });
  depot.add(gable(3.06, 0.55, 2.05), depotRoof, { at: place(0, 1.6, -0.3) });
  for (let i = 0; i < 9; i++) for (const side of [-1, 1]) depot.add(box(0.03, 0.025, 1.12, 0.004), metal, { at: place(-1.36 + i * 0.34, 1.89, -0.3 + side * 0.52), turn: [side * 0.492, 0, 0] });
  // Two gates: one shut, one open with the stock behind it.
  for (const x of [-0.72, 0.72]) {
    depot.add(box(1.06, 1.12, 0.06, 0.01), dark, { at: place(x, 0.66, 0.55) });
    depot.add(box(1.16, 0.07, 0.12, 0.01), metal, { at: place(x, 1.25, 0.58) });
  }
  for (let i = 0; i < 9; i++) depot.add(box(0.98, 0.09, 0.03, 0.008), metal, { at: place(-0.72, 0.2 + i * 0.115, 0.59) });
  for (const [x, y, size] of [[-0.95, 0.25, 0.3], [-0.6, 0.23, 0.26], [-0.93, 0.52, 0.24]]) depot.add(box(size, size, size, 0.015), crate, { at: place(x, y, 1.02), turn: [0, x, 0] });
  addPerson(depot, cloth, { shirt: '#f08a24', helmet: '#ffd23f' }, { at: place(-0.12, 0.1, 1.05), turn: 0.5, size: 0.66 });
  base.add(box(0.5, 0.08, 0.5, 0.01), wood, { at: place(1.2, 0.14, 1) });
  root.add(base.build(), depot.build());
  const depotSign = createScreen(1.7, 0.22, 240);
  depotSign.mesh.position.set(...place(0, 1.45, 0.565));
  depotSign.draw((ink, w, h) => {
    ink.fillStyle = '#17469c';
    ink.fillRect(0, 0, w, h);
    write(ink, 'VERIFIED SUPPLIER', w / 2, h * 0.54, h * 0.56, '#ffffff', { align: 'center' });
  });
  root.add(depotSign.mesh);
  addLabel('Wholesale Supplier', new Vector3(DEPOT.x, 2.62, DEPOT.z));
  await breathe();

  // ─── The delivery truck ───────────────────────────────────────────────────
  const cab = paint.coat(['#f2a51f', '#f7a61b'], { roughness: 0.4 });
  const cargo = paint.coat(['#e2eaf9', '#fbfcff'], { roughness: 0.5 });
  const glass = paint.coat(['#1d3d6d', '#4a76ad'], { roughness: 0.12, metalness: 0.3 });
  const truck = new Group();
  const truckModel = new Model();
  truckModel.add(box(0.5, 0.07, 1.4, 0.015), dark, { at: [0, 0.18, 0] });
  truckModel.add(box(0.62, 0.62, 0.92, 0.03), cargo, { at: [0, 0.53, -0.23] });
  truckModel.add(box(0.56, 0.4, 0.4, 0.06), cab, { at: [0, 0.42, 0.47] });
  truckModel.add(box(0.49, 0.18, 0.02, 0.008), glass, { at: [0, 0.5, 0.665] });
  for (const side of [-1, 1]) {
    truckModel.add(box(0.02, 0.15, 0.2, 0.006), glass, { at: [side * 0.276, 0.5, 0.5] });
    truckModel.add(box(0.1, 0.05, 0.02, 0.006), lampGlass, { at: [side * 0.19, 0.3, 0.672] });
    truckModel.add(box(0.01, 0.12, 0.8, 0.002), cab, { at: [side * 0.312, 0.42, -0.23] });
    for (const z of [-0.45, 0.42]) {
      truckModel.add(cylinder(0.12, 0.12, 0.09, 20), dark, { at: [side * 0.26, 0.125, z], turn: [0, 0, Math.PI / 2] });
      truckModel.add(cylinder(0.055, 0.055, 0.1, 12), metal, { at: [side * 0.262, 0.125, z], turn: [0, 0, Math.PI / 2] });
    }
  }
  truck.add(truckModel.build());
  root.add(truck);
  // Out of the yard, around the corner, and along the road to the shops.
  const corner = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 8) * (Math.PI / 2);
    return new Vector3(DEPOT.x + 0.72 - 0.8 + Math.cos(angle) * 0.8, 0.055, ROAD_Z + 0.02 - 0.8 + Math.sin(angle) * 0.8);
  });
  const route = new Track([new Vector3(DEPOT.x + 0.72, 0.055, 0.62), ...corner, new Vector3(-3.2, 0.055, ROAD_Z + 0.02)]);
  const ahead = new Vector3();

  const payTrack = new Track([new Vector3(VAULT.x + 1.35, 0.2, VAULT.z + 0.1), new Vector3(DEPOT.x - 0.75, 0.2, 0.15)]);
  const payments = Array.from({ length: 6 }, () => {
    const spark = createSpark(0.42);
    root.add(spark.group);
    return spark;
  });

  // ─── State ────────────────────────────────────────────────────────────────
  let isRiskAlert = false;
  let isReleased = false;
  let releaseLevel = 0;
  let riskLevel = 0;
  let drive = 0;
  let hovered: (typeof shops)[number] | null = null;
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');
  const CALM = new Color('#17c99a');
  const CYAN = new Color('#38bdf8');
  const WARN = new Color('#ffb52e');
  const ALERT = new Color('#ff3b4e');
  const GOLD = new Color('#ffc02e');
  const eye = new Color('#38bdf8');

  const countApproved = () => shops.filter((shop) => shop.approved).length;

  const say = () => {
    const count = countApproved();
    const isFull = count === shops.length;
    const active = isRiskAlert ? ['risk'] : [];
    shops.forEach((shop, i) => {
      const [tone, color] = isRiskAlert ? (['alert', ALERT] as const) : shop.approved ? (['calm', CALM] as const) : (['warn', WARN] as const);
      shop.bulbMaterial.color.copy(color);
      shop.glow.material.color.copy(color);
      locks[i].color.copy(color);
      shop.label.element.dataset.tone = tone;
      shop.sign.draw((ink, w, h) => {
        ink.fillStyle = SHOPS[i].sign;
        ink.fillRect(0, 0, w, h);
        write(ink, shop.stake, w * 0.06, h * 0.54, h * 0.58, '#ffffff');
        write(ink, isRiskAlert ? 'FROZEN' : shop.approved ? 'STAKED' : 'PENDING', w * 0.95, h * 0.54, h * 0.4, '#ffe9b8', { align: 'right' });
      });
    });
    sign.draw((ink, w, h) => {
      ink.fillStyle = '#081225';
      ink.fillRect(0, 0, w, h);
      const [text, color] = isRiskAlert ? ['FROZEN', '#ff6b7a'] : isReleased ? ['RELEASED', '#ffd257'] : [`LOCKED ${count}/3`, '#6fd3ff'];
      write(ink, '৳50,000', w * 0.05, h * 0.54, h * 0.56, '#ffffff');
      write(ink, text, w * 0.96, h * 0.54, h * 0.46, color, { align: 'right' });
    });

    if (isRiskAlert) {
      report({ lead: 'Risk freeze', text: 'AI risk agents paused payout pending audit', tone: 'alert', meter: 0.15, active });
    } else if (isReleased && isFull) {
      report({ lead: 'Escrow released', text: 'The supplier is paid directly and delivers the stock', tone: 'calm', meter: 1, active });
    } else if (isFull) {
      report({ lead: '3 / 3 guarantors', text: 'Quorum reached · ready to release B2B escrow', tone: 'calm', meter: 1, active });
    } else {
      const missing = shops.length - count;
      report({
        lead: `${count} / ${shops.length} guarantors`,
        text: `Waiting on ${missing} merchant${missing === 1 ? '' : 's'} before B2B release`,
        tone: count === 0 ? 'alert' : 'warn',
        meter: count / shops.length,
        active,
      });
    }
  };

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
  };
  say();

  return {
    root,
    view: { center: new Vector3(0.05, 0.72, 0.1), width: 12, height: 7.2, azimuth: -0.28, polar: 0.98 },
    targets: shops.map((shop) => shop.target),
    setTheme,
    hover: (hit) => {
      const index = hit?.object.userData.shopIndex as number | undefined;
      hovered = index === undefined ? null : shops[index];
      tip.element.classList.toggle('is-shown', hovered !== null);
      if (!hovered) return;
      tip.position.set(hovered.x, 2.5, SHOP_Z + 0.5);
      tip.element.textContent = `${hovered.stake} · ${isRiskAlert ? 'Frozen' : hovered.approved ? 'Approved' : 'Pending'}`;
    },
    press: (hit) => {
      const index = hit?.object.userData.shopIndex as number | undefined;
      if (index === undefined) return;
      shops[index].approved = !shops[index].approved;
      isReleased = countApproved() === shops.length && !isRiskAlert;
      say();
    },
    command: (name) => {
      if (name === 'release' && !isRiskAlert) {
        shops.forEach((shop) => (shop.approved = true));
        isReleased = true;
      } else if (name === 'risk') {
        isRiskAlert = !isRiskAlert;
        isReleased = !isRiskAlert && countApproved() === shops.length;
      } else if (name === 'reset') {
        isRiskAlert = false;
        isReleased = false;
        shops.forEach((shop, i) => (shop.approved = SHOPS[i].approved));
      }
      say();
    },
    update: ({ time, delta, step }) => {
      const isOpen = isReleased && !isRiskAlert;
      releaseLevel = approach(releaseLevel, isOpen ? 1 : 0, 3, delta);
      riskLevel = approach(riskLevel, isRiskAlert ? 1 : 0, 4.5, delta);

      // The truck leaves once the money has arrived. While motion is paused it is there at once.
      const goal = isOpen && releaseLevel > 0.9 ? 1 : isOpen ? drive : isRiskAlert ? drive : 0;
      const hop = step > 0 ? step / DRIVE_TIME : delta > 0 ? 1 : 0;
      drive = goal > drive ? Math.min(goal, drive + hop) : Math.max(goal, drive - hop);
      const gone = smoothstep(0, 1, drive) * route.length;
      const behind = Math.min(gone, route.length - 0.06);
      route.at(behind, truck.position);
      route.at(behind + 0.05, ahead);
      truck.rotation.y = Math.atan2(ahead.x - truck.position.x, ahead.z - truck.position.z);

      shops.forEach((shop, i) => {
        const scale = approach(shop.group.scale.x, shop === hovered ? 1.05 : 1, 12, delta);
        shop.group.scale.setScalar(scale);
        const isSteady = shop.approved && !isRiskAlert;
        shop.glow.scale.setScalar(isSteady ? 0.7 + 0.08 * Math.sin(time * 2.4 + i) : 0.65 + 0.3 * Math.sin(time * (isRiskAlert ? 7 : 3.6) + i));
        const delivered = approach(shop.stock.scale.x, drive > 0.97 ? 1 : 0.001, 7, delta);
        shop.stock.scale.setScalar(delivered);
        shop.stock.visible = delivered > 0.02;
        shop.sparks.forEach((spark, k) => {
          const share = (time * 0.36 + k / shop.sparks.length + i * 0.17) % 1;
          spark.show(isSteady ? Math.sin(share * Math.PI) * 1.2 : 0);
          spark.tint(CALM);
          shop.track.at(share * shop.track.length, spark.group.position);
        });
      });

      // The door unlocks first, then swings open.
      wheel.rotation.z = -smoothstep(0, 0.45, releaseLevel) * Math.PI * 1.5;
      door.rotation.y = smoothstep(0.35, 1, releaseLevel) * 1.95;
      vaultGlow.material.opacity = smoothstep(0.4, 1, releaseLevel) * 0.75;
      shieldMaterial.opacity = riskLevel * (0.24 + 0.12 * Math.sin(time * 6));
      shield.visible = riskLevel > 0.02;

      eye.lerp(isRiskAlert ? ALERT : isOpen ? GOLD : CYAN, 1 - Math.exp(-6 * delta));
      eyeMaterial.color.copy(eye);
      eyeMaterial.emissive.copy(eye);
      agents.forEach((agent, i) => {
        const angle = time * mix(0.55, 1.5, riskLevel) + (i / agents.length) * Math.PI * 2;
        agent.position.set(VAULT.x + Math.cos(angle) * 1.45, 1.6 + Math.sin(time * 1.9 + i * 2) * 0.1, VAULT.z + 0.1 + Math.sin(angle) * 1.05);
        agent.rotation.y = Math.atan2(agent.position.x - VAULT.x, 1.6);
      });
      payments.forEach((spark, k) => {
        const share = (time * 0.55 + k / payments.length) % 1;
        spark.show(releaseLevel * Math.sin(share * Math.PI) * 1.3);
        spark.tint(GOLD);
        payTrack.at(share * payTrack.length, spark.group.position);
        spark.group.position.y += Math.sin(share * Math.PI) * 0.7;
      });
    },
  };
};

export default createEscrow;
