import {
  Color,
  Group,
  IcosahedronGeometry,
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
  mix,
  Model,
  Paint,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

const BAYS = [
  { name: 'Bay A', at: new Vector3(2.4, 0, -2.0) },
  { name: 'Bay B', at: new Vector3(2.9, 0, 0.25) },
  { name: 'Bay C', at: new Vector3(2.2, 0, 2.05) },
] as const;

const SPRAY_RANGE = 2.4;
const BOT_SPEED = 2.1;
const TURN_SPEED = 4.6;
const WATER_DROPS = 18;

const wrapAngle = (diff: number) => {
  let a = (diff + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};

/**
 * Fire Fighting Bot — Autonomous Arduino 4WD Robot 3D Showcase.
 * Click anywhere on the test arena (or press Spark fire) to ignite a flame.
 * The robot senses direction with 3 IR flame sensors, steers into spray range,
 * aims its servo turret, and suppresses the fire with an arcing water jet.
 */
const createFirebotScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.6, [-5.5, 9.5, 5.5]);
  root.add(lights.group);

  // ─── Robotics Lab Test Arena Base ─────────────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.64 });
  const floor = paint.coat(['#16243d', '#dbe4f2'], { roughness: 0.85 });
  const tileAlt = paint.coat(['#1d2e4c', '#e6edf8'], { roughness: 0.86 });
  const dark = paint.coat(['#0f1b2e', '#263650'], { roughness: 0.42 });
  const trim = paint.coat(['#4a6aa6', '#9db5da'], { roughness: 0.52 });
  const caution = paint.coat(['#f59e0b', '#f59e0b'], { roughness: 0.5 });
  const metal = paint.coat(['#9eb4da', '#aebfd9'], { roughness: 0.28, metalness: 0.72 });

  const base = new Model();
  base.add(box(11.4, 0.46, 8.2, 0.2), slab, { at: [0, -0.25, 0] });
  base.add(box(10.8, 0.06, 7.6, 0.04), floor, { at: [0, 0.01, 0] });
  // Subtle checkered lab tiles
  for (let ix = -4; ix <= 4; ix += 2) {
    for (let iz = -2; iz <= 2; iz += 2) {
      if ((ix + iz) % 4 === 0) {
        base.add(box(1.72, 0.014, 1.72, 0.008), tileAlt, { at: [ix * 0.96, 0.042, iz * 0.96] });
      }
    }
  }
  // Caution boundary stripes along front & back edges
  for (let i = 0; i < 10; i++) {
    const cx = -4.5 + i;
    base.add(box(0.56, 0.022, 0.14, 0.006), i % 2 === 0 ? caution : dark, { at: [cx, 0.05, 3.45] });
    base.add(box(0.56, 0.022, 0.14, 0.006), i % 2 === 0 ? caution : dark, { at: [cx, 0.05, -3.45] });
  }
  // Test Bay markers (Bay A / Bay B / Bay C)
  const bayRingMat = paint.coat(['#38bdf8', '#2563eb'], { roughness: 0.4, opacity: 0.35 });
  for (const bay of BAYS) {
    const ring = new Mesh(new TorusGeometry(0.68, 0.028, 8, 36), bayRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bay.at.x, 0.055, bay.at.z);
    root.add(ring);
    base.add(box(0.32, 0.08, 0.32, 0.015), dark, { at: [bay.at.x, 0.08, bay.at.z] });
  }
  // Corner sensor bollards
  for (const bx of [-4.95, 4.95]) {
    for (const bz of [-3.35, 3.35]) {
      base.add(cylinder(0.08, 0.1, 0.42, 12), trim, { at: [bx, 0.25, bz] });
      base.add(cylinder(0.06, 0.06, 0.08, 12), caution, { at: [bx, 0.48, bz] });
    }
  }
  await breathe();
  root.add(base.build());

  // Click target across the whole arena floor
  const hitMat = new MeshBasicMaterial({ visible: false });
  const arenaTarget = new Mesh(box(10.2, 0.16, 7.0), hitMat);
  arenaTarget.position.set(0, 0.08, 0);
  root.add(arenaTarget);

  // ─── Autonomous 4WD Arduino Fire-Fighting Robot ───────────────────────────
  const botGroup = new Group();
  botGroup.position.set(-2.5, 0.06, 0.2);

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
  const botLabel = addLabel('Arduino Bot', new Vector3(botGroup.position.x, 1.56, botGroup.position.z), 'showcase-label--dot');
  await breathe();

  // ─── Dynamic 3D Fire, Embers & Steam ──────────────────────────────────────
  const fireGroup = new Group();
  fireGroup.position.copy(BAYS[1].at);

  const outerFlameMat = new MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.9, toneMapped: false });
  const midFlameMat = new MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.92, toneMapped: false });
  const coreFlameMat = new MeshBasicMaterial({ color: '#fef08a', toneMapped: false });

  const flameTongues: Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tongue = new Mesh(new IcosahedronGeometry(i === 0 ? 0.34 : 0.24, 0), i === 0 ? midFlameMat : outerFlameMat);
    tongue.position.set(Math.cos(a) * (i === 0 ? 0 : 0.22), 0.36, Math.sin(a) * (i === 0 ? 0 : 0.22));
    tongue.scale.set(0.85, 1.55, 0.85);
    fireGroup.add(tongue);
    flameTongues.push(tongue);
  }
  const coreFlame = new Mesh(new IcosahedronGeometry(0.2, 0), coreFlameMat);
  coreFlame.scale.set(0.85, 1.35, 0.85);
  coreFlame.position.y = 0.26;
  fireGroup.add(coreFlame);

  const fireGlow = createGlow('#f97316', 2.4, 0.78);
  fireGlow.position.y = 0.45;
  const steamGlow = createGlow('#bae6fd', 1.8, 0);
  steamGlow.position.y = 0.65;
  const fireRingMat = new MeshBasicMaterial({ color: '#ff4257', transparent: true, opacity: 0.7, toneMapped: false, depthWrite: false });
  const fireRing = new Mesh(new TorusGeometry(0.75, 0.025, 8, 40), fireRingMat);
  fireRing.rotation.x = Math.PI / 2;
  fireRing.position.y = 0.06;
  fireGroup.add(fireGlow, steamGlow, fireRing);

  const embers = Array.from({ length: 6 }, (_, i) => {
    const e = createGlow(i % 2 === 0 ? '#fde047' : '#fb923c', 0.22, 0.9);
    fireGroup.add(e);
    return e;
  });

  root.add(fireGroup);
  const fireLabel = addLabel('Flame · 100%', new Vector3(fireGroup.position.x, 1.55, fireGroup.position.z), 'showcase-label--dot');
  fireLabel.element.dataset.tone = 'alert';

  // ─── Parabolic Water Jet Droplets ─────────────────────────────────────────
  const dropMat = new MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.9, toneMapped: false });
  const dropGeo = ball(0.055, 8);
  const waterDrops = Array.from({ length: WATER_DROPS }, () => {
    const mesh = new Mesh(dropGeo, dropMat);
    mesh.visible = false;
    root.add(mesh);
    return mesh;
  });
  const splashGlow = createGlow('#7dd3fc', 1.1, 0);
  root.add(splashGlow);

  // ─── Autonomous Simulation State ──────────────────────────────────────────
  const colorCalm = new Color('#2ee6b6');
  const colorCyan = new Color('#38bdf8');
  const colorAlert = new Color('#ff4257');
  const nozzleWorld = new Vector3();
  const targetPoint = new Vector3();
  const dirVec = new Vector3();

  let bayIndex = 1; // Starts at Bay B
  let firePos = BAYS[1].at.clone();
  let fireIntensity = 1; // 0..1
  let activeBayName: string = BAYS[1].name;
  let holdPosition = false;
  let manualSprayTimer = 0;
  let steamAmount = 0;
  let heading = 0;
  let turretYaw = 0;
  let wheelAngle = 0;
  let lastReportedKey = '';

  const sparkFire = (pos: Vector3, label: string) => {
    firePos = pos.clone();
    firePos.x = clamp(firePos.x, -3.8, 3.8);
    firePos.z = clamp(firePos.z, -2.6, 2.6);
    firePos.y = 0;
    fireIntensity = 1;
    steamAmount = 0;
    activeBayName = label;
    fireGroup.position.copy(firePos);
    lastReportedKey = '';
  };

  const syncReport = (mode: 'clear' | 'approaching' | 'spraying' | 'holding' | 'testing') => {
    const pct = Math.round(fireIntensity * 100);
    const key = `${mode}|${Math.round(pct / 5)}|${holdPosition}|${activeBayName}`;
    if (key === lastReportedKey) return;
    lastReportedKey = key;

    const active = holdPosition ? ['hold'] : [];
    if (fireIntensity > 0.02) {
      fireLabel.element.style.opacity = '';
      fireLabel.element.textContent = `Flame · ${pct}%`;
      fireLabel.element.dataset.tone = 'alert';
    } else {
      fireLabel.element.style.opacity = '0';
    }

    if (mode === 'testing') {
      report({ lead: 'Pump test active', text: 'Manual relay burst · Tank pressurized', tone: 'calm', meter: 0, active });
    } else if (mode === 'spraying') {
      report({ lead: 'Pump active', text: `Suppressing ${activeBayName} · ${pct}% flame remaining`, tone: 'warn', meter: fireIntensity, active });
    } else if (mode === 'holding') {
      report({ lead: 'Position held', text: `Sensors locked on ${activeBayName} (${pct}%)`, tone: 'alert', meter: fireIntensity, active });
    } else if (mode === 'approaching') {
      report({ lead: 'Flame detected', text: `IR sensors locked · Approaching ${activeBayName}`, tone: 'alert', meter: fireIntensity, active });
    } else {
      report({ lead: 'Sensors clear', text: 'Autonomous patrol idle · Click arena to spark', tone: 'calm', meter: 0, active });
    }
  };

  syncReport('approaching');

  return {
    root,
    groundHeight: 0.06,
    view: {
      center: new Vector3(0.2, 0.9, 0),
      width: 11.9,
      height: 5.7,
      azimuth: 0.36,
      polar: 1.03,
    },
    targets: [arenaTarget],
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    press: (_hit, ground) => {
      if (!ground) return;
      sparkFire(new Vector3(ground.x, 0, ground.z), 'arena target');
      syncReport(holdPosition ? 'holding' : 'approaching');
    },
    command: (name) => {
      if (name === 'ignite') {
        bayIndex = (bayIndex + 1) % BAYS.length;
        sparkFire(BAYS[bayIndex].at, BAYS[bayIndex].name);
        syncReport(holdPosition ? 'holding' : 'approaching');
      } else if (name === 'hold') {
        holdPosition = !holdPosition;
        lastReportedKey = '';
      } else if (name === 'spray') {
        manualSprayTimer = 2.2;
        lastReportedKey = '';
      }
    },
    update: ({ time, delta, step }) => {
      const hasFire = fireIntensity > 0.015;
      manualSprayTimer = Math.max(0, manualSprayTimer - step);

      dirVec.subVectors(firePos, botGroup.position);
      dirVec.y = 0;
      const dist = dirVec.length();
      const angleToFire = Math.atan2(-dirVec.z, dirVec.x);

      let movingSpeed = 0;
      let spraying = manualSprayTimer > 0;
      let mode: 'clear' | 'approaching' | 'spraying' | 'holding' | 'testing' = 'clear';

      if (hasFire) {
        if (!holdPosition && dist > SPRAY_RANGE) {
          const turnDiff = wrapAngle(angleToFire - heading);
          heading += Math.sign(turnDiff) * Math.min(Math.abs(turnDiff), TURN_SPEED * step);
          if (Math.abs(turnDiff) < 0.7) {
            movingSpeed = BOT_SPEED;
            botGroup.position.x = clamp(botGroup.position.x + Math.cos(heading) * movingSpeed * step, -4.0, 4.0);
            botGroup.position.z = clamp(botGroup.position.z - Math.sin(heading) * movingSpeed * step, -2.7, 2.7);
          }
          mode = 'approaching';
        } else if (dist <= SPRAY_RANGE + 0.15) {
          const turnDiff = wrapAngle(angleToFire - heading);
          heading += Math.sign(turnDiff) * Math.min(Math.abs(turnDiff), TURN_SPEED * step);
          spraying = true;
          fireIntensity = Math.max(0, fireIntensity - step * 0.34);
          if (fireIntensity <= 0.015) {
            fireIntensity = 0;
            steamAmount = 1;
          }
          mode = 'spraying';
        } else {
          mode = 'holding';
        }
        // Aim servo turret toward fire in local bot frame
        const localGoal = wrapAngle(angleToFire - heading);
        turretYaw = approach(turretYaw, clamp(localGoal, -0.85, 0.85), 8, delta);
      } else {
        // Gentle sensor sweep while idle
        turretYaw = approach(turretYaw, Math.sin(time * 1.1) * 0.45, 3, delta);
        mode = spraying ? 'testing' : 'clear';
      }

      botGroup.rotation.y = heading;
      turretGroup.rotation.y = turretYaw;

      // Spin 4 wheels proportionally to linear speed
      wheelAngle -= movingSpeed * step * 4.5;
      wheelMeshes.forEach((wheel) => {
        wheel.rotation.z = wheelAngle;
      });

      // Keep moving labels synced over bot and flame
      botLabel.position.set(botGroup.position.x, 1.56, botGroup.position.z);
      fireLabel.position.set(firePos.x, 0.9 + fireIntensity * 0.72, firePos.z);

      // IR flame sensors light up red/orange toward fire angle
      const rel = hasFire ? wrapAngle(angleToFire - heading) : 0;
      let anySensorLit = false;
      sensorMats.forEach((mat, i) => {
        if (!hasFire) {
          mat.color.copy(colorCyan);
          return;
        }
        const sensorBearing = i === 0 ? 0.45 : i === 2 ? -0.45 : 0;
        const lit = Math.abs(rel - sensorBearing) < 0.65;
        if (lit) anySensorLit = true;
        mat.color.copy(lit ? colorAlert : colorCyan);
      });
      sensorGlow.material.opacity = anySensorLit ? 0.48 + 0.24 * Math.sin(time * 10) : 0;

      // Heartbeat & pump LEDs
      heartLedMat.color.copy(Math.sin(time * 5) > 0 ? colorCalm : new Color('#0f766e'));
      pumpLedMat.color.copy(spraying ? colorCyan : new Color('#1e3a8a'));

      // Dynamic fire flames, embers & steam
      fireGroup.visible = hasFire || steamAmount > 0.02;
      if (hasFire) {
        const flicker = 0.86 + Math.sin(time * 14) * 0.1 + Math.cos(time * 9.3) * 0.07;
        const s = Math.max(0.15, fireIntensity) * flicker;
        flameTongues.forEach((tongue, i) => {
          tongue.scale.set(0.8 * s, (1.4 + 0.3 * Math.sin(time * 11 + i * 1.9)) * s, 0.8 * s);
          tongue.position.y = 0.28 * s;
          tongue.visible = true;
        });
        coreFlame.scale.set(0.78 * s, 1.25 * s, 0.78 * s);
        coreFlame.position.y = 0.22 * s;
        coreFlame.visible = true;
        fireGlow.scale.setScalar(2.4 * s);
        fireGlow.material.opacity = 0.72 * fireIntensity;
        fireRing.visible = true;
        fireRing.scale.setScalar(0.85 + ((time * 0.9) % 1) * 0.35);
        fireRingMat.opacity = (1 - ((time * 0.9) % 1)) * 0.8 * fireIntensity;
        embers.forEach((ember, i) => {
          const age = (time * 1.3 + i / embers.length) % 1;
          ember.visible = true;
          ember.position.set(Math.sin(i * 3.1 + time * 2.5) * 0.35 * age, 0.3 + age * 1.45 * fireIntensity, Math.cos(i * 2.4 + time * 2) * 0.35 * age);
          ember.material.opacity = (1 - age) * 0.9 * fireIntensity;
        });
      } else {
        flameTongues.forEach((t) => (t.visible = false));
        coreFlame.visible = false;
        fireGlow.material.opacity = 0;
        fireRing.visible = false;
        embers.forEach((e) => (e.visible = false));
      }

      steamAmount = approach(steamAmount, 0, 1.2, step);
      steamGlow.material.opacity = steamAmount * 0.65;
      steamGlow.scale.setScalar(mix(1.2, 2.6, 1 - steamAmount));

      // Parabolic water spray jet
      if (spraying) {
        const totalYaw = heading + turretYaw;
        botGroup.updateMatrixWorld(true);
        nozzleWorld.set(0.56, 0.27, 0);
        turretGroup.localToWorld(nozzleWorld);
        if (hasFire) {
          targetPoint.set(firePos.x, 0.35, firePos.z);
        } else {
          targetPoint.set(nozzleWorld.x + Math.cos(totalYaw) * 2.3, 0.12, nozzleWorld.z - Math.sin(totalYaw) * 2.3);
        }
        const arcLift = Math.max(0.45, nozzleWorld.distanceTo(targetPoint) * 0.25);

        waterDrops.forEach((drop, i) => {
          drop.visible = true;
          const t = (time * 2.1 + i / WATER_DROPS) % 1;
          drop.position.lerpVectors(nozzleWorld, targetPoint, t);
          drop.position.y += Math.sin(t * Math.PI) * arcLift;
          const spread = t * 0.08;
          drop.position.x += Math.sin(i * 4.7) * spread;
          drop.position.z += Math.cos(i * 5.3) * spread;
          drop.scale.setScalar(0.7 + t * 0.75);
        });
        splashGlow.position.copy(targetPoint);
        splashGlow.material.opacity = 0.58 + 0.18 * Math.sin(time * 12);
        splashGlow.scale.setScalar(0.95 + 0.25 * Math.sin(time * 10));
      } else {
        waterDrops.forEach((d) => (d.visible = false));
        splashGlow.material.opacity = 0;
      }

      syncReport(mode);
    },
  };
};

export default createFirebotScene;
