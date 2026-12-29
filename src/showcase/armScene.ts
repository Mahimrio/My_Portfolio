import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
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
  Model,
  Paint,
  Track,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

interface KeyCap {
  index: number;
  label: string;
  mesh: Mesh;
  mat: MeshStandardMaterial;
  pipMat: MeshBasicMaterial;
  target: Mesh;
  pressDepth: number;
  glowTimer: number;
  localRest: Vector3;
}

const SHOULDER_POS = new Vector3(-1.85, 1.18, 0);
const L1 = 2.3; // upper arm length along +X
const L2 = 2.22; // forearm + wrist + stylus tip reach along +X
const PANEL_POS = new Vector3(2.22, 1.06, 0);
const PANEL_TILT_Z = -0.2;
const PIN_SEQUENCE = [1, 4, 0, 5] as const; // Keys 2 -> 5 -> 1 -> 6 (0-indexed)
const TRAIL_COUNT = 10;

const wrapAngle = (diff: number) => {
  let a = (diff + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};

/** Exact planar 2-link analytical IK (elbow-up) targeting the stylus tip world point. */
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

/**
 * Vantage Arm Simulation — Upgraded Industrial 6-DOF Stylus Arm,
 * Live 3D Operator Joystick, Trajectory Trail & 3D 6-Key PIN Console.
 */
const createArmScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.8, [-5.5, 9.8, 5.8]);
  root.add(lights.group);

  // ─── Industrial Workbench Diorama & Safety Zone ───────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.6 });
  const deck = paint.coat(['#162644', '#dce6f4'], { roughness: 0.85 });
  const dark = paint.coat(['#0f1b2f', '#25344f'], { roughness: 0.36, metalness: 0.22 });
  const steel = paint.coat(['#a6bce0', '#b8c8df'], { roughness: 0.24, metalness: 0.78 });
  const brushed = paint.coat(['#cbd7ec', '#d7e2f1'], { roughness: 0.3, metalness: 0.66 });
  const armOrange = paint.coat(['#f97316', '#ea580c'], { roughness: 0.34, metalness: 0.28 });
  const carbon = paint.coat(['#162033', '#2d3b52'], { roughness: 0.5, metalness: 0.35 });
  const trim = paint.coat(['#4a6aa6', '#9db5da'], { roughness: 0.5 });
  const concrete = paint.coat(['#8ba3cb', '#f4f7fc'], { roughness: 0.6 });
  const caution = paint.coat(['#f59e0b', '#f59e0b'], { roughness: 0.48 });

  const bench = new Model();
  bench.add(box(11.4, 0.46, 8.2, 0.2), slab, { at: [0, -0.25, 0] });
  bench.add(box(10.8, 0.06, 7.6, 0.04), deck, { at: [0, 0.01, 0] });
  // Calibration grid lines across floor
  for (let gx = -4; gx <= 4; gx += 1.6) {
    bench.add(box(0.028, 0.014, 6.2, 0.004), trim, { at: [gx, 0.048, 0] });
  }
  for (let gz = -2.4; gz <= 2.4; gz += 1.6) {
    bench.add(box(8.8, 0.014, 0.028, 0.004), trim, { at: [0, 0.048, gz] });
  }
  // Caution edge segments along workbench front
  for (let i = 0; i < 6; i++) {
    bench.add(box(0.62, 0.02, 0.14, 0.005), i % 2 === 0 ? caution : dark, { at: [-2.0 + i * 0.85, 0.052, 3.35] });
  }
  // Heavy bolted circular mounting ring under the arm pedestal
  bench.add(cylinder(1.16, 1.28, 0.22, 32), dark, { at: [SHOULDER_POS.x, 0.15, 0] });
  bench.add(cylinder(0.96, 1.04, 0.16, 32), concrete, { at: [SHOULDER_POS.x, 0.34, 0] });
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    bench.add(cylinder(0.055, 0.055, 0.06, 6), steel, {
      at: [SHOULDER_POS.x + Math.cos(ba) * 1.05, 0.28, Math.sin(ba) * 1.05],
    });
  }
  // Back-left MotionController safety gate pillar
  bench.add(box(0.76, 0.18, 0.76, 0.025), concrete, { at: [-4.05, 0.13, -2.2] });
  bench.add(cylinder(0.18, 0.22, 1.48, 16), dark, { at: [-4.05, 0.96, -2.2] });
  bench.add(cylinder(0.24, 0.24, 0.08, 16), steel, { at: [-4.05, 1.72, -2.2] });
  await breathe();
  root.add(bench.build());

  // ─── Physical 3D Operator Joystick Console (front-left) ───────────────────
  const joyConsole = new Group();
  joyConsole.position.set(-4.05, 0.06, 2.05);
  const consoleModel = new Model();
  consoleModel.add(box(1.36, 0.26, 1.36, 0.05), dark, { at: [0, 0.13, 0] });
  consoleModel.add(box(1.16, 0.08, 1.16, 0.03), carbon, { at: [0, 0.28, 0] });
  consoleModel.add(cylinder(0.42, 0.48, 0.1, 24), steel, { at: [0, 0.34, 0] });
  consoleModel.add(cylinder(0.32, 0.34, 0.08, 24), dark, { at: [0, 0.41, 0] });
  joyConsole.add(consoleModel.build());

  const joyStickPivot = new Group();
  joyStickPivot.position.set(0, 0.42, 0);
  const stickShaft = new Mesh(cylinder(0.055, 0.065, 0.62, 12), steel);
  stickShaft.position.y = 0.31;
  const joyBallMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.35,
  });
  const joyBall = new Mesh(ball(0.16, 18), joyBallMat);
  joyBall.position.y = 0.66;
  const joyGlow = createGlow('#38bdf8', 0.85, 0.65);
  joyGlow.position.copy(joyBall.position);
  joyStickPivot.add(stickShaft, joyBall, joyGlow);
  joyConsole.add(joyStickPivot);
  root.add(joyConsole);
  addLabel('Joystick', new Vector3(-4.05, 1.48, 2.05), 'showcase-label--dot');

  const gateBeaconMat = new MeshBasicMaterial({ color: '#2ee6b6', toneMapped: false });
  const gateBeacon = new Mesh(ball(0.18, 16), gateBeaconMat);
  gateBeacon.position.set(-4.05, 1.94, -2.2);
  const gateGlow = createGlow('#2ee6b6', 1.3, 0.65);
  gateGlow.position.copy(gateBeacon.position);
  root.add(gateBeacon, gateGlow);

  // Command arc pulses from MotionController pillar to arm base while steering
  const cmdTrack = new Track([
    new Vector3(-4.05, 1.65, -2.2),
    new Vector3(-3.0, 1.95, -1.05),
    new Vector3(SHOULDER_POS.x, 0.75, 0),
  ]);
  const cmdPulses = Array.from({ length: 4 }, () => {
    const p = createGlow('#38bdf8', 0.32, 0.85);
    p.visible = false;
    root.add(p);
    return p;
  });

  // ─── Industrial 6-DOF Articulated Stylus Arm ──────────────────────────────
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

  // ─── Upgraded 3D 6-Key Industrial PIN Console ─────────────────────────────
  const panelGroup = new Group();
  panelGroup.position.copy(PANEL_POS);
  panelGroup.rotation.z = PANEL_TILT_Z;

  const consoleStand = new Model();
  consoleStand.add(box(0.84, 0.16, 2.38, 0.03), dark, { at: [0.18, -0.94, 0] });
  consoleStand.add(box(0.36, 1.04, 1.84, 0.03), steel, { at: [0.18, -0.45, 0] });
  // Machined aluminum enclosure with protective side rails
  consoleStand.add(box(0.28, 1.5, 2.32, 0.045), dark, { at: [0.12, 0.06, 0] });
  consoleStand.add(box(0.08, 1.32, 2.12, 0.02), carbon, { at: [-0.02, 0.04, 0] });
  for (const rz of [-1.08, 1.08]) {
    consoleStand.add(box(0.18, 1.44, 0.1, 0.02), steel, { at: [-0.02, 0.06, rz] });
  }
  panelGroup.add(consoleStand.build());

  // Top LED status strip across the PIN panel
  const panelLedMat = new MeshBasicMaterial({ color: '#2ee6b6', toneMapped: false });
  const panelLed = new Mesh(box(0.06, 0.065, 1.68, 0.015), panelLedMat);
  panelLed.position.set(-0.04, 0.68, 0);
  panelGroup.add(panelLed);

  const hitMat = new MeshBasicMaterial({ visible: false });
  const keyCaps: KeyCap[] = [];
  const rows = [0.3, -0.28];
  const cols = [-0.62, 0, 0.62];
  let idx = 0;

  for (const ry of rows) {
    for (const cz of cols) {
      const mat = new MeshStandardMaterial({
        color: '#1e3a5f',
        emissive: '#38bdf8',
        emissiveIntensity: 0.22,
        roughness: 0.3,
        metalness: 0.35,
      });
      const mesh = new Mesh(box(0.18, 0.44, 0.48, 0.045), mat);
      const localRest = new Vector3(-0.1, ry, cz);
      mesh.position.copy(localRest);

      const pipMat = new MeshBasicMaterial({ color: '#7dd3fc', toneMapped: false });
      const pip = new Mesh(box(0.03, 0.055, 0.18, 0.01), pipMat);
      pip.position.set(-0.095, 0.11, 0);
      mesh.add(pip);

      const target = new Mesh(box(0.4, 0.5, 0.54), hitMat);
      target.position.set(-0.16, ry, cz);
      target.userData.keyIndex = idx;

      panelGroup.add(mesh, target);
      keyCaps.push({
        index: idx,
        label: `Key ${idx + 1}`,
        mesh,
        mat,
        pipMat,
        target,
        pressDepth: 0,
        glowTimer: 0,
        localRest,
      });
      idx++;
    }
  }

  root.add(panelGroup);
  root.updateMatrixWorld(true);

  // Target reticle ring hovering subtly on the active/nearest key face
  const reticleMat = new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false });
  const reticle = new Mesh(new TorusGeometry(0.32, 0.018, 8, 32), reticleMat);
  reticle.rotation.y = Math.PI / 2;
  panelGroup.add(reticle);

  // Glowing floor reach ring under arm pedestal
  const baseRing = new Mesh(
    new TorusGeometry(1.3, 0.024, 8, 48),
    new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45, toneMapped: false })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(SHOULDER_POS.x, 0.05, 0);
  root.add(baseRing);

  // Live stylus breadcrumb trail
  const trailDots = Array.from({ length: TRAIL_COUNT }, () => {
    const dot = createGlow('#38bdf8', 0.22, 0);
    root.add(dot);
    return dot;
  });
  let trailHead = 0;
  let trailClock = 0;

  addLabel('6-DOF Arm', new Vector3(SHOULDER_POS.x, 2.75, 0), 'showcase-label--dot');
  addLabel('6-Key Panel', new Vector3(PANEL_POS.x, 2.15, 0), 'showcase-label--dot');
  addLabel('MotionController', new Vector3(-4.05, 2.45, -2.2), 'showcase-label--dot');

  // ─── Controller State (Manual Joystick + Auto PIN + Click-Key) ────────────
  const homePose = { yaw: 0, shoulder: 1.05, elbow: -1.78, wrist: 0.58 };
  const currentPose = { ...homePose };
  let targetPose = { ...homePose };

  const manualTarget = new Vector3(1.62, 1.05, 0);
  let joyX = 0;
  let joyY = 0;
  let isManual = false;
  let activeKeyIdx: number | null = null;
  let highlightedKeyIdx = 1;
  let phase: 'idle' | 'approach' | 'press' | 'retract' = 'idle';
  let phaseTimer = 0;
  let pinQueue: number[] = [];
  let lastKey = '';

  const colorCyan = new Color('#38bdf8');
  const colorOrange = new Color('#fb923c');
  const colorCalm = new Color('#2ee6b6');
  const colorKeyIdle = new Color('#1e3a5f');
  const tmpPt = new Vector3();
  const tipWorld = new Vector3();

  const getKeyWorld = (keyIdx: number, standoff: number) => {
    const rest = keyCaps[keyIdx].localRest;
    tmpPt.set(rest.x - standoff, rest.y, rest.z);
    return panelGroup.localToWorld(tmpPt).clone();
  };

  const findNearestKey = (worldPt: Vector3) => {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < keyCaps.length; i++) {
      const kPos = getKeyWorld(i, 0);
      const d = kPos.distanceToSquared(worldPt);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  };

  const syncReport = (lead: string, text: string, tone: 'calm' | 'warn' | 'alert', meter: number) => {
    const key = `${lead}|${text}`;
    if (key === lastKey) return;
    lastKey = key;
    report({ lead, text, tone, meter });
  };

  const queueKeyPress = (keyIdx: number) => {
    isManual = false;
    activeKeyIdx = keyIdx;
    highlightedKeyIdx = keyIdx;
    phase = 'approach';
    phaseTimer = 0.68;
    const goal = getKeyWorld(keyIdx, 0.42);
    manualTarget.copy(goal);
    targetPose = solveArmIK(goal);
    syncReport(
      `Moving to Key ${keyIdx + 1}`,
      `IK valid · J1 ${(targetPose.yaw * 57.3).toFixed(0)}° · J2 ${(targetPose.shoulder * 57.3).toFixed(0)}°`,
      'warn',
      (keyIdx + 1) / 6
    );
  };

  syncReport('Ready · Home', 'Drag joystick to steer arm or click any key', 'calm', 0);

  return {
    root,
    view: {
      center: new Vector3(-0.1, 1.38, 0),
      width: 11.9,
      height: 5.7,
      azimuth: 0.34,
      polar: 1.04,
    },
    targets: keyCaps.map((k) => k.target),
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    press: (hit) => {
      const keyIdx = hit?.object.userData.keyIndex;
      if (typeof keyIdx !== 'number') return;
      pinQueue = [];
      queueKeyPress(keyIdx);
    },
    command: (name, value = 0, valueY = 0) => {
      if (name === 'joy') {
        joyX = clamp(value, -1, 1);
        joyY = clamp(valueY, -1, 1);
        if (Math.hypot(joyX, joyY) > 0.04) {
          pinQueue = [];
          phase = 'idle';
          activeKeyIdx = null;
          isManual = true;
        }
      } else if (name === 'press') {
        pinQueue = [];
        queueKeyPress(highlightedKeyIdx);
      } else if (name === 'pin') {
        joyX = 0;
        joyY = 0;
        pinQueue = [...PIN_SEQUENCE];
        const first = pinQueue.shift();
        if (typeof first === 'number') queueKeyPress(first);
      } else if (name === 'home') {
        joyX = 0;
        joyY = 0;
        isManual = false;
        pinQueue = [];
        activeKeyIdx = null;
        phase = 'idle';
        manualTarget.set(1.62, 1.05, 0);
        targetPose = { ...homePose };
        syncReport('Ready · Home', 'Drag joystick to steer arm or click any key', 'calm', 0);
      }
    },
    update: ({ time, delta, step }) => {
      const joyMag = Math.hypot(joyX, joyY);

      // Direct joystick steering (works even while motion is paused via delta)
      if (joyMag > 0.04) {
        manualTarget.z = clamp(manualTarget.z + joyX * 2.15 * delta, -1.15, 1.15);
        manualTarget.y = clamp(manualTarget.y + joyY * 1.7 * delta, 0.44, 1.98);
        manualTarget.x = 1.66 - Math.abs(manualTarget.z) * 0.08;
        targetPose = solveArmIK(manualTarget);
        highlightedKeyIdx = findNearestKey(manualTarget);
        syncReport(
          `Joystick · Key ${highlightedKeyIdx + 1}`,
          `J1 ${(targetPose.yaw * 57.3).toFixed(0)}° · J2 ${(targetPose.shoulder * 57.3).toFixed(0)}° · J3 ${(targetPose.elbow * 57.3).toFixed(0)}°`,
          'warn',
          (manualTarget.y - 0.44) / 1.54
        );
      }

      // Advance autonomous press / PIN sequence
      if (phase !== 'idle' && activeKeyIdx !== null && (step > 0 || !isManual)) {
        const dt = step > 0 ? step : delta;
        phaseTimer -= dt;
        if (phase === 'approach' && phaseTimer <= 0) {
          phase = 'press';
          phaseTimer = 0.4;
          targetPose = solveArmIK(getKeyWorld(activeKeyIdx, 0.04));
          keyCaps[activeKeyIdx].glowTimer = 0.72;
          syncReport(
            `Pressed Key ${activeKeyIdx + 1}`,
            'URDF limits OK · stylus_tip contacted panel',
            'calm',
            (activeKeyIdx + 1) / 6
          );
        } else if (phase === 'press' && phaseTimer <= 0) {
          phase = 'retract';
          phaseTimer = 0.44;
          targetPose = solveArmIK(getKeyWorld(activeKeyIdx, 0.48));
        } else if (phase === 'retract' && phaseTimer <= 0) {
          const next = pinQueue.shift();
          if (typeof next === 'number') {
            queueKeyPress(next);
          } else {
            activeKeyIdx = null;
            phase = 'idle';
            targetPose = { ...homePose };
            syncReport('PIN verified', 'MotionController sequence complete', 'calm', 1);
          }
        }
      }

      // Smooth shortest-angle joint blending
      const blendRate = joyMag > 0.04 ? 12 : 8;
      currentPose.yaw = currentPose.yaw + wrapAngle(targetPose.yaw - currentPose.yaw) * (1 - Math.exp(-blendRate * delta));
      currentPose.shoulder = approach(currentPose.shoulder, targetPose.shoulder, blendRate, delta);
      currentPose.elbow = approach(currentPose.elbow, targetPose.elbow, blendRate, delta);
      currentPose.wrist = approach(currentPose.wrist, targetPose.wrist, blendRate, delta);

      baseYaw.rotation.y = currentPose.yaw;
      shoulderPivot.rotation.z = currentPose.shoulder;
      elbowPivot.rotation.z = currentPose.elbow;
      wristPivot.rotation.z = currentPose.wrist;

      // Mirror virtual joystick onto physical 3D operator joystick console
      joyStickPivot.rotation.x = approach(joyStickPivot.rotation.x, joyX * 0.44, 14, delta);
      joyStickPivot.rotation.z = approach(joyStickPivot.rotation.z, -joyY * 0.44, 14, delta);
      const joyActiveColor = joyMag > 0.04 ? colorOrange : colorCyan;
      joyBallMat.color.lerp(joyActiveColor, 1 - Math.exp(-10 * delta));
      joyBallMat.emissive.copy(joyBallMat.color);
      joyGlow.material.color.copy(joyBallMat.color);
      joyGlow.scale.setScalar(joyMag > 0.04 ? 1.15 : 0.72);

      // Update key cap depression, glow pips & reticle
      keyCaps.forEach((cap) => {
        const depressing = phase === 'press' && activeKeyIdx === cap.index;
        cap.pressDepth = approach(cap.pressDepth, depressing ? 0.08 : 0, 14, delta);
        cap.glowTimer = Math.max(0, cap.glowTimer - (step > 0 ? step : delta));
        cap.mesh.position.x = cap.localRest.x + cap.pressDepth;
        const isSelected = cap.index === highlightedKeyIdx && (isManual || activeKeyIdx !== null);
        const lit = cap.glowTimer > 0.02 || activeKeyIdx === cap.index;
        cap.mat.color.lerp(lit ? colorCalm : isSelected ? colorOrange : colorKeyIdle, 1 - Math.exp(-10 * delta));
        cap.mat.emissive.copy(cap.glowTimer > 0.02 ? colorCalm : isSelected ? colorOrange : colorCyan);
        cap.mat.emissiveIntensity = cap.glowTimer > 0.02 ? 1.2 : isSelected ? 0.72 : 0.22;
        cap.pipMat.color.copy(cap.glowTimer > 0.02 ? colorCalm : isSelected ? colorOrange : colorCyan);
      });

      const retTarget = keyCaps[highlightedKeyIdx].localRest;
      reticle.position.set(retTarget.x - 0.14, retTarget.y, retTarget.z);
      reticle.scale.setScalar(1 + Math.sin(time * 4.5) * 0.08);
      reticleMat.color.copy(phase === 'press' ? colorCalm : joyMag > 0.04 ? colorOrange : colorCyan);
      reticleMat.opacity = isManual || activeKeyIdx !== null ? 0.78 : 0.34;

      // Update panel LED bar & safety beacon
      const activeColor = phase === 'press' ? colorCalm : joyMag > 0.04 ? colorOrange : colorCalm;
      panelLedMat.color.copy(activeColor);
      gateBeaconMat.color.copy(joyMag > 0.04 ? colorOrange : colorCalm);
      gateGlow.material.color.copy(gateBeaconMat.color);
      gateGlow.scale.setScalar(1.18 + 0.22 * Math.sin(time * (joyMag > 0.04 ? 5.5 : 2.2)));

      // Command arc pulses from MotionController during active movement
      const moving = joyMag > 0.04 || phase !== 'idle';
      cmdPulses.forEach((pulse, i) => {
        pulse.visible = moving;
        if (!moving) return;
        cmdTrack.at(((time * 0.95 + i / cmdPulses.length) % 1) * cmdTrack.length, pulse.position);
        pulse.material.color.copy(joyMag > 0.04 ? colorOrange : colorCyan);
      });

      // Stylus tip breadcrumb trail
      trailClock += delta;
      if (moving && trailClock >= 0.055) {
        trailClock = 0;
        root.updateMatrixWorld(true);
        tipWorld.set(stylusLen, 0, 0);
        wristPivot.localToWorld(tipWorld);
        const dot = trailDots[trailHead];
        dot.position.copy(tipWorld);
        dot.material.opacity = 0.65;
        dot.material.color.copy(joyMag > 0.04 ? colorOrange : colorCyan);
        trailHead = (trailHead + 1) % TRAIL_COUNT;
      }
      trailDots.forEach((dot) => {
        dot.material.opacity = Math.max(0, dot.material.opacity - delta * 0.85);
        dot.visible = dot.material.opacity > 0.02;
      });
    },
  };
};

export default createArmScene;
