import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { approach, ball, box, breathe, clamp, createGlow, createLights, createRandom, cylinder, mix, Model, Paint, rock, smoothstep, Track, type Theme } from './kit';
import { addPerson, addTree, createCloth, createScreen, createSpark, MONO, write } from './props';
import type { SceneFactory } from './stage';

const RACKS = [
  { name: 'API Gateway', short: 'API', x: -3.95, faulted: false },
  { name: 'Checkout DB', short: 'DB', x: -2.55, faulted: true },
  { name: 'Tea-Cache', short: 'Cache', x: -1.15, faulted: false },
] as const;
const RACK_Z = -1.55;
const UNITS = 8;
/** The checks every fix has to pass, in order. */
const GATES = [
  { name: 'Recency', x: -2.1 },
  { name: 'Blast radius', x: -0.75 },
  { name: 'Action ladder', x: 0.6 },
  { name: 'Kill switch', x: 1.95 },
] as const;
const BELT = { from: -3.75, to: 3.35, y: 0.42, z: 1.25 };
/** Seconds a fix needs from one end of the belt to the other. */
const RUN_TIME = 4.4;
const BOARD = { x: 4.0, z: 0.35 };
const BRAIN = { groq: 0.95, ollama: 2.45, z: -1.7 };

const createOpsScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const random = createRandom(57);
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.8, [-4.5, 9, 6.5]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.62 });
  const soil = paint.coat(['#1f5a4c', '#8fbf6a'], { roughness: 0.96 });
  const terrace = paint.coat(['#2b6d58', '#a3cc78'], { roughness: 0.96 });
  const deck = paint.coat(['#2b4376', '#dfe5ee'], { roughness: 0.75 });
  const joint = paint.coat(['#1e335f', '#c3ccda'], { roughness: 0.9 });
  const chassis = paint.coat(['#22355a', '#3a4c6e'], { roughness: 0.42, metalness: 0.4 });
  const dark = paint.coat(['#101c34', '#25344f'], { roughness: 0.4 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.65 });
  const light = paint.coat(['#c3d2ef', '#f4f7fc'], { roughness: 0.55 });
  const rubber = paint.coat(['#0c1528', '#3a4660'], { roughness: 0.9 });
  const wood = paint.coat(['#a06b40', '#bd8451'], { roughness: 0.7 });
  const leaf = paint.coat(['#2f9a78', '#4db36b'], { roughness: 0.92 });
  const trunk = paint.coat(['#6b4c33', '#8a6242'], { roughness: 0.9 });
  const caution = paint.coat(['#f2b01e', '#f5b21e'], { roughness: 0.55 });
  const cloth = createCloth(paint);

  // ─── The tea garden the challenge is named after ──────────────────────────
  const base = new Model();
  base.add(box(10.8, 0.44, 7.6, 0.2), slab, { at: [0, -0.24, 0] });
  base.add(box(10.3, 0.08, 7.1, 0.04), soil, { at: [0, 0, 0] });
  base.add(box(10.2, 0.18, 0.95, 0.06), terrace, { at: [0, 0.08, -3.05] });
  base.add(box(9.5, 0.07, 4.75, 0.03), deck, { at: [0, 0.045, -0.15] });
  for (let x = -4; x <= 4; x += 1) base.add(box(0.016, 0.004, 4.7, 0.001), joint, { at: [x, 0.082, -0.15] });
  for (let z = -2; z <= 2; z += 1) base.add(box(9.45, 0.004, 0.016, 0.001), joint, { at: [0, 0.082, z] });
  addTree(base, trunk, leaf, 4.75, -3, 1.2, 0.15);
  addTree(base, trunk, leaf, -4.8, 2.75, 1);
  addPerson(base, cloth, { shirt: '#d8345c', trousers: '#8f2347' }, { at: [2.95, 0.04, 2.78], turn: 2.6, size: 0.72, reach: 0.7 });
  addPerson(base, cloth, { shirt: '#f0a52c', trousers: '#a3411f' }, { at: [-2.9, 0.04, 2.78], turn: 0.5, size: 0.72, reach: 0.7 });
  // Rows of tea bushes.
  const bushes: [number, number, number][] = [];
  for (let x = -4.9; x <= 4.2; x += 0.36) bushes.push([x, 0.2, -2.85], [x + 0.18, 0.2, -3.25]);
  for (let x = -4.1; x <= 4.9; x += 0.36) {
    if (Math.abs(x - 2.95) > 0.35 && Math.abs(x + 2.9) > 0.35) bushes.push([x, 0.07, 2.68]);
    bushes.push([x + 0.18, 0.07, 3.13]);
  }
  const tea = new InstancedMesh(rock(0.2, 2), paint.coat(['#3aa66f', '#5cb850'], { roughness: 0.95 }), bushes.length);
  const matrix = new Matrix4();
  bushes.forEach(([x, y, z], i) => {
    const size = 0.92 + random() * 0.22;
    tea.setMatrixAt(i, matrix.makeScale(size, size * 0.72, size * 0.85).setPosition(x, y + 0.06, z));
    tea.setColorAt(i, new Color().setHSL(0.3, 0.3, 0.72 + random() * 0.26));
  });
  tea.castShadow = tea.receiveShadow = true;
  root.add(tea);
  await breathe();

  // ─── The services ─────────────────────────────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const lampShape = box(0.05, 0.035, 0.012, 0.004);
  const racks = RACKS.map((spec, index) => {
    const group = new Group();
    group.position.set(spec.x, 0.08, RACK_Z);
    const cabinet = new Model();
    cabinet.add(box(1.08, 0.08, 0.94, 0.02), light, { at: [0, 0.04, 0] });
    cabinet.add(box(0.98, 1.9, 0.78, 0.03), chassis, { at: [0, 1.03, -0.03] });
    cabinet.add(box(0.84, 1.68, 0.03, 0.008), dark, { at: [0, 1.02, 0.365] });
    for (const side of [-1, 1]) cabinet.add(box(0.05, 1.82, 0.06, 0.01), metal, { at: [side * 0.455, 1.03, 0.37] });
    for (let i = 0; i < UNITS; i++) {
      const y = 0.29 + i * 0.205;
      cabinet.add(box(0.8, 0.165, 0.05, 0.012), chassis, { at: [0, y, 0.385] });
      for (let k = 0; k < 6; k++) cabinet.add(box(0.05, 0.09, 0.01, 0.003), dark, { at: [-0.32 + k * 0.075, y, 0.412] });
      cabinet.add(cylinder(0.022, 0.022, 0.012, 12), metal, { at: [0.34, y, 0.414], turn: [Math.PI / 2, 0, 0] });
    }
    for (let i = 0; i < 4; i++) cabinet.add(box(0.7, 0.03, 0.06, 0.01), dark, { at: [0, 1.995, -0.24 + i * 0.13] });
    // Two lamps on every server. They blink on their own.
    const lamps = new InstancedMesh(lampShape, new MeshBasicMaterial({ toneMapped: false }), UNITS * 2);
    for (let i = 0; i < UNITS * 2; i++) lamps.setMatrixAt(i, matrix.makeTranslation(0.17 + (i % 2) * 0.075, 0.29 + Math.floor(i / 2) * 0.205, 0.415));
    const beaconMaterial = new MeshBasicMaterial({ toneMapped: false });
    const beacon = new Mesh(cylinder(0.07, 0.085, 0.13, 18), beaconMaterial);
    beacon.position.set(0, 2.09, 0.05);
    const glow = createGlow('#ffffff', 0.9, 0.8);
    glow.position.set(0, 2.12, 0.05);
    const target = new Mesh(box(1.15, 2.2, 1.1), hitMaterial);
    target.position.y = 1.1;
    target.userData.rackIndex = index;
    group.add(cabinet.build(), lamps, beacon, glow, target);
    root.add(group);
    const track = new Track([new Vector3(spec.x, 0.14, RACK_Z + 0.6), new Vector3(spec.x, 0.14, -0.35), new Vector3(BRAIN.groq, 0.14, -0.35), new Vector3(BRAIN.groq + 0.4, 0.14, BRAIN.z + 0.65)]);
    const sparks = [0, 1, 2].map(() => {
      const spark = createSpark(0.26);
      root.add(spark.group);
      return spark;
    });
    const label = addLabel(spec.short, new Vector3(spec.x, 2.5, RACK_Z), 'showcase-label--dot');
    return { ...spec, faulted: spec.faulted as boolean, group, lamps, beaconMaterial, glow, target, track, sparks, label };
  });
  // Cable channels from the services to the AI.
  for (const rack of racks) base.add(box(0.07, 0.02, 0.95, 0.006), metal, { at: [rack.x, 0.09, -0.6] });
  base.add(box(BRAIN.groq - RACKS[0].x + 0.07, 0.02, 0.07, 0.006), metal, { at: [(BRAIN.groq + RACKS[0].x) / 2, 0.09, -0.35] });
  await breathe();

  // ─── The AI that reasons, and the one that takes over ─────────────────────
  const brain = new Model();
  const cloudCoat = paint.coat(['#dbe7ff', '#ffffff'], { roughness: 0.75 });
  brain.add(cylinder(0.5, 0.56, 0.16, 32), dark, { at: [BRAIN.groq, 0.16, BRAIN.z] });
  brain.add(cylinder(0.05, 0.07, 1, 14), metal, { at: [BRAIN.groq, 0.7, BRAIN.z] });
  for (const [dx, dy, radius] of [[0, 0, 0.36], [0.33, -0.07, 0.27], [-0.34, -0.06, 0.28], [0.12, 0.2, 0.26], [-0.16, 0.17, 0.24]]) {
    brain.add(ball(radius, 22), cloudCoat, { at: [BRAIN.groq + dx, 1.45 + dy, BRAIN.z], scale: [1, 0.92, 0.85] });
  }
  // Ollama runs on a computer in the room.
  brain.add(box(1.2, 0.05, 0.62, 0.015), wood, { at: [BRAIN.ollama, 0.66, BRAIN.z] });
  for (const dx of [-0.54, 0.54]) brain.add(box(0.05, 0.58, 0.52, 0.01), light, { at: [BRAIN.ollama + dx, 0.36, BRAIN.z] });
  brain.add(box(0.84, 0.56, 0.05, 0.02), dark, { at: [BRAIN.ollama - 0.08, 1.06, BRAIN.z - 0.1] });
  brain.add(box(0.06, 0.16, 0.05, 0.01), metal, { at: [BRAIN.ollama - 0.08, 0.74, BRAIN.z - 0.13] });
  brain.add(box(0.2, 0.42, 0.44, 0.02), chassis, { at: [BRAIN.ollama + 0.46, 0.9, BRAIN.z - 0.02] });
  root.add(brain.build());
  const groqScreen = createScreen(0.62, 0.2, 260);
  groqScreen.mesh.position.set(BRAIN.groq, 1.42, BRAIN.z + 0.335);
  groqScreen.mesh.material.transparent = true;
  const ollamaScreen = createScreen(0.78, 0.5, 260);
  ollamaScreen.mesh.position.set(BRAIN.ollama - 0.08, 1.06, BRAIN.z - 0.072);
  const thought = createGlow('#38bdf8', 1.9, 0.5);
  root.add(groqScreen.mesh, ollamaScreen.mesh, thought);
  addLabel('AI reasoning', new Vector3((BRAIN.groq + BRAIN.ollama) / 2, 2.2, BRAIN.z), 'showcase-label--dot');
  await breathe();

  // ─── The safety chain ─────────────────────────────────────────────────────
  const length = BELT.to - BELT.from;
  const belt = new Model();
  belt.add(box(length, 0.07, 0.56, 0.03), rubber, { at: [(BELT.from + BELT.to) / 2, BELT.y - 0.04, BELT.z] });
  for (const side of [-1, 1]) belt.add(box(length + 0.1, 0.12, 0.05, 0.015), metal, { at: [(BELT.from + BELT.to) / 2, BELT.y - 0.05, BELT.z + side * 0.31] });
  for (let x = BELT.from + 0.2; x < BELT.to; x += 1.12) for (const side of [-1, 1]) belt.add(box(0.07, 0.3, 0.07, 0.01), dark, { at: [x, 0.22, BELT.z + side * 0.28] });
  belt.add(box(0.7, 0.5, 0.75, 0.04), light, { at: [BELT.from - 0.12, 0.33, BELT.z] });
  const gates = GATES.map(({ name, x }, i) => {
    for (const side of [-1, 1]) belt.add(box(0.2, 1.12, 0.12, 0.025), light, { at: [x, 0.64, BELT.z + side * 0.45] });
    belt.add(box(0.24, 0.2, 1.04, 0.035), chassis, { at: [x, 1.27, BELT.z] });
    const material = new MeshBasicMaterial({ toneMapped: false });
    const frame = new Model();
    for (const side of [-1, 1]) frame.add(box(0.03, 0.74, 0.03, 0.006), material, { at: [x + 0.105, 0.8, BELT.z + side * 0.385] });
    frame.add(box(0.03, 0.03, 0.8, 0.006), material, { at: [x + 0.105, 1.155, BELT.z] });
    frame.add(ball(0.06, 14), material, { at: [x, 1.42, BELT.z] });
    root.add(frame.build({ cast: false, receive: false }));
    const label = addLabel(name, new Vector3(x, 1.62, BELT.z), 'showcase-label--minor');
    return { x, i, material, label };
  });
  // The kill switch drops a barrier across the belt.
  for (let i = 0; i < 6; i++) belt.add(box(0.15, 0.03, 0.05, 0.004), i % 2 ? dark : caution, { at: [GATES[3].x - 0.28 + i * 0.12, BELT.y + 0.012, BELT.z + 0.31] });
  const barrier = new Model();
  for (let i = 0; i < 5; i++) barrier.add(box(0.18, 0.12, 0.72, 0.01), i % 2 ? light : new MeshStandardMaterial({ color: '#e8304a', roughness: 0.5 }), { at: [0, i * 0.12, 0] });
  const gateBarrier = barrier.build();
  root.add(gateBarrier);
  // The big red button beside it.
  belt.add(box(0.34, 0.5, 0.34, 0.04), caution, { at: [2.72, 0.33, 2.02] });
  belt.add(cylinder(0.13, 0.14, 0.05, 24), dark, { at: [2.72, 0.6, 2.02] });
  const buttonMaterial = new MeshStandardMaterial({ color: '#ff2f46', emissive: '#ff2f46', roughness: 0.35 });
  const button = new Mesh(cylinder(0.105, 0.105, 0.1, 24), buttonMaterial);
  button.castShadow = true;
  root.add(button);
  await breathe();

  // The fix travels in a box.
  const fixMaterial = new MeshStandardMaterial({ roughness: 0.35, emissiveIntensity: 0.55 });
  const fix = new Model()
    .add(box(0.36, 0.28, 0.32, 0.04), fixMaterial, { at: [0, 0.14, 0] })
    .add(box(0.37, 0.05, 0.33, 0.01), light, { at: [0, 0.14, 0] })
    .add(box(0.06, 0.285, 0.325, 0.01), light, { at: [0, 0.142, 0] })
    .build();
  root.add(fix);

  // ─── The pull request ─────────────────────────────────────────────────────
  belt.add(box(1.5, 0.1, 0.55, 0.02), light, { at: [BOARD.x, 0.12, BOARD.z] });
  for (const dx of [-0.55, 0.55]) belt.add(box(0.08, 0.6, 0.08, 0.01), metal, { at: [BOARD.x + dx, 0.42, BOARD.z] });
  belt.add(box(1.66, 1.16, 0.09, 0.03), dark, { at: [BOARD.x, 1.22, BOARD.z] });
  root.add(base.build(), belt.build());
  const board = createScreen(1.54, 1.04, 240);
  board.mesh.position.set(BOARD.x, 1.22, BOARD.z + 0.05);
  root.add(board.mesh);
  const boardLabel = addLabel('GitOps PR', new Vector3(BOARD.x, 2.02, BOARD.z), 'showcase-label--dot');

  // ─── State ────────────────────────────────────────────────────────────────
  const CALM = new Color('#17c99a');
  const CYAN = new Color('#38bdf8');
  const WARN = new Color('#ffb52e');
  const ALERT = new Color('#ff4257');
  const OFF = new Color('#39507d');
  const blink = new Color();
  let isFailover = false;
  let isKilled = false;
  let isVerified = false;
  /** Where the fix is on the belt, from 0 to 1. `null` while there is none. */
  let run: number | null = null;
  let kill = 0;
  let hovered: (typeof racks)[number] | null = null;
  let shownBoard = '';

  const faulted = () => racks.filter((rack) => rack.faulted);
  const shareAt = (x: number) => (x - BELT.from) / length;
  const stop = shareAt(GATES[3].x - 0.36);

  const drawBoard = () => {
    const [state, color] = isVerified ? ['MERGED', '#a78bfa'] : isKilled ? ['BLOCKED', '#ff6b7a'] : run !== null ? ['IN REVIEW', '#ffc65a'] : faulted().length > 0 ? ['PROPOSED', '#6fd3ff'] : ['NO CHANGES', '#8fa6cc'];
    const service = faulted()[0]?.name ?? 'Checkout DB';
    if (shownBoard === state + service) return;
    shownBoard = state + service;
    board.draw((ink, w, h) => {
      ink.fillStyle = '#0a1428';
      ink.fillRect(0, 0, w, h);
      write(ink, 'Revert PR', w * 0.06, h * 0.13, h * 0.115, '#ffffff');
      ink.fillStyle = color;
      ink.beginPath();
      ink.roundRect(w * 0.56, h * 0.065, w * 0.39, h * 0.13, h * 0.065);
      ink.fill();
      write(ink, state, w * 0.755, h * 0.135, h * 0.074, '#0a1428', { align: 'center' });
      write(ink, service, w * 0.06, h * 0.32, h * 0.085, '#8fa6cc', { font: MONO, weight: 500 });
      if (state === 'NO CHANGES') return;
      [['- drifted value', '#ff8b97', 'rgba(255, 66, 87, 0.2)'], ['+ last good value', '#5cf0c0', 'rgba(23, 201, 154, 0.2)']].forEach(([line, text, back], i) => {
        ink.fillStyle = back;
        ink.fillRect(w * 0.04, h * (0.42 + i * 0.16), w * 0.92, h * 0.14);
        write(ink, line, w * 0.07, h * (0.49 + i * 0.16), h * 0.088, text, { font: MONO });
      });
      write(ink, isVerified ? '✓ Saga verified' : 'Waits for a human', w * 0.06, h * 0.87, h * 0.085, isVerified ? '#5cf0c0' : '#ffc65a');
    });
  };

  const say = () => {
    const active = [...(isFailover ? ['failover'] : []), ...(isKilled ? ['killswitch'] : [])];
    const bad = faulted();
    const mind = isFailover ? 'Ollama qwen3:8b takes over' : 'Groq primary online';
    racks.forEach((rack) => {
      const color = rack.faulted ? ALERT : CALM;
      rack.beaconMaterial.color.copy(color);
      rack.glow.material.color.copy(color);
      rack.label.element.dataset.tone = rack.faulted ? 'alert' : 'calm';
    });
    for (const [screen, isOn, title, note] of [[groqScreen, !isFailover, 'GROQ', ''], [ollamaScreen, isFailover, 'OLLAMA', isFailover ? 'reasoning' : 'standby']] as const) {
      screen.draw((ink, w, h) => {
        if (note) {
          ink.fillStyle = '#0a1428';
          ink.fillRect(0, 0, w, h);
          write(ink, title, w / 2, h * 0.4, h * 0.25, isOn ? '#ffc65a' : '#7f95bb', { align: 'center' });
          write(ink, note, w / 2, h * 0.7, h * 0.14, isOn ? '#ffffff' : '#5d7598', { align: 'center', font: MONO, weight: 500 });
        } else {
          write(ink, title, w / 2, h * 0.52, h * 0.82, isOn ? '#0f6fd6' : '#a3b1c9', { align: 'center' });
        }
      });
    }
    boardLabel.element.dataset.tone = isKilled ? 'alert' : run !== null ? 'warn' : 'calm';
    drawBoard();

    if (isKilled) {
      report({
        lead: 'Kill switch · L0',
        text: bad.length > 0 ? `Remediation locked · ${bad[0].name} awaits human` : `All writes blocked · ${mind}`,
        tone: 'alert',
        meter: bad.length > 0 ? 0.32 : 0.85,
        active,
      });
    } else if (run !== null) {
      const passed = gates.filter(({ x }) => run! > shareAt(x)).length;
      report({ lead: `Safety chain ${passed} / ${gates.length}`, text: 'The approved fix has to pass every gate', tone: 'warn', meter: 0.4 + passed * 0.14, active });
    } else if (bad.length > 0) {
      const names = bad.map((rack) => rack.short).join(', ');
      report({
        lead: `${bad.length} fault${bad.length > 1 ? 's' : ''} attributed`,
        text: `${names} drift detected · ${mind}`,
        tone: 'warn',
        meter: Math.max(0.28, 1 - bad.length * 0.25),
        active,
      });
    } else {
      report({ lead: isVerified ? 'Saga verified' : 'Cluster healthy', text: isVerified ? 'Field-exact Git revert merged' : `SLO budget intact · ${mind}`, tone: 'calm', meter: 1, active });
    }
  };
  say();

  return {
    root,
    view: { center: new Vector3(0.05, 0.75, 0), width: 12.2, height: 7.2, azimuth: 0.18, polar: 0.99 },
    targets: racks.map((rack) => rack.target),
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      const index = hit?.object.userData.rackIndex as number | undefined;
      hovered = index === undefined ? null : racks[index];
    },
    press: (hit) => {
      const index = hit?.object.userData.rackIndex as number | undefined;
      if (index === undefined) return;
      racks[index].faulted = !racks[index].faulted;
      isVerified = false;
      if (faulted().length === 0) run = null;
      say();
    },
    command: (name) => {
      if (name === 'approve' && !isKilled && run === null && faulted().length > 0) {
        run = 0;
        isVerified = false;
      } else if (name === 'failover') isFailover = !isFailover;
      else if (name === 'killswitch') isKilled = !isKilled;
      say();
    },
    update: ({ time, delta, step }) => {
      kill = approach(kill, isKilled ? 1 : 0, 9, delta);

      // The fix passes the gates one by one. While motion is paused it arrives at once.
      if (run !== null && delta > 0) {
        const before = run;
        const next = run + (step > 0 ? step / RUN_TIME : 1);
        run = isKilled && before <= stop ? Math.min(next, stop) : next;
        if (run >= 1) {
          run = null;
          isVerified = true;
          racks.forEach((rack) => (rack.faulted = false));
          say();
        } else if (gates.some(({ x }) => before <= shareAt(x) && run! > shareAt(x))) say();
      }
      const isWaiting = run === null && faulted().length > 0;
      fix.visible = run !== null || isWaiting;
      fix.position.set(mix(BELT.from + 0.35, BELT.to - 0.2, run ?? 0), BELT.y + (isWaiting ? Math.abs(Math.sin(time * 2.6)) * 0.05 : 0), BELT.z);
      fixMaterial.color.copy(isWaiting ? CYAN : WARN).lerp(CALM, clamp(run ?? 0) ** 2);
      fixMaterial.emissive.copy(fixMaterial.color);
      gates.forEach(({ x, i, material, label }) => {
        const isBlocked = i === 3 && isKilled;
        const isPassed = isVerified || (run !== null && run > shareAt(x));
        material.color.copy(isBlocked ? ALERT : isPassed ? CALM : OFF);
        const tone = isBlocked ? 'alert' : 'calm';
        if (label.element.dataset.tone !== tone) label.element.dataset.tone = tone;
      });
      gateBarrier.position.set(GATES[3].x, mix(1.3, BELT.y + 0.06, smoothstep(0, 1, kill)), BELT.z);
      gateBarrier.scale.y = Math.max(0.02, kill);
      gateBarrier.visible = kill > 0.03;
      button.position.set(2.72, 0.67 - kill * 0.045, 2.02);
      buttonMaterial.emissiveIntensity = 0.25 + kill * (0.9 + 0.5 * Math.sin(time * 7));

      racks.forEach((rack, i) => {
        rack.group.scale.setScalar(approach(rack.group.scale.x, rack === hovered ? 1.04 : 1, 12, delta));
        rack.glow.scale.setScalar(rack.faulted ? 0.85 + 0.35 * Math.sin(time * 7 + i) : 0.6);
        for (let k = 0; k < UNITS * 2; k++) {
          const isLit = Math.sin(time * (2 + ((k * 7 + i) % 5)) + k * 2.3) > -0.35;
          rack.lamps.setColorAt(k, blink.copy(rack.faulted && k % 3 !== 1 ? ALERT : k % 2 ? CYAN : CALM).multiplyScalar(isLit ? 1 : 0.2));
        }
        if (rack.lamps.instanceColor) rack.lamps.instanceColor.needsUpdate = true;
        rack.sparks.forEach((spark, k) => {
          const share = (time * (rack.faulted ? 0.3 : 0.17) + k / rack.sparks.length + i * 0.21) % 1;
          spark.show(Math.min(1, Math.sin(share * Math.PI) * 2));
          spark.tint(rack.faulted ? ALERT : CALM);
          rack.track.at(share * rack.track.length, spark.group.position);
        });
      });
      thought.position.set(isFailover ? BRAIN.ollama - 0.08 : BRAIN.groq, isFailover ? 1.06 : 1.45, BRAIN.z + 0.3);
      thought.material.color.copy(isFailover ? WARN : CYAN);
      thought.material.opacity = 0.3 + 0.14 * Math.sin(time * 3);
    },
  };
};

export default createOpsScene;
