import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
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
  createRandom,
  cylinder,
  Model,
  Paint,
  rock,
  Track,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

type ModuleId = 'room' | 'lab' | 'auditorium' | 'board';

interface CampusBuilding {
  id: ModuleId;
  name: string;
  seats: string;
  booked: boolean;
  conflict: boolean;
  target: Mesh;
  group: Group;
  stripMaterial: MeshBasicMaterial;
  ringMaterial: MeshBasicMaterial;
  ring: Mesh;
  label: { element: HTMLElement; position: Vector3 };
  track: Track;
  pulses: ReturnType<typeof createGlow>[];
  pulseFlash: number;
}

const CORE_POS = new Vector3(0, 0.06, 0.2);
const AUDIT_POS = new Vector3(3.2, 0.06, 2.1);

const createCampus: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const random = createRandom(89);
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.6, [-5.5, 9.5, 5.5]);
  root.add(lights.group);

  // ─── Campus Quad Base & Walkways ───────────────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.65 });
  const lawn = paint.coat(['#1c5d54', '#74c683'], { roughness: 0.94 });
  const walkway = paint.coat(['#24395e', '#e7eef9'], { roughness: 0.72 });
  const wallCoat = paint.coat(['#324d7c', '#eff4fc'], { roughness: 0.72 });
  const roofCoat = paint.coat(['#22375c', '#bfd0ea'], { roughness: 0.56 });
  const trim = paint.coat(['#4f73b0', '#96b0da'], { roughness: 0.52 });
  const wood = paint.coat(['#a67547', '#c28d57'], { roughness: 0.68 });
  const dark = paint.coat(['#111c33', '#2a3a54'], { roughness: 0.4 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.6 });
  const glass = paint.coat(['#7fbfff', '#a6d2ff'], { roughness: 0.08, metalness: 0.25, opacity: 0.34 });
  const windowGlow = paint.coat(['#1f3c68', '#a8d5ff'], { glow: ['#8ed0ff', '#eef6ff'], glowPower: [0.9, 0.16], roughness: 0.2 });

  const quad = new Model();
  quad.add(box(11.6, 0.48, 8.6, 0.22), slab, { at: [0, -0.26, 0] });
  quad.add(box(11.0, 0.08, 8.0, 0.05), lawn, { at: [0, 0.01, 0] });
  // Cross-campus paved walkways meeting at the AI Core Pavilion
  quad.add(box(9.4, 0.03, 1.0, 0.015), walkway, { at: [0, 0.055, 0.2] });
  quad.add(box(1.0, 0.03, 6.8, 0.015), walkway, { at: [0, 0.055, 0.1] });
  quad.add(cylinder(1.55, 1.62, 0.04, 8), walkway, { at: [CORE_POS.x, 0.06, CORE_POS.z] });
  // Campus benches
  for (const [bx, bz, angle] of [[-1.35, 1.35, 0.6], [1.35, 1.35, -0.6], [1.35, -1.0, 0.7]] as const) {
    quad.add(box(0.66, 0.05, 0.2, 0.015), wood, { at: [bx, 0.2, bz], turn: [0, angle, 0] });
    quad.add(box(0.06, 0.14, 0.16, 0.008), dark, { at: [bx - 0.22, 0.12, bz], turn: [0, angle, 0] });
    quad.add(box(0.06, 0.14, 0.16, 0.008), dark, { at: [bx + 0.22, 0.12, bz], turn: [0, angle, 0] });
  }
  await breathe();
  root.add(quad.build());

  // Trees around quad edges
  const treeSpots: [number, number, number][] = [
    [-4.85, -3.1, 0.95], [-4.85, 0.2, 1.1], [-4.75, 3.1, 0.9],
    [-0.95, -3.15, 0.85], [0.95, -3.15, 0.92], [4.9, -2.9, 1.05],
    [4.9, 0.2, 0.85], [4.85, 3.15, 1.0], [-0.95, 3.25, 0.78], [1.1, 3.2, 0.85],
  ];
  const leaves = new InstancedMesh(rock(0.28, 1), paint.coat(['#2f8f74', '#4db876'], { roughness: 0.9 }), treeSpots.length);
  const trunks = new InstancedMesh(cylinder(0.035, 0.052, 0.65, 8), paint.coat(['#5b4634', '#856244']), treeSpots.length);
  const matrix = new Matrix4();
  treeSpots.forEach(([x, z, s], i) => {
    trunks.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(x, 0.34 * s, z));
    leaves.setMatrixAt(i, matrix.makeScale(s, s * 1.1, s).setPosition(x, 0.8 * s, z));
    leaves.setColorAt(i, new Color().setHSL(0.41, 0.28, 0.76 + random() * 0.24));
  });
  leaves.castShadow = true;
  root.add(leaves, trunks);

  // Small stylized students walking along quad loop tracks
  const studentCoat = new MeshStandardMaterial({ roughness: 0.6, vertexColors: true });
  const studentModel = new Model()
    .add(cylinder(0.045, 0.055, 0.16, 8), studentCoat, { at: [0, 0.09, 0], tint: '#38bdf8' })
    .add(ball(0.042, 8), studentCoat, { at: [0, 0.21, 0], tint: '#f8fafc' });
  const studentShape = studentModel.toGeometry();
  const loopTrack = new Track([
    new Vector3(-2.6, 0.08, 0.48),
    new Vector3(2.4, 0.08, 0.48),
    new Vector3(2.4, 0.08, -0.15),
    new Vector3(-2.6, 0.08, -0.15),
    new Vector3(-2.6, 0.08, 0.48),
  ]);
  const students = Array.from({ length: 10 }, (_, i) => {
    const mesh = new Mesh(studentShape, studentCoat);
    mesh.castShadow = true;
    root.add(mesh);
    return { mesh, offset: i / 10, speed: 0.032 + (i % 3) * 0.009, dir: i % 2 === 0 ? 1 : -1 };
  });

  await breathe();
  // ─── Interactive Campus Buildings ──────────────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const buildings: CampusBuilding[] = [];

  const registerBuilding = (
    id: ModuleId,
    name: string,
    seats: string,
    pos: Vector3,
    targetSize: [number, number, number],
    labelY: number,
    booked: boolean,
    ringRadius: number,
    group: Group,
    stripMaterial: MeshBasicMaterial
  ) => {
    const ringMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false });
    const ring = new Mesh(new TorusGeometry(ringRadius, 0.02, 8, 48), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.02, 0);
    ring.renderOrder = 3;

    const target = new Mesh(box(...targetSize), hitMaterial);
    target.position.set(0, targetSize[1] / 2, 0);
    target.userData.moduleId = id;

    group.position.copy(pos);
    group.add(ring, target);
    root.add(group);

    const label = addLabel(name, new Vector3(pos.x, pos.y + labelY, pos.z), 'showcase-label--room');
    const track = new Track([
      new Vector3(CORE_POS.x, 0.35, CORE_POS.z),
      new Vector3((CORE_POS.x + pos.x) * 0.5, 0.45, (CORE_POS.z + pos.z) * 0.5),
      new Vector3(pos.x, 0.45, pos.z),
    ]);
    const pulses = Array.from({ length: 3 }, () => {
      const p = createGlow('#38bdf8', 0.36, 0);
      root.add(p);
      return p;
    });

    buildings.push({
      id,
      name,
      seats,
      booked,
      conflict: false,
      target,
      group,
      stripMaterial,
      ringMaterial,
      ring,
      label,
      track,
      pulses,
      pulseFlash: 0,
    });
  };

  // 1. Academic Wing: Room 7A01 & Lab 4B02
  const addClassBlock = (id: ModuleId, name: string, seats: string, x: number, z: number, height: number, booked: boolean) => {
    const group = new Group();
    const body = new Model();
    body.add(box(2.05, 0.08, 1.85, 0.03), trim, { at: [0, 0.04, 0] });
    body.add(box(1.82, height, 1.56, 0.03), wallCoat, { at: [0, 0.08 + height / 2, 0] });
    body.add(box(1.98, 0.1, 1.72, 0.02), roofCoat, { at: [0, 0.12 + height, 0] });
    // Sunlit window rows on front (+z) and back (-z)
    for (let floor = 0; floor < (height > 1.2 ? 2 : 1); floor++) {
      const wy = 0.46 + floor * 0.56;
      body.add(new PlaneGeometry(1.42, 0.28), windowGlow, { at: [0, wy, 0.785] });
      body.add(new PlaneGeometry(1.42, 0.28), windowGlow, { at: [0, wy, -0.785], turn: [0, Math.PI, 0] });
    }
    group.add(body.build());
    const stripMat = new MeshBasicMaterial({ color: '#2ee6b6', toneMapped: false });
    const strip = new Mesh(box(1.98, 0.05, 1.72, 0.015), stripMat);
    strip.position.y = 0.18 + height;
    group.add(strip);
    registerBuilding(id, name, seats, new Vector3(x, 0.06, z), [2.15, height + 0.45, 1.95], height + 0.65, booked, 1.22, group, stripMat);
  };
  addClassBlock('room', 'Room 7A01', '45 seats', -3.35, -1.85, 1.38, true);
  addClassBlock('lab', 'Lab 4B02', '32 seats', -1.05, -2.0, 1.02, false);

  await breathe();
  // 2. Central Auditorium (modern stepped hall with arched roof ribs)
  const audGroup = new Group();
  const aud = new Model();
  aud.add(box(3.35, 0.1, 2.55, 0.04), trim, { at: [0, 0.05, 0] });
  aud.add(box(3.0, 1.05, 2.2, 0.05), wallCoat, { at: [0, 0.62, 0] });
  aud.add(cylinder(1.08, 1.08, 3.04, 24), roofCoat, { at: [0, 1.12, 0], turn: [0, 0, Math.PI / 2], scale: [0.42, 1, 1] });
  // Glowing glass entrance canopy facing quad
  aud.add(box(1.45, 0.07, 0.52, 0.02), roofCoat, { at: [0, 0.88, 1.26] });
  aud.add(new PlaneGeometry(1.22, 0.68), windowGlow, { at: [0, 0.46, 1.11] });
  for (const dx of [-0.62, 0.62]) aud.add(cylinder(0.03, 0.03, 0.82, 8), metal, { at: [dx, 0.44, 1.44] });
  audGroup.add(aud.build());
  const audStripMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const audStrip = new Mesh(box(1.5, 0.045, 0.56, 0.012), audStripMat);
  audStrip.position.set(0, 0.92, 1.26);
  audGroup.add(audStrip);
  registerBuilding('auditorium', 'Auditorium', '220 seats', new Vector3(2.9, 0.06, -1.7), [3.4, 1.75, 2.7], 2.0, true, 1.85, audGroup, audStripMat);

  await breathe();
  // 3. Smart Notice Board Plaza (Gemini Vision scan target)
  const boardGroup = new Group();
  const board = new Model();
  board.add(box(2.3, 0.08, 1.1, 0.03), trim, { at: [0, 0.04, 0] });
  for (const dx of [-0.88, 0.88]) board.add(cylinder(0.045, 0.05, 1.55, 10), metal, { at: [dx, 0.82, 0] });
  board.add(box(1.92, 1.12, 0.09, 0.02), dark, { at: [0, 1.04, 0] });
  // Pinned colorful notice sheets
  const noteColors = ['#fef08a', '#bfdbfe', '#bbf7d0', '#fecdd3', '#ffffff', '#fed7aa'];
  noteColors.forEach((hex, n) => {
    const col = n % 3;
    const row = Math.floor(n / 3);
    board.add(box(0.46, 0.36, 0.018, 0.004), paint.coat([hex, hex], { roughness: 0.8 }), {
      at: [-0.54 + col * 0.54, 1.26 - row * 0.44, 0.052],
      turn: [0, 0, (n % 2 === 0 ? 1 : -1) * 0.04],
    });
  });
  boardGroup.add(board.build());
  const boardStripMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const scannerBar = new Mesh(box(1.88, 0.045, 0.14, 0.01), boardStripMat);
  scannerBar.position.set(0, 1.56, 0.06);
  const scanGlow = createGlow('#38bdf8', 0.95, 0.5);
  scanGlow.position.set(0, 1.56, 0.12);
  boardGroup.add(scannerBar, scanGlow);
  registerBuilding('board', 'Notice Board', 'Gemini Vision', new Vector3(-3.1, 0.06, 2.15), [2.35, 1.85, 1.2], 2.02, false, 1.2, boardGroup, boardStripMat);

  await breathe();
  // 4. AI Agent Core Pavilion (center of the quad)
  const coreGroup = new Group();
  coreGroup.position.copy(CORE_POS);
  const pavilion = new Model();
  pavilion.add(cylinder(0.88, 0.98, 0.14, 6), dark, { at: [0, 0.07, 0] });
  pavilion.add(cylinder(0.72, 0.78, 0.08, 6), metal, { at: [0, 0.18, 0] });
  pavilion.add(cylinder(0.74, 0.74, 0.08, 6), trim, { at: [0, 1.92, 0] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pavilion.add(cylinder(0.025, 0.025, 1.72, 8), metal, { at: [Math.cos(a) * 0.68, 1.06, Math.sin(a) * 0.68] });
  }
  coreGroup.add(pavilion.build());
  const coreShell = new Mesh(new CylinderGeometry(0.64, 0.64, 1.66, 6, 1, true), glass);
  coreShell.position.y = 1.05;
  coreShell.renderOrder = 4;
  coreGroup.add(coreShell);

  const aiCrystalMat = new MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.2, roughness: 0.18, metalness: 0.65 });
  const aiCrystal = new Mesh(new IcosahedronGeometry(0.32, 0), aiCrystalMat);
  aiCrystal.position.y = 1.06;
  const aiGlow = createGlow('#38bdf8', 1.65, 0.72);
  aiGlow.position.y = 1.06;
  const coreRingMat = new MeshBasicMaterial({ color: '#59ece3', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false });
  const coreRingA = new Mesh(new TorusGeometry(0.54, 0.016, 8, 40), coreRingMat);
  const coreRingB = new Mesh(new TorusGeometry(0.42, 0.014, 8, 36), coreRingMat);
  coreRingA.position.y = coreRingB.position.y = 1.06;
  coreGroup.add(aiCrystal, aiGlow, coreRingA, coreRingB);
  root.add(coreGroup);
  addLabel('AI Agent', new Vector3(CORE_POS.x, 2.38, CORE_POS.z));

  await breathe();
  // 5. Immutable Public Audit Trail Pillar
  const auditGroup = new Group();
  auditGroup.position.copy(AUDIT_POS);
  const auditBase = new Model();
  auditBase.add(box(0.84, 0.14, 0.84, 0.03), dark, { at: [0, 0.07, 0] });
  auditBase.add(box(0.66, 0.06, 0.66, 0.02), metal, { at: [0, 0.17, 0] });
  auditBase.add(box(0.66, 0.07, 0.66, 0.02), metal, { at: [0, 2.02, 0] });
  auditGroup.add(auditBase.build());
  const auditTube = new Mesh(box(0.54, 1.8, 0.54, 0.04), glass);
  auditTube.position.y = 1.1;
  auditTube.renderOrder = 4;
  auditGroup.add(auditTube);

  const AUDIT_SLOTS = 8;
  const auditBlocks = Array.from({ length: AUDIT_SLOTS }, (_, i) => {
    const mat = new MeshBasicMaterial({ color: '#2ee6b6', transparent: true, opacity: 0.18, toneMapped: false });
    const mesh = new Mesh(box(0.4, 0.14, 0.4, 0.02), mat);
    mesh.position.y = 0.34 + i * 0.21;
    auditGroup.add(mesh);
    return { mesh, mat };
  });
  const auditFlash = createGlow('#2ee6b6', 1.25, 0);
  auditFlash.position.y = 2.08;
  auditGroup.add(auditFlash);
  root.add(auditGroup);
  addLabel('Audit Trail', new Vector3(AUDIT_POS.x, 2.48, AUDIT_POS.z), 'showcase-label--dot');

  const auditTrack = new Track([
    new Vector3(CORE_POS.x, 0.35, CORE_POS.z),
    new Vector3(AUDIT_POS.x * 0.55, 0.42, AUDIT_POS.z * 0.65),
    new Vector3(AUDIT_POS.x, 0.55, AUDIT_POS.z),
  ]);
  const auditPulseMat = new MeshBasicMaterial({ color: '#2ee6b6', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const auditPulse = new Mesh(ball(0.11, 12), auditPulseMat);
  root.add(auditPulse);

  // ─── State & Controls ──────────────────────────────────────────────────────
  let auditCount = 4;
  let auditPulseProgress = 1;
  let scanTimer = 0;
  let hoveredBuilding: CampusBuilding | null = null;
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');

  const colorFree = new Color('#2ee6b6');
  const colorBooked = new Color('#38bdf8');
  const colorConflict = new Color('#ff3b4e');

  const byId = (id: ModuleId) => buildings.find((b) => b.id === id)!;
  const logAudit = () => {
    auditCount = Math.min(AUDIT_SLOTS, (auditCount % AUDIT_SLOTS) + 1);
    auditPulseProgress = 0;
  };

  const say = (override?: { lead: string; text: string; tone: 'calm' | 'warn' | 'alert' }) => {
    const conflicted = buildings.filter((b) => b.conflict);
    const bookedCount = buildings.filter((b) => b.id !== 'board' && b.booked).length;
    const active = conflicted.length > 0 ? ['conflict'] : [];

    buildings.forEach((b) => {
      if (b.id === 'board') {
        b.label.element.dataset.tone = scanTimer > 0 ? 'warn' : 'calm';
        return;
      }
      const tone = b.conflict ? 'alert' : b.booked ? 'warn' : 'calm';
      const col = b.conflict ? colorConflict : b.booked ? colorBooked : colorFree;
      b.stripMaterial.color.copy(col);
      b.ringMaterial.color.copy(col);
      b.label.element.dataset.tone = tone;
    });

    const meter = Math.min(1, (auditCount / AUDIT_SLOTS) * 0.55 + (bookedCount / 3) * 0.45);
    if (override) {
      report({ ...override, meter, active });
    } else if (conflicted.length > 0) {
      report({
        lead: 'Room conflict',
        text: `${conflicted[0].name} double-booked · run AI book room to resolve`,
        tone: 'alert',
        meter,
        active,
      });
    } else {
      report({
        lead: 'Campus synced',
        text: `${bookedCount} of 3 spaces booked · ${auditCount} audit logs recorded`,
        tone: 'calm',
        meter,
        active,
      });
    }
  };

  const triggerScan = () => {
    scanTimer = 1;
    byId('board').pulseFlash = 1;
    logAudit();
    say({
      lead: 'Vision notice parsed',
      text: 'Gemini Vision queued notice draft & logged audit entry',
      tone: 'warn',
    });
  };

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
    glass.opacity = choose(next, [0.3, 0.36]);
  };
  setTheme(theme);
  say();

  return {
    root,
    view: { center: new Vector3(0.05, 0.78, 0.1), width: 13.0, height: 8.6, azimuth: -0.44, polar: 0.86 },
    targets: buildings.map((b) => b.target),
    setTheme,
    hover: (hit) => {
      const id = hit?.object.userData.moduleId as ModuleId | undefined;
      hoveredBuilding = id ? byId(id) : null;
      tip.element.classList.toggle('is-shown', hoveredBuilding !== null);
      if (!hoveredBuilding) return;
      tip.position.set(hoveredBuilding.group.position.x, hoveredBuilding.group.position.y + 2.45, hoveredBuilding.group.position.z);
      if (hoveredBuilding.id === 'board') {
        tip.element.textContent = 'Click to Vision-scan notice';
      } else {
        const status = hoveredBuilding.conflict ? 'Conflict · Double booked' : hoveredBuilding.booked ? 'Booked · CSE 3200' : `Free · ${hoveredBuilding.seats}`;
        tip.element.textContent = `${hoveredBuilding.name} · ${status}`;
      }
    },
    press: (hit) => {
      const id = hit?.object.userData.moduleId as ModuleId | undefined;
      if (!id) return;
      if (id === 'board') {
        triggerScan();
        return;
      }
      const b = byId(id);
      if (b.conflict) {
        b.conflict = false;
        b.booked = true;
        b.pulseFlash = 1;
        logAudit();
        say({ lead: 'Conflict resolved', text: `${b.name} reassigned cleanly by AI agent`, tone: 'calm' });
      } else {
        b.booked = !b.booked;
        b.pulseFlash = 1;
        logAudit();
        say();
      }
    },
    command: (name) => {
      if (name === 'scan') {
        triggerScan();
      } else if (name === 'conflict') {
        const room = byId('room');
        room.conflict = !room.conflict;
        if (room.conflict) room.booked = true;
        room.pulseFlash = 1;
        logAudit();
        say();
      } else if (name === 'book') {
        const conflicted = buildings.find((b) => b.conflict);
        if (conflicted) {
          conflicted.conflict = false;
          const freeRoom = buildings.find((b) => b.id !== 'board' && !b.booked);
          if (freeRoom) {
            freeRoom.booked = true;
            freeRoom.pulseFlash = 1;
          }
          conflicted.pulseFlash = 1;
          logAudit();
          say({
            lead: 'Conflict resolved',
            text: freeRoom ? `Moved colliding class into ${freeRoom.name}` : `Cleared double-booking on ${conflicted.name}`,
            tone: 'calm',
          });
        } else {
          const target = buildings.find((b) => b.id !== 'board' && !b.booked) ?? byId('room');
          target.booked = true;
          target.pulseFlash = 1;
          logAudit();
          say({
            lead: `${target.name} booked`,
            text: 'Gemini tool-call verified room & updated Realtime DB',
            tone: 'calm',
          });
        }
      }
    },
    update: ({ time, delta, step }) => {
      const hasConflict = buildings.some((b) => b.conflict);

      // Walking students along the quad loop
      students.forEach((st) => {
        const raw = ((st.offset + time * st.speed * st.dir) % 1 + 1) % 1;
        st.mesh.position.set(0, 0, 0);
        loopTrack.at(raw * loopTrack.length, st.mesh.position);
        st.mesh.position.y = 0.08 + Math.abs(Math.sin(time * 9 + st.offset * 20)) * 0.015;
      });

      // Buildings, rings, and data pulses
      buildings.forEach((b, i) => {
        const scale = approach(b.group.scale.x, b === hoveredBuilding ? 1.045 : 1, 12, delta);
        b.group.scale.setScalar(scale);
        b.pulseFlash = Math.max(0, b.pulseFlash - delta * 0.85);

        const wave = (time * (b.conflict ? 0.9 : 0.45) + i * 0.25) % 1;
        b.ring.scale.setScalar(b.conflict ? 0.94 + wave * 0.2 : 1);
        b.ringMaterial.opacity = b.conflict ? (1 - wave) * 0.92 : b.booked ? 0.52 : 0.25;

        b.pulses.forEach((p, k) => {
          const strength = Math.max(b.pulseFlash, b.conflict ? 0.85 : 0);
          p.visible = strength > 0.05;
          if (!p.visible) return;
          b.track.at(((time * 0.85 + k / b.pulses.length) % 1) * b.track.length, p.position);
          p.material.color.copy(b.conflict ? colorConflict : b.id === 'board' ? colorBooked : colorFree);
          p.material.opacity = strength;
          p.scale.setScalar(0.3 + strength * 0.16);
        });
      });

      // Notice Board Gemini Vision scan bar sweep
      if (scanTimer > 0) scanTimer = Math.max(0, scanTimer - delta * 0.45);
      const scanPos = scanTimer > 0 ? 0.62 + (1 - scanTimer) * 0.94 : 1.04 + Math.sin(time * 1.4) * 0.42;
      scannerBar.position.y = scanPos;
      scanGlow.position.y = scanPos;
      scanGlow.material.opacity = scanTimer > 0 ? 0.95 : 0.35;
      scanGlow.scale.setScalar(scanTimer > 0 ? 1.3 : 0.72);

      // AI Agent Core crystal
      aiCrystalMat.color.copy(hasConflict ? colorConflict : colorBooked);
      aiCrystalMat.emissive.copy(aiCrystalMat.color);
      aiGlow.material.color.copy(aiCrystalMat.color);
      aiCrystal.position.y = 1.08 + Math.sin(time * 2.2) * 0.06;
      aiCrystal.rotation.y += step * (hasConflict ? 1.9 : 0.95);
      aiCrystal.rotation.x += step * 0.35;
      coreRingA.rotation.x = Math.PI / 3 + Math.sin(time * 1.1) * 0.2;
      coreRingA.rotation.z += step * 0.65;
      coreRingB.rotation.y -= step * 1.1;
      coreRingB.rotation.x = Math.cos(time * 0.9) * 0.4;

      // Audit Trail Pillar LEDs & incoming log pulse
      if (auditPulseProgress < 1) {
        auditPulseProgress = Math.min(1, auditPulseProgress + delta * 1.4);
        auditTrack.at(auditPulseProgress * auditTrack.length, auditPulse.position);
        auditPulseMat.opacity = 1 - auditPulseProgress * 0.3;
        auditFlash.material.opacity = Math.sin(auditPulseProgress * Math.PI) * 0.9;
      } else {
        auditPulseMat.opacity = 0;
        auditFlash.material.opacity = 0;
      }
      auditBlocks.forEach(({ mat }, i) => {
        const isLit = i < auditCount;
        mat.opacity = isLit ? 0.72 + 0.18 * Math.sin(time * 2.5 + i * 0.6) : 0.12;
        mat.color.copy(isLit && hasConflict && i === auditCount - 1 ? colorConflict : colorFree);
      });
    },
  };
};

export default createCampus;
