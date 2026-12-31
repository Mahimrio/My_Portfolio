import { Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { approach, ball, box, breathe, clamp, createGlow, createLights, cylinder, Model, Paint, Track, type Theme } from './kit';
import { addPerson, createCloth, createScreen, createSpark, MONO, write } from './props';
import type { SceneFactory } from './stage';

const SHOULDER_POS = new Vector3(-1.85, 1.18, 0);
/** Length of the upper arm, and of everything after the elbow up to the tip. */
const L1 = 2.3;
const L2 = 2.22;
/** The panel looks toward the arm, and a little toward the viewer. */
const PANEL = { at: new Vector3(1.95, 1.28, -0.35), turn: 0.52, lean: -0.2 };
const CONTROLLER = { x: -4, z: -2.05 };
const JOYSTICK = { x: -3.45, z: 2.15 };
/** The keys 2, 5, 1 and 6, counted from 0. */
const PIN = [1, 4, 0, 5];
/** How far the joystick can move the tip across the panel. */
const SIDEWAYS = 0.95;
const [LOWEST, HIGHEST] = [-0.62, 0.72];
const TRAIL = 16;
/** Seconds without a visitor before the arm types the PIN by itself. */
const PATIENCE = 7;

const wrapAngle = (diff: number) => {
  let a = (diff + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};

/** The joint angles that put the tip of the stylus at a point, with the elbow up. */
function solveArmIK(target: Vector3) {
  const dx = target.x - SHOULDER_POS.x;
  const dz = target.z - SHOULDER_POS.z;
  const rRaw = Math.hypot(dx, dz);
  const dyRaw = target.y - SHOULDER_POS.y;
  const yaw = wrapAngle(Math.atan2(-dz, dx));

  const maxReach = L1 + L2 - 0.14;
  const minReach = 0.72;
  const rawHypot = Math.hypot(rRaw, dyRaw) || 1;
  const d = clamp(rawHypot, minReach, maxReach);
  const scale = d / rawHypot;
  const r = rRaw * scale;
  const dy = dyRaw * scale;

  const cosElbow = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
  const elbow = -Math.acos(cosElbow);
  const k1 = L1 + L2 * Math.cos(elbow);
  const k2 = L2 * Math.sin(elbow);
  const shoulder = Math.atan2(dy, r) - Math.atan2(k2, k1);
  const wrist = -0.14 - (shoulder + elbow);

  return {
    yaw: clamp(yaw, -Math.PI, Math.PI),
    shoulder: clamp(shoulder, -1.9, 1.9),
    elbow: clamp(elbow, -2.55, 0.25),
    wrist: clamp(wrist, -1.8, 1.8),
  };
}

const createArmScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.6, [-4.5, 9, 6.5]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.6 });
  const deck = paint.coat(['#2a4274', '#dfe5ee'], { roughness: 0.72 });
  const joint = paint.coat(['#1e335f', '#c3ccda'], { roughness: 0.9 });
  const zone = paint.coat(['#213760', '#c9d4e4'], { roughness: 0.8 });
  const dark = paint.coat(['#14213c', '#27364f'], { roughness: 0.36, metalness: 0.22 });
  const steel = paint.coat(['#a6bce0', '#b8c8df'], { roughness: 0.24, metalness: 0.78 });
  const brushed = paint.coat(['#cbd7ec', '#d7e2f1'], { roughness: 0.3, metalness: 0.66 });
  const armOrange = paint.coat(['#f97316', '#ee6310'], { roughness: 0.34, metalness: 0.2 });
  const carbon = paint.coat(['#1a2640', '#2d3b52'], { roughness: 0.5, metalness: 0.35 });
  const light = paint.coat(['#c3d2ef', '#f4f7fc'], { roughness: 0.55 });
  const caution = paint.coat(['#f5b21e', '#f5b21e'], { roughness: 0.55 });
  const mesh = paint.coat(['#8fb4f0', '#8fa9cf'], { roughness: 0.4, opacity: 0.16 });
  const crate = paint.coat(['#b07d45', '#d3a263'], { roughness: 0.8 });
  const board = paint.coat(['#1f8a62', '#23996c'], { roughness: 0.5 });
  const cloth = createCloth(paint);

  // ─── The robot cell ───────────────────────────────────────────────────────
  const bench = new Model();
  bench.add(box(10.4, 0.44, 7.2, 0.2), slab, { at: [0, -0.24, 0] });
  bench.add(box(9.9, 0.06, 6.7, 0.03), deck, { at: [0, 0.01, 0] });
  for (let x = -4; x <= 4; x += 1) bench.add(box(0.016, 0.004, 6.65, 0.001), joint, { at: [x, 0.042, 0] });
  for (let z = -3; z <= 3; z += 1) bench.add(box(9.85, 0.004, 0.016, 0.001), joint, { at: [0, 0.042, z] });
  // The area the arm can reach, painted on the floor.
  bench.add(cylinder(2.45, 2.45, 0.012, 72), zone, { at: [SHOULDER_POS.x + 0.35, 0.044, 0] });
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    bench.add(box(0.23, 0.012, 0.09, 0.002), i % 2 ? dark : caution, {
      at: [SHOULDER_POS.x + 0.35 + Math.sin(angle) * 2.45, 0.05, Math.cos(angle) * 2.45],
      turn: [0, angle, 0],
    });
  }
  bench.add(cylinder(1.02, 1.12, 0.2, 40), dark, { at: [SHOULDER_POS.x, 0.15, 0] });
  bench.add(cylinder(0.86, 0.94, 0.16, 40), light, { at: [SHOULDER_POS.x, 0.34, 0] });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    bench.add(cylinder(0.05, 0.05, 0.06, 6), steel, { at: [SHOULDER_POS.x + Math.cos(angle) * 0.96, 0.27, Math.sin(angle) * 0.96] });
  }
  // A safety fence behind it.
  const panes = new Model();
  for (let i = 0; i <= 6; i++) {
    const x = -4.7 + i * 1.56;
    bench.add(box(0.08, 1.5, 0.08, 0.015), caution, { at: [x, 0.78, -3.1] });
    if (i === 6) break;
    for (const y of [0.28, 1.46]) bench.add(box(1.5, 0.045, 0.045, 0.008), caution, { at: [x + 0.78, y, -3.1] });
    panes.add(box(1.48, 1.14, 0.015, 0.002), mesh, { at: [x + 0.78, 0.87, -3.1] });
    for (let k = 1; k < 6; k++) bench.add(cylinder(0.008, 0.008, 1.16, 5), steel, { at: [x + k * 0.26, 0.87, -3.1] });
  }
  // A workbench with the arm's electronics: an ESP32 and a servo driver.
  bench.add(box(1.7, 0.06, 0.8, 0.02), crate, { at: [3.25, 0.72, 1.85] });
  for (const dx of [-0.76, 0.76]) for (const dz of [-0.32, 0.32]) bench.add(box(0.07, 0.68, 0.07, 0.01), steel, { at: [3.25 + dx, 0.37, 1.85 + dz] });
  bench.add(box(0.46, 0.03, 0.26, 0.006), board, { at: [2.85, 0.77, 1.9], turn: [0, 0.15, 0] });
  bench.add(box(0.18, 0.04, 0.16, 0.006), steel, { at: [2.76, 0.8, 1.91], turn: [0, 0.15, 0] });
  bench.add(box(0.42, 0.03, 0.22, 0.006), board, { at: [3.45, 0.77, 1.85], turn: [0, -0.1, 0] });
  for (let i = 0; i < 6; i++) bench.add(box(0.03, 0.07, 0.06, 0.004), i % 2 ? caution : dark, { at: [3.29 + i * 0.062, 0.81, 1.93] });
  bench.add(box(0.3, 0.2, 0.2, 0.02), armOrange, { at: [3.86, 0.86, 1.72], turn: [0, 0.4, 0] });
  bench.add(cylinder(0.02, 0.02, 0.3, 8), steel, { at: [3.15, 0.775, 1.6], turn: [0, 0, Math.PI / 2] });
  // Crates and a cone.
  for (const [x, y, z, size, turn] of [[4.15, 0.31, -2.2, 0.54, 0.1], [3.55, 0.27, -2.35, 0.46, -0.2], [3.95, 0.79, -2.25, 0.42, 0.35]]) {
    bench.add(box(size, size, size, 0.02), crate, { at: [x, y, z], turn: [0, turn, 0] });
    bench.add(box(size * 1.01, 0.05, size * 1.01, 0.006), light, { at: [x, y, z], turn: [0, turn, 0] });
  }
  bench.add(box(0.36, 0.04, 0.36, 0.01), dark, { at: [1.5, 0.06, 2.5] });
  bench.add(cylinder(0.03, 0.14, 0.42, 20), armOrange, { at: [1.5, 0.28, 2.5] });
  bench.add(cylinder(0.068, 0.1, 0.1, 20), light, { at: [1.5, 0.3, 2.5] });
  await breathe();

  // ─── The controller that checks every command ─────────────────────────────
  bench.add(box(1.5, 0.12, 0.72, 0.02), light, { at: [CONTROLLER.x + 0.15, 0.1, CONTROLLER.z] });
  bench.add(box(1.36, 1.85, 0.56, 0.05), dark, { at: [CONTROLLER.x + 0.15, 1.06, CONTROLLER.z] });
  for (let i = 0; i < 5; i++) bench.add(box(1, 0.03, 0.02, 0.004), carbon, { at: [CONTROLLER.x + 0.15, 0.32 + i * 0.075, CONTROLLER.z + 0.285] });
  const monitor = createScreen(1.18, 0.98, 230);
  monitor.mesh.position.set(CONTROLLER.x + 0.15, 1.33, CONTROLLER.z + 0.286);
  root.add(monitor.mesh);
  const beaconMaterial = new MeshBasicMaterial({ toneMapped: false });
  const beacon = new Mesh(cylinder(0.09, 0.1, 0.17, 20), beaconMaterial);
  beacon.position.set(CONTROLLER.x + 0.6, 2.07, CONTROLLER.z);
  const beaconGlow = createGlow('#17c99a', 1, 0.7);
  beaconGlow.position.copy(beacon.position);
  root.add(beacon, beaconGlow);
  bench.add(box(1.5, 0.05, 0.1, 0.02), dark, { at: [-2.75, 0.065, -1.3], turn: [0, -0.62, 0] });
  const orders = new Track([new Vector3(-3.4, 0.16, -1.72), new Vector3(-2.2, 0.16, -0.85)]);
  const sparks = [0, 1, 2].map(() => {
    const spark = createSpark(0.32);
    root.add(spark.group);
    return spark;
  });

  // ─── The operator's joystick ──────────────────────────────────────────────
  bench.add(box(0.9, 0.62, 0.62, 0.05), dark, { at: [JOYSTICK.x, 0.35, JOYSTICK.z] });
  bench.add(box(0.98, 0.06, 0.7, 0.02), light, { at: [JOYSTICK.x, 0.69, JOYSTICK.z] });
  bench.add(cylinder(0.2, 0.24, 0.07, 28), steel, { at: [JOYSTICK.x, 0.75, JOYSTICK.z] });
  addPerson(bench, cloth, { shirt: '#2f6fd0', trousers: '#33415e', helmet: '#ffd23f' }, { at: [JOYSTICK.x - 0.72, 0.04, JOYSTICK.z + 0.25], turn: 1.9, size: 1.18, reach: 0.95 });
  root.add(bench.build(), panes.build({ cast: false, receive: false }));
  const stick = new Group();
  stick.position.set(JOYSTICK.x, 0.77, JOYSTICK.z);
  const knobMaterial = new MeshStandardMaterial({ roughness: 0.3, emissiveIntensity: 0.6 });
  const knob = new Mesh(ball(0.12, 22), knobMaterial);
  knob.position.y = 0.42;
  knob.castShadow = true;
  stick.add(new Model().add(cylinder(0.035, 0.045, 0.4, 14), steel, { at: [0, 0.2, 0] }).build(), knob);
  root.add(stick);
  addLabel('Joystick', new Vector3(JOYSTICK.x + 0.1, 1.5, JOYSTICK.z), 'showcase-label--dot');
  await breathe();

  // ─── The arm ──────────────────────────────────────────────────────────────
  const baseYaw = new Group();
  baseYaw.position.set(SHOULDER_POS.x, 0.44, 0);

  const turretBase = new Model();
  // Joint 1 housing + cooling-finned side servo + twin-clevis yoke fork
  turretBase.add(cylinder(0.66, 0.78, 0.28, 28), armOrange, { at: [0, 0.14, 0] });
  turretBase.add(cylinder(0.58, 0.64, 0.14, 28), carbon, { at: [0, 0.35, 0] });
  turretBase.add(box(0.64, 0.46, 0.76, 0.05), dark, { at: [-0.04, 0.62, 0] });
  // Side servo motor drum with dark fins
  turretBase.add(cylinder(0.16, 0.16, 0.44, 16), carbon, { at: [-0.36, 0.6, 0.36], turn: [Math.PI / 2, 0, 0] });
  // Twin clevis forks supporting the shoulder shaft
  for (const fz of [-0.32, 0.32]) {
    turretBase.add(box(0.46, 0.56, 0.12, 0.03), armOrange, { at: [0, 0.72, fz] });
  }
  turretBase.add(cylinder(0.28, 0.28, 0.86, 24), steel, { at: [0, 0.74, 0], turn: [Math.PI / 2, 0, 0] });
  baseYaw.add(turretBase.build());

  // Joint 1 glowing cyan collar ring
  const collarMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const j1Collar = new Mesh(new TorusGeometry(0.63, 0.022, 8, 48), collarMat);
  j1Collar.rotation.x = Math.PI / 2;
  j1Collar.position.y = 0.29;
  baseYaw.add(j1Collar);

  // Joint 2: Shoulder Pitch & Twin-Spar Sculpted Upper Arm
  const shoulderPivot = new Group();
  shoulderPivot.position.set(0, 0.74, 0); // World y = 0.44 + 0.74 = 1.18 === SHOULDER_POS.y

  const upperArm = new Model();
  // Dual-flange harmonic-drive shoulder drum
  upperArm.add(cylinder(0.32, 0.32, 0.44, 24), steel, { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0] });
  upperArm.add(cylinder(0.22, 0.22, 0.5, 20), dark, { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0] });
  // Twin sculpted orange structural spars flanking dark carbon spine
  for (const sz of [-0.14, 0.14]) {
    upperArm.add(box(L1 - 0.16, 0.22, 0.08, 0.03), armOrange, { at: [L1 / 2, 0, sz] });
  }
  upperArm.add(box(L1 - 0.26, 0.14, 0.18, 0.02), carbon, { at: [L1 / 2, 0, 0] });
  // Luminous cyan internal cable conduit strip along top edge
  upperArm.add(box(L1 - 0.5, 0.035, 0.04, 0.01), collarMat, { at: [L1 / 2, 0.14, 0] });
  // Elbow gearbox drum + counterweight cap
  upperArm.add(cylinder(0.26, 0.26, 0.46, 24), steel, { at: [L1, 0, 0], turn: [Math.PI / 2, 0, 0] });
  upperArm.add(cylinder(0.18, 0.18, 0.52, 20), armOrange, { at: [L1, 0, 0], turn: [Math.PI / 2, 0, 0] });
  shoulderPivot.add(upperArm.build());

  // Joint 3: Elbow Pitch & Stepped Machined Forearm (Joint 4 roll body)
  const elbowPivot = new Group();
  elbowPivot.position.set(L1, 0, 0);

  const wristOffset = 1.52;
  const forearm = new Model();
  // Rear counterbalance servo housing
  forearm.add(box(0.46, 0.3, 0.32, 0.04), dark, { at: [-0.08, 0.04, 0] });
  // Stepped cylindrical brushed-aluminum forearm tube + twin collar rings
  forearm.add(cylinder(0.125, 0.155, wristOffset - 0.2, 20), brushed, {
    at: [wristOffset / 2, 0, 0],
    turn: [0, 0, -Math.PI / 2],
  });
  forearm.add(cylinder(0.165, 0.165, 0.1, 20), dark, { at: [0.58, 0, 0], turn: [0, 0, -Math.PI / 2] });
  forearm.add(cylinder(0.15, 0.15, 0.1, 20), armOrange, { at: [1.14, 0, 0], turn: [0, 0, -Math.PI / 2] });
  // Wrist clevis joint drum
  forearm.add(cylinder(0.17, 0.17, 0.34, 20), steel, { at: [wristOffset, 0, 0], turn: [Math.PI / 2, 0, 0] });
  elbowPivot.add(forearm.build());

  // Joint 5 / 6 / stylus_pitch: Wrist Gimbal & Tapered Stainless Tool Probe
  const wristPivot = new Group();
  wristPivot.position.set(wristOffset, 0, 0);

  const stylusLen = L2 - wristOffset; // 0.70
  const stylus = new Model();
  stylus.add(box(0.24, 0.22, 0.24, 0.03), dark, { at: [0.1, 0, 0] });
  stylus.add(cylinder(0.12, 0.12, 0.07, 18), armOrange, { at: [0.24, 0, 0], turn: [0, 0, -Math.PI / 2] });
  stylus.add(cylinder(0.025, 0.072, stylusLen - 0.22, 16), steel, {
    at: [0.28 + (stylusLen - 0.22) / 2, 0, 0],
    turn: [0, 0, -Math.PI / 2],
  });
  wristPivot.add(stylus.build());

  const tipMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const tipBall = new Mesh(ball(0.058, 12), tipMat);
  tipBall.position.set(stylusLen, 0, 0);
  const tipGlow = createGlow('#38bdf8', 0.72, 0.9);
  tipGlow.position.copy(tipBall.position);
  wristPivot.add(tipBall, tipGlow);

  elbowPivot.add(wristPivot);
  shoulderPivot.add(elbowPivot);
  baseYaw.add(shoulderPivot);
  root.add(baseYaw);
  await breathe();

  // ─── The PIN panel ────────────────────────────────────────────────────────
  const panel = new Group();
  panel.position.copy(PANEL.at);
  panel.rotation.set(0, PANEL.turn, PANEL.lean);
  const housing = new Model();
  housing.add(box(0.3, 1.95, 2.24, 0.06), dark, { at: [0.12, 0.16, 0] });
  housing.add(box(0.06, 1.8, 2.08, 0.02), carbon, { at: [-0.04, 0.16, 0] });
  for (const side of [-1, 1]) housing.add(box(0.16, 1.9, 0.09, 0.025), steel, { at: [-0.03, 0.16, side * 1.07] });
  housing.add(box(0.04, 0.42, 1.76, 0.015), light, { at: [-0.075, 0.82, 0] });
  panel.add(housing.build());
  const stand = new Model();
  stand.add(box(1.1, 0.1, 1.7, 0.03), light, { at: [0.35, 0.09, 0] });
  stand.add(box(0.26, 0.9, 1.1, 0.04), steel, { at: [0.36, 0.55, 0] });
  const foot = stand.build();
  foot.position.set(PANEL.at.x, 0, PANEL.at.z);
  foot.rotation.y = PANEL.turn;
  root.add(foot);
  const display = createScreen(1.66, 0.34, 220);
  display.mesh.position.set(-0.1, 0.82, 0);
  display.mesh.rotation.y = -Math.PI / 2;
  panel.add(display.mesh);

  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const capShape = box(0.17, 0.5, 0.52, 0.05);
  const keys = Array.from({ length: 6 }, (_, index) => {
    const rest = new Vector3(-0.1, index < 3 ? 0.3 : -0.3, ((index % 3) - 1) * 0.64);
    const material = new MeshStandardMaterial({ roughness: 0.42, metalness: 0.1 });
    const cap = new Mesh(capShape, material);
    cap.castShadow = true;
    const digit = createScreen(0.4, 0.4, 260);
    digit.mesh.material.transparent = true;
    digit.mesh.rotation.y = -Math.PI / 2;
    digit.mesh.position.x = -0.088;
    digit.draw((ink, w, h) => write(ink, String(index + 1), w / 2, h * 0.54, h * 0.82, '#ffffff', { align: 'center' }));
    cap.add(digit.mesh);
    const target = new Mesh(box(0.42, 0.58, 0.62), hitMaterial);
    target.position.set(-0.16, rest.y, rest.z);
    target.userData.keyIndex = index;
    panel.add(cap, target);
    return { rest, material, cap, target, depth: 0, shine: 0 };
  });
  // A frame around the key the stylus points at.
  const aimMaterial = new MeshBasicMaterial({ transparent: true, toneMapped: false });
  const frame = new Model();
  for (const side of [-1, 1]) {
    frame.add(box(0.03, 0.03, 0.64, 0.008), aimMaterial, { at: [0, side * 0.295, 0] });
    frame.add(box(0.03, 0.62, 0.03, 0.008), aimMaterial, { at: [0, 0, side * 0.305] });
  }
  const aimFrame = frame.build({ cast: false, receive: false });
  panel.add(aimFrame);
  root.add(panel);
  root.updateMatrixWorld(true);
  await breathe();

  const trail = Array.from({ length: TRAIL }, () => {
    const dot = createSpark(0.24);
    dot.show(0);
    root.add(dot.group);
    return { dot, strength: 0 };
  });
  addLabel('MotionController', new Vector3(CONTROLLER.x + 0.15, 2.45, CONTROLLER.z), 'showcase-label--dot');
  addLabel('PIN panel', new Vector3(PANEL.at.x + 0.2, 2.75, PANEL.at.z), 'showcase-label--dot');

  // ─── State ────────────────────────────────────────────────────────────────
  const homePose = { yaw: 0.1, shoulder: 1.25, elbow: -1.75, wrist: 0.36 };
  const pose = { ...homePose };
  let goal = { ...homePose };
  /** Where the joystick has put the tip: across the panel and up or down. */
  const steer = { across: 0, up: 0 };
  let joyX = 0;
  let joyY = 0;
  let pointedKey = 1;
  let isSteering = false;
  let phase: 'idle' | 'approach' | 'press' | 'retract' = 'idle';
  let timer = 0;
  let queue: number[] = [];
  let typed: number[] = [];
  /** How many digits belong to this entry: 4 for the PIN, 1 for a single key. */
  let wanted = 0;
  let quiet = -2;
  let trailHead = 0;
  let trailClock = 0;
  let screenClock = 0;
  let said = '';
  let shown = '';
  const CYAN = new Color('#38bdf8');
  const ORANGE = new Color('#fb8b2c');
  const CALM = new Color('#17c99a');
  const KEY = new Color('#2f5fb3');
  const point = new Vector3();

  const placeAt = (y: number, z: number, away: number) => panel.localToWorld(point.set(-0.19 - away, y, z));
  const reachKey = (index: number, away: number) => solveArmIK(placeAt(keys[index].rest.y, keys[index].rest.z, away));
  const degrees = (angle: number) => `${Math.round(angle * 57.3)}°`;

  const say = (lead: string, text: string, tone: 'calm' | 'warn' | 'alert', meter: number) => {
    if (said === lead + text) return;
    said = lead + text;
    report({ lead, text, tone, meter });
  };
  const drawDisplay = (status = '') => {
    const digits = wanted === 4 ? Array.from({ length: 4 }, (_, i) => (typed[i] === undefined ? '_' : String(typed[i] + 1))).join(' ') : typed.length > 0 ? String(typed[typed.length - 1] + 1) : '';
    display.draw((ink, w, h) => {
      ink.fillStyle = '#071226';
      ink.fillRect(0, 0, w, h);
      write(ink, status || digits || 'ENTER PIN', w / 2, h * 0.54, h * 0.52, status ? '#5cf0c0' : '#6fd3ff', { align: 'center', font: MONO });
    });
  };
  const startKey = (index: number) => {
    isSteering = false;
    pointedKey = index;
    steer.across = keys[index].rest.z;
    steer.up = keys[index].rest.y;
    phase = 'approach';
    timer = 0.62;
    goal = reachKey(index, 0.4);
    say(`Moving to Key ${index + 1}`, `IK valid · J1 ${degrees(goal.yaw)} · J2 ${degrees(goal.shoulder)}`, 'warn', wanted === 4 ? typed.length / 4 : 0.3);
  };
  const enter = (digits: readonly number[]) => {
    typed = [];
    wanted = digits.length;
    queue = [...digits];
    drawDisplay();
    startKey(queue.shift()!);
  };
  const finish = () => {
    phase = 'idle';
    goal = { ...homePose };
    const isPin = wanted === 4;
    drawDisplay(isPin ? 'PIN OK' : '');
    say(isPin ? 'PIN verified' : `Key ${pointedKey + 1} pressed`, isPin ? 'Every move stayed inside the joint limits' : 'Stylus tip touched the panel', 'calm', 1);
  };
  const goHome = () => {
    joyX = joyY = 0;
    isSteering = false;
    phase = 'idle';
    queue = [];
    typed = [];
    wanted = 0;
    goal = { ...homePose };
    drawDisplay();
    say('Ready · Home', 'Drag joystick to steer arm or click any key', 'calm', 0);
  };
  goHome();

  return {
    root,
    view: { center: new Vector3(-0.1, 1.05, -0.1), width: 11.7, height: 7, azimuth: -0.36, polar: 1.06 },
    targets: keys.map((key) => key.target),
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    press: (hit) => {
      const index = hit?.object.userData.keyIndex as number | undefined;
      if (index === undefined) return;
      quiet = -12;
      enter([index]);
    },
    command: (name, value = 0, valueY = 0) => {
      quiet = -12;
      if (name === 'joy') {
        joyX = clamp(value, -1, 1);
        joyY = clamp(valueY, -1, 1);
        if (Math.hypot(joyX, joyY) <= 0.04) return;
        queue = [];
        phase = 'idle';
        isSteering = true;
      } else if (name === 'press') enter([pointedKey]);
      else if (name === 'pin') {
        joyX = joyY = 0;
        enter(PIN);
      } else if (name === 'home') goHome();
    },
    update: ({ time, delta, step, intro }) => {
      const force = Math.hypot(joyX, joyY);
      if (force > 0.04) {
        steer.across = clamp(steer.across + joyX * 1.7 * delta, -SIDEWAYS, SIDEWAYS);
        steer.up = clamp(steer.up + joyY * 1.4 * delta, LOWEST, HIGHEST);
        goal = solveArmIK(placeAt(steer.up, steer.across, 0.4));
        let nearest = Infinity;
        keys.forEach(({ rest }, i) => {
          const away = Math.hypot(rest.z - steer.across, rest.y - steer.up);
          if (away < nearest) [nearest, pointedKey] = [away, i];
        });
        say(`Joystick · Key ${pointedKey + 1}`, `J1 ${degrees(goal.yaw)} · J2 ${degrees(goal.shoulder)} · J3 ${degrees(goal.elbow)}`, 'warn', (steer.up - LOWEST) / (HIGHEST - LOWEST));
      } else if (phase === 'idle' && intro === 1) {
        // With nobody at the controls, the arm shows what it can do.
        quiet += step;
        if (quiet > PATIENCE) {
          quiet = 0;
          enter(PIN);
        }
      }

      if (phase !== 'idle' && delta > 0 && step === 0) {
        // Motion is paused: only the result is shown.
        typed = [...typed, ...(phase === 'approach' ? [pointedKey] : []), ...queue];
        queue = [];
        finish();
      } else if (phase !== 'idle') {
        timer -= step;
        if (timer <= 0 && phase === 'approach') {
          phase = 'press';
          timer = 0.34;
          goal = reachKey(pointedKey, -0.05);
        } else if (timer <= 0 && phase === 'press') {
          phase = 'retract';
          timer = 0.3;
          goal = reachKey(pointedKey, 0.4);
          keys[pointedKey].shine = 1;
          typed.push(pointedKey);
          drawDisplay();
          say(`Pressed Key ${pointedKey + 1}`, 'URDF limits OK · stylus_tip contacted panel', 'calm', typed.length / Math.max(1, wanted));
        } else if (timer <= 0) {
          const next = queue.shift();
          if (next === undefined) finish();
          else startKey(next);
        }
      }

      const speed = force > 0.04 ? 12 : phase === 'press' ? 14 : 7.5;
      pose.yaw += wrapAngle(goal.yaw - pose.yaw) * (1 - Math.exp(-speed * delta));
      pose.shoulder = approach(pose.shoulder, goal.shoulder, speed, delta);
      pose.elbow = approach(pose.elbow, goal.elbow, speed, delta);
      pose.wrist = approach(pose.wrist, goal.wrist, speed, delta);
      baseYaw.rotation.y = pose.yaw;
      shoulderPivot.rotation.z = pose.shoulder;
      elbowPivot.rotation.z = pose.elbow;
      wristPivot.rotation.z = pose.wrist;

      const isMoving = force > 0.04 || phase !== 'idle';
      const mood = force > 0.04 ? ORANGE : CYAN;
      stick.rotation.x = approach(stick.rotation.x, -joyY * 0.42, 14, delta);
      stick.rotation.z = approach(stick.rotation.z, -joyX * 0.42, 14, delta);
      knobMaterial.color.copy(mood);
      knobMaterial.emissive.copy(mood);
      tipMat.color.copy(mood);
      tipGlow.material.color.copy(mood);

      keys.forEach((key, i) => {
        const isDown = phase === 'press' && pointedKey === i && timer < 0.24;
        key.depth = approach(key.depth, isDown || (phase === 'retract' && pointedKey === i && timer > 0.2) ? 0.07 : 0, 20, delta);
        key.shine = Math.max(0, key.shine - (step || delta) * 1.1);
        key.cap.position.set(key.rest.x + key.depth, key.rest.y, key.rest.z);
        key.material.color.copy(KEY).lerp(CALM, Math.min(1, key.shine * 1.6));
        key.material.emissive.copy(key.material.color);
        key.material.emissiveIntensity = 0.25 + key.shine * 0.6;
      });
      aimFrame.position.set(-0.17, approach(aimFrame.position.y, keys[pointedKey].rest.y, 14, delta), approach(aimFrame.position.z, keys[pointedKey].rest.z, 14, delta));
      aimMaterial.color.copy(isMoving || isSteering ? ORANGE : CYAN);
      aimMaterial.opacity = isMoving || isSteering ? 1 : 0.4;
      beaconMaterial.color.copy(isMoving ? ORANGE : CALM);
      beaconGlow.material.color.copy(beaconMaterial.color);
      beaconGlow.scale.setScalar(0.95 + 0.25 * Math.sin(time * (isMoving ? 7 : 2.2)));
      sparks.forEach((spark, i) => {
        const share = (time * 1.1 + i / sparks.length) % 1;
        spark.show(isMoving ? Math.sin(share * Math.PI) * 1.3 : 0);
        spark.tint(mood);
        orders.at(share * orders.length, spark.group.position);
      });

      // The controller's screen shows the real angles of the arm.
      screenClock -= delta;
      if (screenClock <= 0) {
        screenClock = 0.08;
        const joints = [['J1', pose.yaw, 1.2], ['J2', pose.shoulder, 1.9], ['J3', pose.elbow, 2.55], ['J5', pose.wrist, 1.8]] as const;
        const key = joints.map(([, angle]) => degrees(angle)).join() + isMoving;
        if (key !== shown) {
          shown = key;
          monitor.draw((ink, w, h) => {
            ink.fillStyle = '#071226';
            ink.fillRect(0, 0, w, h);
            write(ink, isMoving ? 'MOVING' : 'READY', w * 0.07, h * 0.12, h * 0.105, isMoving ? '#ffb066' : '#5cf0c0', { font: MONO });
            write(ink, 'LIMITS OK', w * 0.94, h * 0.12, h * 0.075, '#8fa6cc', { font: MONO, align: 'right', weight: 500 });
            joints.forEach(([name, angle, limit], i) => {
              const y = h * (0.32 + i * 0.18);
              write(ink, name, w * 0.07, y, h * 0.09, '#ffffff', { font: MONO });
              ink.fillStyle = 'rgba(255, 255, 255, 0.13)';
              ink.fillRect(w * 0.24, y - h * 0.03, w * 0.46, h * 0.06);
              ink.fillStyle = '#38bdf8';
              const middle = w * 0.47;
              const width = clamp(angle / limit, -1, 1) * w * 0.23;
              ink.fillRect(Math.min(middle, middle + width), y - h * 0.03, Math.abs(width), h * 0.06);
              write(ink, degrees(angle), w * 0.94, y, h * 0.085, '#6fd3ff', { font: MONO, align: 'right' });
            });
          });
        }
      }

      trailClock += step;
      if (isMoving && trailClock > 0.045) {
        trailClock = 0;
        root.updateMatrixWorld(true);
        const entry = trail[trailHead];
        entry.dot.group.position.copy(wristPivot.localToWorld(point.set(stylusLen, 0, 0)));
        entry.dot.tint(mood);
        entry.strength = 0.75;
        trailHead = (trailHead + 1) % TRAIL;
      }
      for (const entry of trail) {
        entry.strength = Math.max(0, entry.strength - (step || delta) * 1.05);
        entry.dot.show(entry.strength);
      }
    },
  };
};

export default createArmScene;
