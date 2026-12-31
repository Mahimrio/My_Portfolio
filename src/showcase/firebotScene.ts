import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Vector2,
  Vector3,
} from 'three';
import { approach, ball, box, breathe, clamp, createGlow, createLights, createRandom, cylinder, mix, Model, Paint, rock, smoothstep, type Theme } from './kit';
import { addBush, createScreen, SANS, write } from './props';
import type { SceneFactory } from './stage';

const FLOOR = 0.07;
const BOT_SIZE = 1.35;
/** Things in the room that can catch fire, and how high the flames start. */
const HAZARDS = [
  { name: 'the paper bin', at: new Vector3(2.55, FLOOR + 0.52, 2.15) },
  { name: 'the stove', at: new Vector3(2.75, FLOOR + 0.98, -2.3) },
  { name: 'the cartons', at: new Vector3(3.95, FLOOR + 0.82, 0.05) },
] as const;
const SPRAY_RANGE = 2.75;
const BOT_SPEED = 1.9;
const TURN_SPEED = 3.6;
const DROPS = 44;
const FLAMES = 30;
const PUFFS = 14;
/** Seconds of calm before something catches fire again. */
const PATIENCE = 5;

type Mode = 'clear' | 'approaching' | 'spraying' | 'holding' | 'testing';

const wrapAngle = (angle: number) => angle - Math.PI * 2 * Math.floor((angle + Math.PI) / (Math.PI * 2));

const createFirebotScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const random = createRandom(31);
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.8, [-4, 9, 6.5]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.64 });
  const wood = paint.coat(['#7a5b58', '#dcb98a'], { roughness: 0.7 });
  const plank = paint.coat(['#5f4649', '#c39c6b'], { roughness: 0.8 });
  const tile = paint.coat(['#5e78a8', '#e3eaf2'], { roughness: 0.45 });
  const wall = paint.coat(['#3d578c', '#f1ece1'], { roughness: 0.88 });
  const trim = paint.coat(['#7f9ad0', '#ffffff'], { roughness: 0.6 });
  const cupboard = paint.coat(['#3f7fae', '#7fb3cf'], { roughness: 0.6 });
  const light = paint.coat(['#c9d6f0', '#ffffff'], { roughness: 0.5 });
  const dark = paint.coat(['#14213a', '#263650'], { roughness: 0.42 });
  const metal = paint.coat(['#9eb4da', '#aebfd9'], { roughness: 0.28, metalness: 0.72 });
  const carton = paint.coat(['#b98a50', '#d6aa6c'], { roughness: 0.85 });
  const fabric = paint.coat(['#3f74d6', '#5b8fe4'], { roughness: 0.95 });
  const fabricSoft = paint.coat(['#86acf2', '#a6c4f7'], { roughness: 0.95 });
  const leaf = paint.coat(['#2f9a78', '#4db36b'], { roughness: 0.92 });
  const caution = paint.coat(['#f5b21e', '#f5b21e'], { roughness: 0.5 });
  const red = paint.coat(['#e23c4c', '#e02f41'], { roughness: 0.45 });
  const sky = paint.coat(['#24508f', '#a9dcff'], { glow: ['#1f4f9e', '#8fd0ff'], glowPower: [0.7, 0.35] });

  // ─── A home with an open front ────────────────────────────────────────────
  const home = new Model();
  home.add(box(10.6, 0.44, 7.6, 0.2), slab, { at: [0, -0.24, 0] });
  home.add(box(10, 0.07, 6.9, 0.02), wood, { at: [0, 0.03, 0.05] });
  for (let z = -3.1; z < 3.5; z += 0.36) home.add(box(9.96, 0.004, 0.014, 0.001), plank, { at: [0, FLOOR - 0.003, z] });
  for (let i = 0; i < 40; i++) home.add(box(0.014, 0.004, 0.36, 0.001), plank, { at: [-4.8 + random() * 9.6, FLOOR - 0.003, -2.92 + Math.floor(random() * 17) * 0.36] });
  home.add(box(3.7, 0.012, 1.7, 0.003), tile, { at: [3.1, FLOOR, -2.5] });
  for (let i = 1; i < 7; i++) home.add(box(0.012, 0.004, 1.7, 0.001), trim, { at: [1.25 + i * 0.53, FLOOR + 0.007, -2.5] });
  const height = 1.95;
  home.add(box(0.12, height, 6.95, 0.02), wall, { at: [-4.98, height / 2, 0.05] });
  // The back wall has two windows.
  const openings = [[-2.6, 1.7], [2.75, 1.3]] as const;
  let from = -5.04;
  for (const [x, width] of [...openings, [5.04, 0] as const]) {
    const to = x - width / 2;
    home.add(box(to - from, height, 0.12, 0.004), wall, { at: [(from + to) / 2, height / 2, -3.42] });
    if (width > 0) {
      home.add(box(width, 1, 0.12, 0.004), wall, { at: [x, 0.5, -3.42] });
      home.add(box(width, 0.2, 0.12, 0.004), wall, { at: [x, height - 0.1, -3.42] });
      home.add(box(width, 0.78, 0.02, 0.002), sky, { at: [x, 1.38, -3.47] });
      for (const s of [-0.5, 0, 0.5]) home.add(box(0.05, 0.8, 0.08, 0.008), trim, { at: [x + s * width, 1.38, -3.38] });
      for (const y of [0.99, 1.76]) home.add(box(width + 0.1, 0.05, 0.12, 0.01), trim, { at: [x, y, -3.37] });
    }
    from = x + width / 2;
  }
  home.add(box(10.1, 0.05, 0.16, 0.012), trim, { at: [0, height + 0.02, -3.42] });
  home.add(box(0.16, 0.05, 6.98, 0.012), trim, { at: [-4.98, height + 0.02, 0.05] });
  home.add(box(9.9, 0.1, 0.04, 0.008), trim, { at: [0, 0.12, -3.34] });
  home.add(box(0.04, 0.1, 6.8, 0.008), trim, { at: [-4.9, 0.12, 0.05] });
  await breathe();

  // The kitchen.
  for (const [x, width] of [[1.72, 0.9], [3.95, 1.42]]) {
    home.add(box(width, 0.8, 0.66, 0.02), cupboard, { at: [x, FLOOR + 0.42, -3] });
    home.add(box(width + 0.04, 0.06, 0.72, 0.015), light, { at: [x, FLOOR + 0.85, -3] });
    for (let i = 0; i < Math.round(width / 0.47); i++) home.add(box(0.16, 0.025, 0.03, 0.008), metal, { at: [x - width / 2 + 0.24 + i * 0.47, FLOOR + 0.68, -2.655] });
  }
  home.add(box(1.02, 0.86, 0.9, 0.025), metal, { at: [2.72, FLOOR + 0.43, -2.86] });
  home.add(box(0.74, 0.42, 0.02, 0.01), dark, { at: [2.72, FLOOR + 0.36, -2.405] });
  home.add(box(0.62, 0.03, 0.04, 0.01), light, { at: [2.72, FLOOR + 0.63, -2.38] });
  for (const dx of [-0.24, 0.24]) for (const dz of [-0.2, 0.2]) home.add(cylinder(0.14, 0.14, 0.02, 24), dark, { at: [2.72 + dx, FLOOR + 0.87, -2.86 + dz] });
  home.add(cylinder(0.2, 0.17, 0.09, 28), dark, { at: [2.75, FLOOR + 0.93, -2.5] });
  home.add(box(0.32, 0.03, 0.05, 0.012), dark, { at: [3.08, FLOOR + 0.95, -2.42], turn: [0, -0.25, 0] });
  for (const [x, tint] of [[4.25, red], [4.42, light], [1.55, leaf]] as const) home.add(cylinder(0.055, 0.065, 0.18, 14), tint, { at: [x, FLOOR + 0.97, -3.05] });
  // Cartons, and a bin full of paper.
  for (const [x, y, z, size, turn] of [[3.85, 0.27, -0.2, 0.54, 0.1], [4.35, 0.24, 0.28, 0.48, -0.25], [3.78, 0.22, 0.42, 0.44, 0.3], [4.02, 0.66, 0.02, 0.36, 0.5]]) {
    home.add(box(size, size * 0.95, size, 0.012), carton, { at: [x, FLOOR + y, z], turn: [0, turn, 0] });
    home.add(box(size * 1.004, size * 0.955, 0.07, 0.003), wood, { at: [x, FLOOR + y, z], turn: [0, turn, 0] });
  }
  home.add(cylinder(0.27, 0.21, 0.5, 26), metal, { at: [2.55, FLOOR + 0.25, 2.15] });
  for (let i = 0; i < 8; i++) home.add(rock(0.09, 0), light, { at: [2.55 + (random() - 0.5) * 0.3, FLOOR + 0.5 + random() * 0.06, 2.15 + (random() - 0.5) * 0.3], turn: [i, i * 2, 0] });
  await breathe();
  // The living room, and the dock where the robot fills its tank.
  home.add(box(0.72, 0.22, 1.9, 0.07), fabric, { at: [-4.4, FLOOR + 0.22, 1.7] });
  home.add(box(0.2, 0.42, 1.9, 0.08), fabric, { at: [-4.72, FLOOR + 0.42, 1.7] });
  for (const z of [0.8, 2.6]) home.add(box(0.72, 0.34, 0.18, 0.07), fabric, { at: [-4.4, FLOOR + 0.32, z] });
  for (const z of [1.3, 2.1]) home.add(box(0.56, 0.12, 0.74, 0.05), fabricSoft, { at: [-4.33, FLOOR + 0.38, z] });
  home.add(box(0.9, 0.04, 0.9, 0.012), dark, { at: [-4.25, FLOOR + 0.02, -2.6] });
  home.add(cylinder(0.24, 0.24, 0.85, 28), fabricSoft, { at: [-4.45, FLOOR + 0.46, -2.85] });
  home.add(cylinder(0.25, 0.25, 0.06, 28), metal, { at: [-4.45, FLOOR + 0.9, -2.85] });
  home.add(cylinder(0.03, 0.03, 0.5, 10), metal, { at: [-4.1, FLOOR + 0.28, -2.85] });
  home.add(cylinder(0.17, 0.13, 0.26, 22), light, { at: [-0.4, FLOOR + 0.13, -3.05] });
  addBush(home, leaf, -0.4, -3.05, 1.25, FLOOR + 0.27);
  home.add(box(0.3, 0.42, 0.04, 0.01), red, { at: [0.65, 1.2, -3.34] });
  home.add(cylinder(0.075, 0.075, 0.34, 18), red, { at: [0.65, FLOOR + 0.62, -3.27] });
  for (let i = 0; i < 6; i++) home.add(box(0.22, 0.006, 0.08, 0.001), i % 2 ? dark : caution, { at: [-4.6 + i * 0.22, FLOOR + 0.004, -2.06] });
  root.add(home.build());
  const notice = createScreen(0.26, 0.38, 220);
  notice.mesh.position.set(0.65, 1.2, -3.316);
  notice.draw((ink, w, h) => {
    ink.fillStyle = '#d92f40';
    ink.fillRect(0, 0, w, h);
    write(ink, 'FIRE', w / 2, h * 0.32, h * 0.23, '#ffffff', { align: 'center', font: SANS });
    write(ink, '999', w / 2, h * 0.66, h * 0.23, '#ffffff', { align: 'center', font: SANS });
  });
  root.add(notice.mesh);
  const arena = new Mesh(box(9.8, 0.1, 6.6), new MeshBasicMaterial({ visible: false }));
  arena.position.set(0, FLOOR - 0.05, 0.1);
  root.add(arena);
  await breathe();

  // ─── The robot ────────────────────────────────────────────────────────────
  const botGroup = new Group();
  botGroup.position.set(-2.4, FLOOR, 0.3);
  botGroup.scale.setScalar(BOT_SIZE);

  const chassisRed = paint.coat(['#d93a45', '#dc2626'], { roughness: 0.38, metalness: 0.25 });
  const pcbBlue = paint.coat(['#14668a', '#1d8bb8'], { roughness: 0.42, metalness: 0.18 });
  const tireDark = paint.coat(['#141923', '#1e293b'], { roughness: 0.88 });
  const brass = paint.coat(['#d9a441', '#ca8a04'], { roughness: 0.28, metalness: 0.72 });

  const body = new Model();
  // Lower battery tray + upper red deck
  body.add(box(1.42, 0.2, 1.0, 0.03), dark, { at: [0, 0.26, 0] });
  body.add(box(1.52, 0.12, 1.08, 0.025), chassisRed, { at: [0, 0.42, 0] });
  // Front sloped bumper bar (+x is forward)
  body.add(box(0.14, 0.16, 1.14, 0.02), trim, { at: [0.76, 0.3, 0] });
  // Arduino Uno PCB mounted toward rear-top
  body.add(box(0.56, 0.045, 0.46, 0.01), pcbBlue, { at: [-0.34, 0.51, -0.22] });
  body.add(box(0.22, 0.03, 0.09, 0.005), dark, { at: [-0.34, 0.545, -0.18] }); // ATmega chip
  body.add(box(0.14, 0.1, 0.12, 0.01), metal, { at: [-0.56, 0.56, -0.32] }); // USB port
  // Relay / Pump module housing
  body.add(box(0.32, 0.18, 0.28, 0.015), pcbBlue, { at: [-0.32, 0.57, 0.28] });
  botGroup.add(body.build());

  // Translucent onboard water tank + inner cyan water core
  const tankShellMat = paint.coat(['#93c5fd', '#bfdbfe'], { roughness: 0.1, metalness: 0.1, opacity: 0.28 });
  const tankShell = new Mesh(box(0.46, 0.36, 0.56, 0.04), tankShellMat);
  tankShell.position.set(0.16, 0.66, 0);
  tankShell.renderOrder = 4;
  const waterCoreMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.12,
  });
  const waterCore = new Mesh(box(0.38, 0.26, 0.48, 0.025), waterCoreMat);
  waterCore.position.set(0.16, 0.62, 0);
  botGroup.add(waterCore, tankShell);

  // Arduino heartbeat & pump status LEDs
  const heartLedMat = new MeshBasicMaterial({ color: '#2ee6b6', toneMapped: false });
  const heartLed = new Mesh(ball(0.036, 10), heartLedMat);
  heartLed.position.set(-0.2, 0.55, -0.34);
  const pumpLedMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const pumpLed = new Mesh(ball(0.042, 10), pumpLedMat);
  pumpLed.position.set(-0.22, 0.68, 0.28);
  botGroup.add(heartLed, pumpLed);

  // 4 rotating wheels
  const wheelMeshes: Group[] = [];
  for (const wx of [-0.46, 0.46]) {
    for (const wz of [-0.58, 0.58]) {
      const wheel = new Group();
      wheel.position.set(wx, 0.22, wz);
      const wModel = new Model();
      wModel.add(cylinder(0.22, 0.22, 0.18, 20), tireDark, { turn: [Math.PI / 2, 0, 0] });
      wModel.add(cylinder(0.11, 0.11, 0.2, 12), metal, { turn: [Math.PI / 2, 0, 0] });
      wModel.add(box(0.05, 0.16, 0.21, 0.005), dark); // visible rotation spoke
      wheel.add(wModel.build());
      botGroup.add(wheel);
      wheelMeshes.push(wheel);
    }
  }

  // 3 front directional IR flame sensor pods (Left / Center / Right)
  const sensorMats: MeshBasicMaterial[] = [];
  const sensorAngles = [0.45, 0, -0.45];
  sensorAngles.forEach((ang, idx) => {
    const sz = idx === 0 ? -0.36 : idx === 2 ? 0.36 : 0;
    const pod = new Mesh(box(0.14, 0.1, 0.12, 0.012), dark);
    pod.position.set(0.76, 0.48, sz);
    pod.rotation.y = ang;
    const sMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
    const diode = new Mesh(ball(0.036, 10), sMat);
    diode.position.set(0.83, 0.48, sz);
    botGroup.add(pod, diode);
    sensorMats.push(sMat);
  });

  const sensorGlow = createGlow('#ff4257', 0.95, 0);
  sensorGlow.position.set(0.9, 0.48, 0);
  botGroup.add(sensorGlow);

  // Rotating servo water-cannon turret on top of tank
  const turretGroup = new Group();
  turretGroup.position.set(0.16, 0.88, 0);
  const turret = new Model();
  turret.add(cylinder(0.14, 0.16, 0.12, 16), dark, { at: [0, 0.04, 0] });
  turret.add(box(0.24, 0.16, 0.2, 0.02), chassisRed, { at: [0, 0.18, 0] });
  turret.add(cylinder(0.048, 0.06, 0.5, 14), brass, { at: [0.28, 0.22, 0], turn: [0, 0, -(Math.PI / 2 - 0.18)] });
  turret.add(cylinder(0.06, 0.05, 0.1, 14), metal, { at: [0.54, 0.27, 0], turn: [0, 0, -(Math.PI / 2 - 0.18)] });
  turretGroup.add(turret.build());
  botGroup.add(turretGroup);

  root.add(botGroup);
  const botLabel = addLabel('Arduino Bot', new Vector3(), 'showcase-label--dot');
  await breathe();


  // What the three flame sensors can see, drawn on the floor.
  const sights = sensorAngles.map((angle, i) => {
    const material = new MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false, side: DoubleSide });
    const sight = new Mesh(new CircleGeometry(1.75, 20, angle - 0.21, 0.42), material);
    sight.rotation.x = -Math.PI / 2;
    sight.position.set(0.62, 0.012 + i * 0.001, 0);
    sight.renderOrder = 2;
    botGroup.add(sight);
    return material;
  });

  // ─── Fire, smoke and water ────────────────────────────────────────────────
  const matrix = new Matrix4();
  const flameShape = new LatheGeometry([[0, -0.5], [0.24, -0.42], [0.34, -0.22], [0.3, 0.02], [0.16, 0.34], [0, 0.72]].map(([x, y]) => new Vector2(x, y)), 10);
  const flames = new InstancedMesh(flameShape, new MeshBasicMaterial({ toneMapped: false }), FLAMES);
  const smoke = new InstancedMesh(rock(0.2, 2), paint.coat(['#4c5f85', '#8c97a9'], { roughness: 1, opacity: 0.5 }), PUFFS);
  const drops = new InstancedMesh(ball(0.05, 8), new MeshBasicMaterial({ toneMapped: false }), DROPS);
  for (const mesh of [flames, smoke, drops]) {
    mesh.frustumCulled = false;
    root.add(mesh);
  }
  const seeds = Array.from({ length: FLAMES }, () => [random(), random() * Math.PI * 2, random()]);
  const fireLight = new PointLight('#ff8a2b', 0, 6, 1.6);
  const fireGlow = createGlow('#ff8a2b', 3, 0);
  const splash = createGlow('#8fe0ff', 1.4, 0);
  const scorch = new Mesh(new CircleGeometry(0.5, 32), new MeshBasicMaterial({ color: '#0d0f16', transparent: true, opacity: 0, depthWrite: false }));
  scorch.rotation.x = -Math.PI / 2;
  scorch.renderOrder = 2;
  // Rubbish that burns when the visitor starts a fire on the floor.
  const rubbish = new Model();
  for (let i = 0; i < 5; i++) rubbish.add(cylinder(0.05, 0.06, 0.62, 8), carton, { at: [0, 0.07 + (i % 2) * 0.05, 0], turn: [Math.PI / 2, i * 1.26, 0] });
  const pile = rubbish.build();
  root.add(fireLight, fireGlow, splash, scorch, pile);
  const fireLabel = addLabel('Flame · 100%', new Vector3(), 'showcase-label--dot');
  fireLabel.element.dataset.tone = 'alert';

  // ─── State ────────────────────────────────────────────────────────────────
  const CALM = new Color('#17c99a');
  const CYAN = new Color('#38bdf8');
  const ALERT = new Color('#ff3b4e');
  const HEAT = [new Color('#fff2a8'), new Color('#ffb52e'), new Color('#fb6a1a'), new Color('#d9301c')];
  const heat = new Color();
  const WATER = new Color(theme === 'dark' ? '#c5ecff' : '#4fb4ee');
  let hazard = 0;
  const fire: Vector3 = HAZARDS[0].at.clone();
  let place: string = HAZARDS[0].name;
  let isOnFloor = false;
  let power = 1;
  let steam = 0;
  let calmFor = 0;
  let isHolding = false;
  let testing = 0;
  let water = 1;
  let heading = 0;
  let turretYaw = 0;
  let wheelAngle = 0;
  let said = '';
  const nozzle = new Vector3();
  const aim = new Vector3();
  const spot = new Vector3();

  const ignite = (at: Vector3, name: string, onFloor: boolean) => {
    fire.copy(at);
    place = name;
    isOnFloor = onFloor;
    power = 1;
    steam = 0;
    calmFor = 0;
    said = '';
  };
  const igniteNext = () => {
    hazard = (hazard + 1) % HAZARDS.length;
    ignite(HAZARDS[hazard].at, HAZARDS[hazard].name, false);
  };

  const say = (mode: Mode) => {
    const percent = Math.round(power * 100);
    const key = [mode, Math.ceil(percent / 5), isHolding, place].join();
    if (key === said) return;
    said = key;
    fireLabel.element.style.opacity = power > 0 ? '' : '0';
    fireLabel.element.textContent = `Flame · ${percent}%`;
    const active = isHolding ? ['hold'] : [];
    if (mode === 'testing') report({ lead: 'Pump test active', text: 'Manual relay burst · Tank pressurized', tone: 'calm', meter: 0, active });
    else if (mode === 'spraying') report({ lead: 'Pump active', text: `Spraying ${place} · ${percent}% flame remaining`, tone: 'warn', meter: power, active });
    else if (mode === 'holding') report({ lead: 'Position held', text: `Sensors see ${place}, but the wheels are locked`, tone: 'alert', meter: power, active });
    else if (mode === 'approaching') report({ lead: 'Flame detected', text: `IR sensors locked · Driving to ${place}`, tone: 'alert', meter: power, active });
    else report({ lead: 'Fire is out', text: 'Sensors clear · Click the floor to spark another', tone: 'calm', meter: 0, active });
  };
  say('approaching');

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
    WATER.set(next === 'dark' ? '#c5ecff' : '#4fb4ee');
  };

  return {
    root,
    groundHeight: FLOOR,
    view: { center: new Vector3(0, 0.62, 0.05), width: 11.9, height: 7.2, azimuth: 0.26, polar: 0.98 },
    targets: [arena],
    setTheme,
    press: (_hit, ground) => {
      if (!ground) return;
      const near = HAZARDS.findIndex(({ at }) => Math.hypot(at.x - ground.x, at.z - ground.z) < 0.75);
      if (near >= 0) {
        hazard = near;
        ignite(HAZARDS[near].at, HAZARDS[near].name, false);
        return;
      }
      spot.set(clamp(ground.x, -3.6, 4.2), FLOOR + 0.12, clamp(ground.z, -2, 2.9));
      // Never right under the robot.
      const [dx, dz] = [spot.x - botGroup.position.x, spot.z - botGroup.position.z];
      const away = Math.hypot(dx, dz) || 1;
      if (away < 1.7) spot.set(botGroup.position.x + (dx / away) * 1.7, spot.y, botGroup.position.z + (dz / away) * 1.7);
      ignite(spot, 'the floor', true);
    },
    command: (name) => {
      if (name === 'ignite') igniteNext();
      else if (name === 'hold') isHolding = !isHolding;
      else if (name === 'spray') testing = 2.2;
      said = '';
    },
    update: ({ time, delta, step, intro }) => {
      // The robot. While motion is paused, only what the visitor asked for is shown.
      testing = Math.max(0, testing - delta);
      const isBurning = power > 0;
      const [dx, dz] = [fire.x - botGroup.position.x, fire.z - botGroup.position.z];
      const distance = Math.hypot(dx, dz);
      const bearing = Math.atan2(-dz, dx);
      let speed = 0;
      let isSpraying = testing > 0;
      let mode: Mode = isSpraying ? 'testing' : 'clear';
      if (isBurning && intro === 1) {
        const off = wrapAngle(bearing - heading);
        const canReach = distance <= SPRAY_RANGE;
        if (!isHolding || canReach) heading += Math.sign(off) * Math.min(Math.abs(off), TURN_SPEED * step);
        if (canReach) {
          mode = 'spraying';
          isSpraying = Math.abs(off) < 0.5;
          if (isSpraying) power = Math.max(0, power - step * 0.27);
          if (power < 0.02) {
            power = 0;
            steam = 1;
          }
        } else if (isHolding) mode = 'holding';
        else {
          mode = 'approaching';
          if (Math.abs(off) < 0.6) speed = BOT_SPEED * (1 - Math.abs(off));
          botGroup.position.x = clamp(botGroup.position.x + Math.cos(heading) * speed * step, -3.5, 3);
          botGroup.position.z = clamp(botGroup.position.z - Math.sin(heading) * speed * step, -1.8, 2.6);
        }
        turretYaw = approach(turretYaw, clamp(wrapAngle(bearing - heading), -0.9, 0.9), 8, delta);
      } else {
        turretYaw = approach(turretYaw, Math.sin(time * 1.1) * 0.5, 3, delta);
        if (!isBurning && !isHolding) calmFor += step;
        if (calmFor > PATIENCE) igniteNext();
      }
      botGroup.rotation.y = heading;
      turretGroup.rotation.y = turretYaw;
      wheelAngle -= (speed * step) / (0.22 * BOT_SIZE);
      for (const wheel of wheelMeshes) wheel.rotation.z = wheelAngle;
      water = clamp(water + (isSpraying ? -step * 0.13 : step * 0.09), 0.25, 1);
      waterCore.scale.y = water;
      waterCore.position.y = 0.62 - (1 - water) * 0.13;
      botLabel.position.set(botGroup.position.x, 1.95, botGroup.position.z);
      fireLabel.position.set(fire.x, fire.y + 0.75 + power * 0.85, fire.z);

      const seen = wrapAngle(bearing - heading);
      sensorMats.forEach((material, i) => {
        const isLit = isBurning && Math.abs(wrapAngle(seen - sensorAngles[i])) < 0.4;
        material.color.copy(isLit ? ALERT : CYAN);
        sights[i].color.copy(material.color);
        sights[i].opacity = isLit ? 0.34 : 0.15;
      });
      sensorGlow.material.opacity = isBurning ? 0.35 + 0.2 * Math.sin(time * 10) : 0;
      heartLedMat.color.copy(CALM).multiplyScalar(Math.sin(time * 5) > 0 ? 1 : 0.35);
      pumpLedMat.color.copy(CYAN).multiplyScalar(isSpraying ? 1 : 0.3);

      // Flames rise, get narrower and redder.
      flames.visible = isBurning;
      const size = 0.35 + power * 0.65;
      if (isBurning) {
        for (let i = 0; i < FLAMES; i++) {
          const [seed, angle, wide] = seeds[i];
          const life = (time * (0.85 + wide * 0.5) + seed) % 1;
          const spread = (0.08 + wide * 0.26) * (1 - life * 0.75) * size;
          const scale = Math.sin(Math.min(1, life * 1.7 + 0.18) * Math.PI) * (0.36 + (1 - wide) * 0.42) * size;
          const lean = Math.sin(time * 6 + angle) * 0.07 * life;
          matrix.makeScale(Math.max(0.001, scale * 0.8), Math.max(0.001, scale * 1.35), Math.max(0.001, scale * 0.8));
          matrix.setPosition(fire.x + Math.cos(angle) * spread + lean, fire.y + 0.1 + life * 1.05 * size, fire.z + Math.sin(angle) * spread);
          flames.setMatrixAt(i, matrix);
          const step3 = clamp(life * 1.2 + wide * 0.35) * 2.999;
          flames.setColorAt(i, heat.copy(HEAT[Math.floor(step3)]).lerp(HEAT[Math.floor(step3) + 1], step3 % 1));
        }
        flames.instanceMatrix.needsUpdate = true;
        if (flames.instanceColor) flames.instanceColor.needsUpdate = true;
      }
      steam = approach(steam, 0, 0.55, step);
      const haze = isBurning ? 0.35 + (mode === 'spraying' ? 0.5 : 0) : steam;
      smoke.visible = haze > 0.03;
      for (let i = 0; i < PUFFS; i++) {
        const life = (time * 0.33 + i / PUFFS) % 1;
        const scale = Math.max(0.001, Math.sin(life * Math.PI) * (0.7 + life * 0.9) * haze);
        matrix.makeScale(scale, scale, scale).setPosition(fire.x + Math.sin(i * 2.4 + time * 0.7) * 0.25 * life, fire.y + 0.5 * size + life * 1.9, fire.z + Math.cos(i * 1.9) * 0.22 * life);
        smoke.setMatrixAt(i, matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;
      const flicker = 0.85 + 0.1 * Math.sin(time * 17) + 0.05 * Math.sin(time * 29);
      fireLight.position.set(fire.x - 0.2, fire.y + 0.7, fire.z + 0.3);
      fireLight.intensity = power * flicker * 9;
      fireGlow.position.set(fire.x, fire.y + 0.45, fire.z);
      fireGlow.scale.setScalar((1.6 + power * 1.8) * flicker);
      fireGlow.material.opacity = power * 0.75;
      scorch.position.set(fire.x, FLOOR + 0.006, fire.z);
      scorch.material.opacity = isOnFloor ? 0.4 + (1 - power) * 0.25 : 0;
      pile.visible = isOnFloor;
      pile.position.set(fire.x, FLOOR, fire.z);

      // Water flies in an arc from the nozzle into the flames.
      drops.visible = isSpraying;
      splash.material.opacity = isSpraying ? 0.55 + 0.15 * Math.sin(time * 12) : 0;
      if (isSpraying) {
        root.updateMatrixWorld(true);
        turretGroup.localToWorld(nozzle.set(0.56, 0.27, 0));
        if (isBurning && testing === 0) aim.set(fire.x, fire.y + 0.15, fire.z);
        else aim.set(nozzle.x + Math.cos(heading + turretYaw) * 2.2, FLOOR, nozzle.z - Math.sin(heading + turretYaw) * 2.2);
        const lift = 0.3 + nozzle.distanceTo(aim) * 0.16;
        for (let i = 0; i < DROPS; i++) {
          const t = (time * 1.7 + i / DROPS) % 1;
          spot.lerpVectors(nozzle, aim, t);
          const spread = smoothstep(0.1, 1, t) * 0.16;
          const scale = mix(0.75, 1.35, t);
          matrix.makeScale(scale, scale, scale);
          matrix.setPosition(spot.x + Math.sin(i * 4.7) * spread, spot.y + Math.sin(t * Math.PI) * lift + Math.cos(i * 3.1) * spread * 0.6, spot.z + Math.cos(i * 5.3) * spread);
          drops.setMatrixAt(i, matrix);
          drops.setColorAt(i, WATER);
        }
        drops.instanceMatrix.needsUpdate = true;
        if (drops.instanceColor) drops.instanceColor.needsUpdate = true;
        splash.position.copy(aim);
      }
      say(mode);
    },
  };
};

export default createFirebotScene;
