import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, ball, box, breathe, createGlow, createLights, cylinder, mix, Model, Paint, smoothstep, Track, type Theme } from './kit';
import { addBush, addPerson, addTree, createCloth, createScreen, createSpark, MONO, write, type Draw } from './props';
import type { SceneFactory } from './stage';

/** The three AI agents, each with its own room. */
const STATIONS = [
  { name: 'Nayan AI', role: 'Eye screening', x: -2.45, color: '#38bdf8' },
  { name: 'ScriptGuard', role: 'Prescription OCR', x: 0, color: '#17c99a' },
  { name: 'GlycoVision', role: 'Bangladeshi meal analysis', x: 2.45, color: '#ffb52e' },
] as const;
const FLOOR = 0.24;
const TOWER = { x: 4.45, z: -2.75 };
/** Where the ambulance waits outside the picture's middle, and where it stops for an urgent patient. */
const AMBULANCE = { from: 4.1, to: 1.15, z: 2.72 };

/** What the wall screens show. `beat` runs from 0 to 1 again and again. */
const SCREENS: ((beat: number) => Draw)[] = [
  // The retina, with a scan line.
  (beat) => (ink, w, h) => {
    const [x, y, r] = [w * 0.3, h * 0.53, h * 0.36];
    const eye = ink.createRadialGradient(x, y, 0, x, y, r);
    eye.addColorStop(0, '#ffb35c');
    eye.addColorStop(0.75, '#d9562b');
    eye.addColorStop(1, '#7d2414');
    ink.fillStyle = eye;
    ink.beginPath();
    ink.arc(x, y, r, 0, Math.PI * 2);
    ink.fill();
    ink.strokeStyle = '#8f1f14';
    ink.lineWidth = h * 0.014;
    for (let i = 0; i < 7; i++) {
      const angle = i * 0.9 + 0.3;
      ink.beginPath();
      ink.moveTo(x + r * 0.35, y);
      ink.quadraticCurveTo(x + Math.cos(angle) * r * 0.5, y + Math.sin(angle) * r * 0.3, x + Math.cos(angle) * r * 0.92, y + Math.sin(angle) * r * 0.92);
      ink.stroke();
    }
    ink.fillStyle = '#ffe9a8';
    ink.beginPath();
    ink.arc(x + r * 0.36, y, r * 0.17, 0, Math.PI * 2);
    ink.fill();
    ink.fillStyle = 'rgba(110, 225, 255, 0.9)';
    ink.fillRect(x - r, y - r + beat * r * 2, r * 2, h * 0.02);
    write(ink, 'RETINA', w * 0.58, h * 0.24, h * 0.13, '#6fd3ff', { font: MONO });
    ['Vessels', 'Macula', 'Optic disc'].forEach((name, i) => {
      write(ink, name, w * 0.58, h * (0.45 + i * 0.18), h * 0.1, beat > (i + 1) * 0.24 ? '#ffffff' : '#5d7598', { weight: 600 });
      if (beat > (i + 1) * 0.24) write(ink, '✓', w * 0.94, h * (0.45 + i * 0.18), h * 0.12, '#3be0b0', { align: 'right' });
    });
  },
  // A prescription that is read line by line.
  (beat) => (ink, w, h) => {
    ink.fillStyle = '#f5f1e4';
    ink.fillRect(w * 0.06, h * 0.12, w * 0.36, h * 0.78);
    write(ink, '℞', w * 0.09, h * 0.24, h * 0.17, '#2b5fae');
    ink.strokeStyle = '#4a5878';
    ink.lineWidth = h * 0.018;
    for (let i = 0; i < 4; i++) {
      const y = h * (0.42 + i * 0.125);
      ink.beginPath();
      for (let x = 0; x <= 20; x++) ink.lineTo(w * (0.1 + x * 0.0135), y + Math.sin(x * 1.9 + i * 2) * h * 0.022);
      ink.stroke();
    }
    ink.fillStyle = 'rgba(23, 201, 154, 0.35)';
    ink.fillRect(w * 0.06, h * (0.34 + Math.min(3, Math.floor(beat * 4.4)) * 0.125), w * 0.36, h * 0.13);
    write(ink, 'OCR', w * 0.5, h * 0.24, h * 0.13, '#3be0b0', { font: MONO });
    ['Medicine', 'Dose', 'Timing', 'Safe mix'].forEach((name, i) => {
      if (beat * 4.4 > i) write(ink, name, w * 0.5, h * (0.43 + i * 0.135), h * 0.095, '#ffffff', { weight: 600 });
      if (beat * 4.4 > i + 0.6) write(ink, '✓', w * 0.94, h * (0.43 + i * 0.135), h * 0.11, '#3be0b0', { align: 'right' });
    });
  },
  // What is on the plate.
  (beat) => (ink, w, h) => {
    write(ink, 'MEAL', w * 0.07, h * 0.2, h * 0.13, '#ffc65a', { font: MONO });
    [['Rice', 0.92, '#f4f1e8'], ['Dal', 0.46, '#ffb52e'], ['Fish', 0.3, '#ef8354'], ['Greens', 0.18, '#4fc47a']].forEach(([name, share, color], i) => {
      const y = h * (0.39 + i * 0.155);
      write(ink, name as string, w * 0.07, y, h * 0.1, '#dbe7fb', { weight: 600 });
      ink.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ink.fillRect(w * 0.38, y - h * 0.04, w * 0.55, h * 0.08);
      ink.fillStyle = color as string;
      ink.fillRect(w * 0.38, y - h * 0.04, w * 0.55 * (share as number) * smoothstep(0.08 * i, 0.4 + 0.08 * i, beat), h * 0.08);
    });
  },
];

const createClinic: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.8, [-4, 9, 6.5]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.65 });
  const lawn = paint.coat(['#1f6b5a', '#86c97c'], { roughness: 0.95 });
  const path = paint.coat(['#6d6f7d', '#dcc7a0'], { roughness: 0.92 });
  const stone = paint.coat(['#8297bd', '#efeae0'], { roughness: 0.75 });
  const tile = paint.coat(['#6a86b5', '#dfeaf2'], { roughness: 0.4 });
  const joint = paint.coat(['#546f9e', '#c5d5e2'], { roughness: 0.6 });
  const wall = paint.coat(['#8fa6cf', '#fff7e8'], { roughness: 0.88 });
  const trim = paint.coat(['#1c8576', '#0f8a7c'], { roughness: 0.55 });
  const roof = paint.coat(['#c2614a', '#dd7553'], { roughness: 0.6 });
  const wood = paint.coat(['#a06b40', '#bd8451'], { roughness: 0.7 });
  const white = paint.coat(['#dbe6fa', '#ffffff'], { roughness: 0.5 });
  const dark = paint.coat(['#15223d', '#2a3a54'], { roughness: 0.42 });
  const metal = paint.coat(['#9bb4de', '#aebfd9'], { roughness: 0.3, metalness: 0.58 });
  const leaf = paint.coat(['#2f9a78', '#4db36b'], { roughness: 0.92 });
  const trunk = paint.coat(['#6b4c33', '#8a6242'], { roughness: 0.9 });
  const solar = paint.coat(['#2450a8', '#2456b8'], { roughness: 0.2, metalness: 0.5 });
  const red = paint.coat(['#e23c4c', '#e02f41'], { roughness: 0.45 });
  const wares = paint.coat(['#dfe7f8', '#ffffff'], { vertexColors: true, roughness: 0.6 });
  const cloth = createCloth(paint);

  // ─── Yard ─────────────────────────────────────────────────────────────────
  const place = new Model();
  place.add(box(10.8, 0.44, 7.7, 0.2), slab, { at: [0, -0.24, 0] });
  place.add(box(10.3, 0.08, 7.2, 0.04), lawn, { at: [0, 0, 0] });
  place.add(box(10.3, 0.03, 1.05, 0.01), path, { at: [0, 0.035, AMBULANCE.z] });
  place.add(box(1.3, 0.03, 1.2, 0.01), path, { at: [0, 0.034, 1.75] });
  for (const [x, z, size] of [[-4.6, 1.5, 1], [-4.75, -2.6, 1.2], [4.7, 1.45, 0.95], [-4.75, -0.6, 0.85]]) addTree(place, trunk, leaf, x, z, size);
  for (const [x, z] of [[-3.7, 1.62], [3.75, 1.62], [-1, 1.6], [1, 1.6], [4.6, -0.7]]) addBush(place, leaf, x, z, 0.95);
  // People who wait for their turn.
  place.add(box(1.5, 0.05, 0.34, 0.015), wood, { at: [-2.35, 0.36, 1.95] });
  place.add(box(1.5, 0.22, 0.04, 0.012), wood, { at: [-2.35, 0.55, 1.79] });
  for (const dx of [-0.6, 0.6]) place.add(box(0.06, 0.32, 0.3, 0.01), dark, { at: [-2.35 + dx, 0.2, 1.95] });
  addPerson(place, cloth, { shirt: '#c23b6b', trousers: '#7a2144' }, { at: [-2.7, 0.04, 1.92], size: 0.8, isSitting: true });
  addPerson(place, cloth, { shirt: '#e8e2d2', trousers: '#4b6b9b', hair: '#c9ccd4' }, { at: [-2.15, 0.04, 1.92], size: 0.8, isSitting: true });
  // Solar panels in the yard keep the clinic running.
  for (const x of [2.1, 3.05]) {
    place.add(box(0.86, 0.03, 0.56, 0.008), solar, { at: [x, 0.42, 1.78], turn: [0.55, 0, 0] });
    for (let i = 1; i < 4; i++) place.add(box(0.012, 0.034, 0.56, 0.002), white, { at: [x - 0.43 + i * 0.215, 0.421, 1.78], turn: [0.55, 0, 0] });
    place.add(cylinder(0.025, 0.03, 0.4, 8), metal, { at: [x, 0.22, 1.74] });
  }
  await breathe();

  // ─── The building: open in front and on top, so that every room can be seen ─
  place.add(box(7.7, 0.2, 3.5, 0.03), stone, { at: [0, 0.12, -0.75] });
  place.add(box(7.4, 0.02, 3.2, 0.004), tile, { at: [0, FLOOR - 0.012, -0.75] });
  for (let x = -3.3; x < 3.5; x += 0.55) place.add(box(0.012, 0.004, 3.2, 0.001), joint, { at: [x, FLOOR, -0.75] });
  for (let z = -2; z < 0.8; z += 0.55) place.add(box(7.4, 0.004, 0.012, 0.001), joint, { at: [0, FLOOR, z] });
  place.add(box(7.5, 1.75, 0.12, 0.015), wall, { at: [0, FLOOR + 0.87, -2.36] });
  for (const x of [-3.69, 3.69]) place.add(box(0.12, 1.75, 2.1, 0.015), wall, { at: [x, FLOOR + 0.87, -1.37] });
  for (const x of [-1.23, 1.23]) {
    place.add(box(0.08, 1.05, 1.9, 0.015), wall, { at: [x, FLOOR + 0.52, -1.36] });
    place.add(box(0.12, 0.05, 1.94, 0.012), trim, { at: [x, FLOOR + 1.07, -1.36] });
  }
  place.add(box(7.5, 0.14, 0.14, 0.01), trim, { at: [0, FLOOR + 0.07, -2.32] });
  // A strip of tin roof over the back wall.
  place.add(box(7.95, 0.05, 0.62, 0.012), roof, { at: [0, FLOOR + 1.9, -2.5], turn: [0.24, 0, 0] });
  for (let x = -3.8; x <= 3.85; x += 0.38) place.add(cylinder(0.025, 0.025, 0.62, 6), roof, { at: [x, FLOOR + 1.93, -2.5], turn: [Math.PI / 2 + 0.24, 0, 0] });
  await breathe();

  // ─── The three rooms ──────────────────────────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const stations = STATIONS.map((spec, index) => {
    const group = new Group();
    group.position.set(spec.x, FLOOR, -1.2);
    const room = new Model();
    room.add(box(1.5, 0.05, 0.62, 0.015), wood, { at: [0, 0.6, -0.1] });
    for (const dx of [-0.68, 0.68]) room.add(box(0.05, 0.58, 0.54, 0.01), white, { at: [dx, 0.3, -0.1] });
    // The wall screen.
    room.add(box(1.5, 0.84, 0.05, 0.02), dark, { at: [0, 1.28, -1.07] });
    const screen = createScreen(1.4, 0.74, 250);
    screen.mesh.position.set(0, 1.28, -1.04);
    const beamMaterial = new MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide, toneMapped: false, blending: AdditiveBlending });
    const beam = new Group();

    if (index === 0) {
      // The patient looks into the eye scanner.
      room.add(cylinder(0.05, 0.12, 0.2, 18), metal, { at: [0.12, 0.72, -0.05] });
      room.add(box(0.3, 0.2, 0.2, 0.04), dark, { at: [0.12, 0.92, -0.05] });
      room.add(cylinder(0.08, 0.1, 0.14, 24), white, { at: [-0.1, 0.94, -0.05], turn: [0, 0, Math.PI / 2] });
      addPerson(room, cloth, { shirt: '#ef8d3c', trousers: '#36558a' }, { at: [-0.62, 0.06, 0.28], turn: 1.9, size: 0.92, isSitting: true });
      room.add(cylinder(0.2, 0.2, 0.06, 20), trim, { at: [-0.62, 0.38, 0.26] });
      room.add(cylinder(0.03, 0.03, 0.36, 8), metal, { at: [-0.62, 0.2, 0.26] });
      addPerson(room, cloth, { shirt: '#ffffff', trousers: '#3d7a72' }, { at: [0.72, 0, 0.1], turn: -1.6, size: 0.86, reach: 0.8 });
      const cone = new Mesh(new CylinderGeometry(0.05, 0.12, 0.34, 24, 1, true), beamMaterial);
      cone.rotation.z = -Math.PI / 2;
      cone.position.set(-0.32, 0.93, -0.03);
      beam.add(cone);
    } else if (index === 1) {
      // A prescription under the scanner, and the medicines behind it.
      room.add(box(0.5, 0.012, 0.36, 0.003), wares, { at: [-0.15, 0.635, 0], tint: '#fffdf4' });
      for (let i = 0; i < 4; i++) room.add(box(0.3 - (i % 2) * 0.08, 0.003, 0.014, 0.001), wares, { at: [-0.18, 0.643, -0.09 + i * 0.06], tint: '#5a74a8' });
      room.add(cylinder(0.02, 0.02, 0.5, 8), metal, { at: [-0.52, 0.86, -0.28] });
      room.add(box(0.5, 0.05, 0.12, 0.015), dark, { at: [-0.3, 1.1, -0.18], turn: [0, -0.5, 0] });
      const shelf = ['#e4574f', '#4a90d9', '#f2b134', '#5fb56a', '#b06fc4'];
      for (let i = 0; i < 5; i++) {
        room.add(cylinder(0.042, 0.042, 0.13, 14), wares, { at: [0.34 + (i % 3) * 0.12, 0.69, -0.26 + Math.floor(i / 3) * 0.14], tint: shelf[i] });
        room.add(cylinder(0.03, 0.03, 0.03, 12), wares, { at: [0.34 + (i % 3) * 0.12, 0.77, -0.26 + Math.floor(i / 3) * 0.14], tint: '#ffffff' });
      }
      addPerson(room, cloth, { shirt: '#ffffff', trousers: '#3b4d73' }, { at: [0.1, 0, -0.62], size: 0.9, reach: 0.9 });
      addPerson(room, cloth, { shirt: '#5b58c9', trousers: '#39366f' }, { at: [0.45, 0, 0.55], turn: Math.PI + 0.3, size: 0.86 });
      const sheet = new Mesh(box(0.54, 0.02, 0.03, 0.004), new MeshBasicMaterial({ color: spec.color, toneMapped: false }));
      const curtain = new Mesh(new CylinderGeometry(0.06, 0.27, 0.44, 4, 1, true), beamMaterial);
      curtain.rotation.y = Math.PI / 4;
      curtain.position.set(-0.15, 0.87, 0);
      sheet.position.set(-0.15, 0.655, 0);
      beam.add(curtain, sheet);
    } else {
      // A plate of rice, dal, fish and greens under the camera.
      room.add(cylinder(0.27, 0.2, 0.035, 32), white, { at: [-0.12, 0.645, 0] });
      room.add(ball(0.13, 18), wares, { at: [-0.18, 0.665, -0.04], scale: [1, 0.55, 1], tint: '#fffdf2' });
      room.add(cylinder(0.075, 0.055, 0.05, 18), wares, { at: [0.02, 0.685, -0.1], tint: '#c9ccd4' });
      room.add(cylinder(0.065, 0.065, 0.01, 18), wares, { at: [0.02, 0.708, -0.1], tint: '#f0a92b' });
      room.add(ball(0.09, 14), wares, { at: [-0.05, 0.675, 0.12], scale: [1.3, 0.35, 0.55], tint: '#d9803f' });
      for (let i = 0; i < 4; i++) room.add(ball(0.035, 8), wares, { at: [0.07 + (i % 2) * 0.045, 0.675, 0.03 + i * 0.03], tint: '#3f9d55' });
      room.add(cylinder(0.055, 0.045, 0.13, 16), metal, { at: [0.36, 0.69, -0.1] });
      room.add(cylinder(0.02, 0.02, 0.72, 8), metal, { at: [-0.5, 0.97, -0.28] });
      room.add(box(0.44, 0.03, 0.05, 0.008), metal, { at: [-0.31, 1.32, -0.16], turn: [0, -0.55, 0] });
      room.add(box(0.14, 0.09, 0.14, 0.02), dark, { at: [-0.12, 1.3, 0] });
      addPerson(room, cloth, { shirt: '#2aa1a0', trousers: '#235d68' }, { at: [0.5, 0, -0.55], turn: -0.2, size: 0.88, reach: 0.6 });
      const cone = new Mesh(new CylinderGeometry(0.05, 0.3, 0.6, 32, 1, true), beamMaterial);
      cone.position.set(-0.12, 0.96, 0);
      beam.add(cone);
    }
    const ringMaterial = new MeshBasicMaterial({ color: spec.color, transparent: true, toneMapped: false, depthWrite: false });
    const outline = new Model();
    for (const side of [-1, 1]) {
      outline.add(box(2.2, 0.012, 0.045, 0.003), ringMaterial, { at: [0, 0.012, 0.05 + side * 0.95] });
      outline.add(box(0.045, 0.012, 1.94, 0.003), ringMaterial, { at: [side * 1.1, 0.012, 0.05] });
    }
    const target = new Mesh(box(2.3, 1.8, 2.3), hitMaterial);
    target.position.set(0, 0.9, 0);
    target.userData.stationIndex = index;
    beam.traverse((part) => (part.renderOrder = 5));
    group.add(room.build(), screen.mesh, beam, outline.build({ cast: false, receive: false }), target);
    root.add(group);
    const label = addLabel(spec.name, new Vector3(spec.x, FLOOR + 2.02, -2.3), 'showcase-label--room');
    const track = new Track([new Vector3(spec.x, FLOOR + 1.85, -2.2), new Vector3(mix(spec.x, TOWER.x, 0.5), 2.95, -2.5), new Vector3(TOWER.x, 3.05, TOWER.z)]);
    return { ...spec, index, screen, beam, beamMaterial, ringMaterial, target, label, track, activity: 0, shown: -1 };
  });
  await breathe();

  // ─── The cloud tower ──────────────────────────────────────────────────────
  place.add(box(0.7, 0.12, 0.7, 0.02), stone, { at: [TOWER.x, 0.08, TOWER.z] });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    place.add(cylinder(0.018, 0.026, 2.75, 6), metal, { at: [TOWER.x + sx * 0.13, 1.45, TOWER.z + sz * 0.13], turn: [-sz * 0.055, 0, sx * 0.055] });
  }
  for (let y = 0.45; y < 2.8; y += 0.36) place.add(box(mix(0.42, 0.14, y / 2.9), 0.02, mix(0.42, 0.14, y / 2.9), 0.003), metal, { at: [TOWER.x, y, TOWER.z] });
  for (const angle of [0.4, 2.5, 4.6]) place.add(box(0.09, 0.4, 0.05, 0.012), white, { at: [TOWER.x + Math.sin(angle) * 0.16, 2.72, TOWER.z + Math.cos(angle) * 0.16], turn: [0, angle, 0] });
  root.add(place.build());
  const bulbMaterial = new MeshBasicMaterial({ toneMapped: false });
  const bulb = new Mesh(ball(0.08, 16), bulbMaterial);
  bulb.position.set(TOWER.x, 3.05, TOWER.z);
  const bulbGlow = createGlow('#38bdf8', 1.1, 0.8);
  bulbGlow.position.copy(bulb.position);
  root.add(bulb, bulbGlow);
  const waves = [0, 1].map(() => {
    const wave = new Mesh(new TorusGeometry(0.3, 0.014, 8, 40), new MeshBasicMaterial({ color: '#38bdf8', transparent: true, toneMapped: false, depthWrite: false }));
    wave.rotation.x = Math.PI / 2;
    wave.position.copy(bulb.position);
    root.add(wave);
    return wave;
  });
  const packets = Array.from({ length: 5 }, () => {
    const spark = createSpark(0.32);
    root.add(spark.group);
    return spark;
  });
  // Offline, the clinic works on its own: a line of light around the building.
  const edgeMaterial = new MeshBasicMaterial({ color: '#17c99a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const edge = new Model();
  for (const side of [-1, 1]) {
    edge.add(box(7.86, 0.05, 0.05, 0.01), edgeMaterial, { at: [0, 0.22, -0.75 + side * 1.79] });
    edge.add(box(0.05, 0.05, 3.62, 0.01), edgeMaterial, { at: [side * 3.91, 0.22, -0.75] });
  }
  root.add(edge.build({ cast: false, receive: false }));
  await breathe();

  // ─── The ambulance ────────────────────────────────────────────────────────
  const ambulance = new Group();
  const glass = paint.coat(['#1d3d6d', '#4a76ad'], { roughness: 0.12, metalness: 0.3 });
  const car = new Model();
  car.add(box(1.5, 0.12, 0.66, 0.03), dark, { at: [0, 0.2, 0] });
  car.add(box(1.02, 0.6, 0.68, 0.06), white, { at: [0.24, 0.54, 0] });
  car.add(box(0.52, 0.42, 0.64, 0.09), white, { at: [-0.5, 0.45, 0] });
  car.add(box(0.02, 0.2, 0.52, 0.008), glass, { at: [-0.665, 0.56, 0], turn: [0, 0, -0.34] });
  for (const side of [-1, 1]) {
    car.add(box(1.36, 0.1, 0.012, 0.003), red, { at: [-0.02, 0.4, side * 0.342] });
    car.add(box(0.22, 0.17, 0.012, 0.004), glass, { at: [-0.45, 0.57, side * 0.325] });
    car.add(box(0.08, 0.28, 0.014, 0.003), red, { at: [0.3, 0.63, side * 0.345] });
    car.add(box(0.28, 0.08, 0.014, 0.003), red, { at: [0.3, 0.63, side * 0.345] });
    for (const x of [-0.45, 0.45]) {
      car.add(cylinder(0.15, 0.15, 0.1, 22), dark, { at: [x, 0.15, side * 0.3], turn: [Math.PI / 2, 0, 0] });
      car.add(cylinder(0.07, 0.07, 0.11, 14), metal, { at: [x, 0.15, side * 0.3], turn: [Math.PI / 2, 0, 0] });
    }
  }
  ambulance.add(car.build());
  const sirens = ['#ff3b4e', '#3b82ff'].map((color, i) => {
    const material = new MeshBasicMaterial({ toneMapped: false });
    const lamp = new Mesh(box(0.12, 0.09, 0.22, 0.025), material);
    lamp.position.set(-0.15, 0.89, i ? 0.13 : -0.13);
    const glow = createGlow(color, 1, 0);
    glow.position.copy(lamp.position);
    ambulance.add(lamp, glow);
    return { material, glow, on: new Color(color), off: new Color(color).multiplyScalar(0.35) };
  });
  ambulance.position.set(AMBULANCE.from, 0.05, AMBULANCE.z);
  root.add(ambulance);

  // The green cross over the door turns red in an emergency.
  const crossMaterial = new MeshBasicMaterial({ toneMapped: false });
  const cross = new Group();
  cross.position.set(1.23, FLOOR + 2.3, -2.3);
  cross.add(new Mesh(box(0.13, 0.42, 0.07, 0.015), crossMaterial), new Mesh(box(0.42, 0.13, 0.07, 0.015), crossMaterial));
  const crossGlow = createGlow('#17c99a', 1.2, 0.5);
  cross.add(crossGlow);
  root.add(cross);

  const syncLabel = addLabel('Cloud AI', new Vector3(TOWER.x, 3.35, TOWER.z), 'showcase-label--dot');
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');

  // ─── State ────────────────────────────────────────────────────────────────
  let activeIndex = 0;
  let isOffline = false;
  let isEmergency = false;
  let offline = 0;
  let emergency = 0;
  const CALM = new Color('#17c99a');
  const CYAN = new Color('#38bdf8');
  const ALERT = new Color('#ff3b4e');
  const MUTED = new Color('#64748b');

  const say = () => {
    const active = [...(isOffline ? ['offline'] : []), ...(isEmergency ? ['emergency'] : [])];
    const { name } = stations[activeIndex];
    stations.forEach((station, i) => (station.label.element.dataset.tone = i === activeIndex ? 'warn' : 'calm'));
    syncLabel.element.textContent = isOffline ? 'No signal' : 'Cloud AI';
    syncLabel.element.dataset.tone = isOffline ? 'warn' : 'calm';
    if (isEmergency) {
      report({ lead: 'Urgent triage · 999', text: 'Red-flag symptoms escalated · caregiver nudged', tone: 'alert', active });
    } else if (isOffline) {
      report({ lead: `${name} · Offline`, text: 'On-device TF.js & Tesseract.js fallback active', tone: 'warn', active });
    } else {
      report({ lead: `${name} active`, text: 'Online cloud sync · Gemini & Groq ready', tone: 'calm', active });
    }
  };
  say();

  return {
    root,
    view: { center: new Vector3(0.1, 0.92, -0.05), width: 12.4, height: 7.4, azimuth: 0.24, polar: 0.98 },
    targets: stations.map((station) => station.target),
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      const index = hit?.object.userData.stationIndex as number | undefined;
      const station = index === undefined ? null : stations[index];
      tip.element.classList.toggle('is-shown', station !== null);
      if (!station) return;
      tip.position.set(station.x, FLOOR + 2.4, -2.1);
      tip.element.textContent = station.role;
    },
    press: (hit) => {
      const index = hit?.object.userData.stationIndex as number | undefined;
      if (index === undefined) return;
      activeIndex = index;
      say();
    },
    command: (name) => {
      if (name === 'cycle') activeIndex = (activeIndex + 1) % stations.length;
      if (name === 'offline') isOffline = !isOffline;
      if (name === 'emergency') isEmergency = !isEmergency;
      say();
    },
    update: ({ time, delta, step }) => {
      offline = approach(offline, isOffline ? 1 : 0, 3.8, delta);
      emergency = approach(emergency, isEmergency ? 1 : 0, 2.2, delta);

      stations.forEach((station, i) => {
        const isActive = i === activeIndex;
        station.activity = approach(station.activity, isActive ? 1 : 0, 5, delta);
        station.beamMaterial.opacity = station.activity * (0.42 + 0.12 * Math.sin(time * 4.5));
        station.beam.visible = station.activity > 0.02;
        if (i === 1) station.beam.children[1].position.z = Math.sin(time * 2.4) * 0.15;
        station.ringMaterial.opacity = 0.12 + station.activity * (0.7 + 0.18 * Math.sin(time * 3.5));
        // The screen is drawn again only when it shows something new.
        const beat = isActive ? Math.floor(((time * 0.3) % 1) * 24) / 24 : 1;
        const key = isActive ? beat : 2;
        if (key === station.shown || (step === 0 && station.shown >= 0 && isActive)) return;
        station.shown = key;
        station.screen.draw((ink, w, h) => {
          ink.fillStyle = '#081a33';
          ink.fillRect(0, 0, w, h);
          ink.globalAlpha = isActive ? 1 : 0.4;
          SCREENS[i](beat)(ink, w, h);
          ink.globalAlpha = 1;
        });
      });

      const online = 1 - offline;
      bulbMaterial.color.copy(CYAN).lerp(MUTED, offline);
      bulbGlow.material.opacity = online * (0.65 + 0.2 * Math.sin(time * 4));
      waves.forEach((wave, i) => {
        const share = (time * 0.5 + i * 0.5) % 1;
        wave.visible = online > 0.04;
        wave.scale.setScalar(0.5 + share * 1.7);
        wave.material.opacity = online * (1 - share) * 0.85;
      });
      const { track } = stations[activeIndex];
      packets.forEach((packet, k) => {
        const share = (time * 0.42 + k / packets.length) % 1;
        packet.show(online * Math.min(1, Math.sin(share * Math.PI) * 1.4));
        packet.tint(CYAN);
        track.at(share * track.length, packet.group.position);
      });
      edgeMaterial.opacity = offline * (0.75 + 0.2 * Math.sin(time * 3));

      const arrived = smoothstep(0, 1, emergency);
      ambulance.position.x = mix(AMBULANCE.from, AMBULANCE.to, arrived);
      sirens.forEach(({ material, glow, on, off }, i) => {
        const flash = isEmergency && Math.sin(time * 11 + i * Math.PI) > 0 ? 1 : 0;
        material.color.copy(flash ? on : off);
        glow.material.opacity = flash * 0.95;
      });
      crossMaterial.color.copy(CALM).lerp(ALERT, emergency);
      crossGlow.material.color.copy(crossMaterial.color);
      crossGlow.scale.setScalar(1.1 + emergency * (0.5 + 0.4 * Math.sin(time * 8)));
    },
  };
};

export default createClinic;
