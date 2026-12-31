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
import { approach, ball, box, breathe, createGlow, createLights, cylinder, Model, Paint, Track, type Theme } from './kit';
import { addBush, addPerson, addTree, createCloth, createScreen, createSpark, createWalker, write, type Screen, type Spark } from './props';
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
  /** The sign that says whether the room is free. */
  sign: Screen | null;
  stripMaterial: MeshBasicMaterial;
  ringMaterial: MeshBasicMaterial;
  ring: Group;
  label: { element: HTMLElement; position: Vector3 };
  track: Track;
  pulses: Spark[];
  pulseFlash: number;
}

const CORE_POS = new Vector3(0, 0.06, 0.55);
const AUDIT_POS = new Vector3(4.15, 0.06, 0.65);
const GROUND = 0.06;

const createCampus: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.9, [-4.5, 9, 6.5]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.65 });
  const lawn = paint.coat(['#1f6b5a', '#86c97c'], { roughness: 0.95 });
  const path = paint.coat(['#3d5588', '#e9e0cf'], { roughness: 0.88 });
  const joint = paint.coat(['#2c416f', '#d3c7b0'], { roughness: 0.95 });
  const brick = paint.coat(['#a5563f', '#cf7a58'], { roughness: 0.85 });
  const cream = paint.coat(['#8ea5cf', '#fbf4e6'], { roughness: 0.8 });
  const concrete = paint.coat(['#8094bd', '#e8e9ec'], { roughness: 0.7 });
  const trim = paint.coat(['#4f73b0', '#96b0da'], { roughness: 0.52 });
  const wood = paint.coat(['#a06b40', '#bd8451'], { roughness: 0.68 });
  const dark = paint.coat(['#15223d', '#2a3a54'], { roughness: 0.4 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.6 });
  const court = paint.coat(['#b8573c', '#dd8258'], { roughness: 0.85 });
  const courtInner = paint.coat(['#2f6cae', '#5c9bd8'], { roughness: 0.85 });
  const white = paint.coat(['#dbe6fa', '#ffffff'], { roughness: 0.7 });
  const pane = paint.coat(['#284d85', '#8fc4ee'], { glow: ['#ffd38a', '#a8d8ff'], glowPower: [0.75, 0.12], roughness: 0.15 });
  const leaf = paint.coat(['#2f9a78', '#4db36b'], { roughness: 0.92 });
  const trunk = paint.coat(['#6b4c33', '#8a6242'], { roughness: 0.9 });
  const glass = paint.coat(['#7fbfff', '#a6d2ff'], { roughness: 0.08, metalness: 0.25, opacity: 0.26 });
  const cloth = createCloth(paint);

  // ─── Grounds ──────────────────────────────────────────────────────────────
  const grounds = new Model();
  grounds.add(box(10.8, 0.44, 7.7, 0.2), slab, { at: [0, -0.24, 0] });
  grounds.add(box(10.3, 0.08, 7.2, 0.04), lawn, { at: [0, 0, 0] });
  grounds.add(box(9.6, 0.03, 0.72, 0.01), path, { at: [0, 0.042, -0.72] });
  grounds.add(box(0.95, 0.03, 4.3, 0.01), path, { at: [0, 0.041, 1.42] });
  grounds.add(cylinder(1.4, 1.4, 0.035, 48), path, { at: [CORE_POS.x, 0.043, CORE_POS.z] });
  for (let x = -4.6; x <= 4.7; x += 0.46) grounds.add(box(0.014, 0.004, 0.7, 0.001), joint, { at: [x, 0.058, -0.72] });
  // The gate, with the wall on both sides.
  for (const side of [-1, 1]) {
    grounds.add(box(0.2, 0.95, 0.2, 0.02), brick, { at: [side * 0.72, 0.5, 3.35] });
    grounds.add(box(0.27, 0.06, 0.27, 0.015), cream, { at: [side * 0.72, 1, 3.35] });
    grounds.add(box(3.7, 0.24, 0.1, 0.015), brick, { at: [side * 2.68, 0.16, 3.35] });
    grounds.add(box(3.74, 0.04, 0.14, 0.01), cream, { at: [side * 2.68, 0.3, 3.35] });
  }
  grounds.add(box(1.72, 0.2, 0.14, 0.03), cream, { at: [0, 1.12, 3.35] });
  // A basketball court.
  const [cx, cz] = [2.75, 2.15];
  grounds.add(box(2.9, 0.03, 1.75, 0.008), court, { at: [cx, 0.045, cz] });
  grounds.add(box(2.6, 0.032, 1.46, 0.006), courtInner, { at: [cx, 0.046, cz] });
  for (const side of [-1, 1]) {
    grounds.add(box(2.5, 0.005, 0.03, 0.001), white, { at: [cx, 0.064, cz + side * 0.67] });
    grounds.add(box(0.03, 0.005, 1.37, 0.001), white, { at: [cx + side * 1.24, 0.064, cz] });
    grounds.add(box(0.44, 0.005, 0.52, 0.001), court, { at: [cx + side * 1.01, 0.063, cz] });
    grounds.add(cylinder(0.026, 0.03, 0.85, 10), metal, { at: [cx + side * 1.38, 0.47, cz] });
    grounds.add(box(0.025, 0.25, 0.4, 0.006), white, { at: [cx + side * 1.31, 0.85, cz] });
    grounds.add(new TorusGeometry(0.075, 0.01, 8, 20), court, { at: [cx + side * 1.22, 0.79, cz], turn: [Math.PI / 2, 0, 0] });
  }
  grounds.add(box(0.03, 0.005, 1.34, 0.001), white, { at: [cx, 0.064, cz] });
  grounds.add(new TorusGeometry(0.24, 0.012, 6, 36), white, { at: [cx, 0.06, cz], turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.5] });
  await breathe();
  for (const [x, z, size] of [[-4.8, -0.15, 0.95], [-4.75, 2.9, 1.1], [4.8, -0.25, 0.9], [4.75, 3.0, 0.95], [-1.35, 2.8, 0.85], [0.25, -3.15, 1]]) addTree(grounds, trunk, leaf, x, z, size);
  for (const [x, z] of [[-0.75, 1.95], [0.75, 1.95], [-0.75, 2.6], [0.75, 2.6], [-4.3, -0.1], [1.6, -0.12]]) addBush(grounds, leaf, x, z, 0.85);
  for (const [x, z, turn] of [[-1.85, 0.75, 0.3], [1.85, 0.6, -0.3]]) {
    grounds.add(box(0.7, 0.04, 0.22, 0.012), wood, { at: [x, 0.22, z], turn: [0, turn, 0] });
    for (const side of [-1, 1]) grounds.add(box(0.05, 0.16, 0.18, 0.008), dark, { at: [x + side * 0.26 * Math.cos(turn), 0.12, z - side * 0.26 * Math.sin(turn)], turn: [0, turn, 0] });
  }
  addPerson(grounds, cloth, { shirt: '#e8773a' }, { at: [-1.85, 0.05, 0.78], turn: 0.3, size: 0.46, isSitting: true });
  addPerson(grounds, cloth, { shirt: '#ffffff', trousers: '#c23b4b' }, { at: [2.3, GROUND, 2.3], turn: 1.4, size: 0.46, reach: 0.9 });
  addPerson(grounds, cloth, { shirt: '#f2b134', trousers: '#c23b4b' }, { at: [3.35, GROUND, 2.0], turn: -1.5, size: 0.46 });
  grounds.add(ball(0.05, 12), court, { at: [2.5, 0.36, 2.32] });
  addPerson(grounds, cloth, { shirt: '#c9496f', trousers: '#4a2f58' }, { at: [-2.5, GROUND, 2.75], turn: 3.5, size: 0.48 });
  root.add(grounds.build());
  const gateSign = createScreen(1.5, 0.15, 240);
  gateSign.mesh.position.set(0, 1.12, 3.425);
  gateSign.draw((ink, w, h) => write(ink, 'CAMPUS OS', w / 2, h * 0.55, h * 0.92, '#1f4f9e', { align: 'center' }));
  gateSign.mesh.material.transparent = true;
  root.add(gateSign.mesh);

  // Students on their way.
  const crossing = [new Vector3(-4.7, GROUND, -0.62), new Vector3(4.7, GROUND, -0.62)];
  const back = [new Vector3(4.7, GROUND, -0.88), new Vector3(-4.7, GROUND, -0.88)];
  const arriving = [new Vector3(0.22, GROUND, 3.5), new Vector3(0.22, GROUND, 2), new Vector3(1.2, GROUND, 1.1), new Vector3(1.2, GROUND, -0.55), new Vector3(3.4, GROUND, -0.62)];
  const leaving = [new Vector3(-3.3, GROUND, -0.85), new Vector3(-1.2, GROUND, -0.7), new Vector3(-1.2, GROUND, 1.1), new Vector3(-0.22, GROUND, 2), new Vector3(-0.22, GROUND, 3.5)];
  const ahead = new Vector3();
  const students = [
    { route: crossing, offset: 0.1, speed: 0.42, shirt: '#2f8fd0', trousers: '#33415e' },
    { route: crossing, offset: 0.62, speed: 0.36, shirt: '#e4574f', trousers: '#2b3350' },
    { route: back, offset: 0.35, speed: 0.4, shirt: '#7a55c7', trousers: '#33415e' },
    { route: back, offset: 0.8, speed: 0.34, shirt: '#2a9d74', trousers: '#4a4038' },
    { route: arriving, offset: 0.2, speed: 0.4, shirt: '#f2b134', trousers: '#33415e' },
    { route: arriving, offset: 0.7, speed: 0.4, shirt: '#ef7fa5', trousers: '#5a3b6b' },
    { route: leaving, offset: 0.45, speed: 0.38, shirt: '#e9edf6', trousers: '#33415e' },
  ].map(({ route, offset, speed, shirt, trousers }) => {
    const walker = createWalker(cloth, { shirt, trousers }, 0.46);
    root.add(walker.group);
    return { walker, track: new Track(route), offset, speed };
  });
  await breathe();

  // ─── Buildings ────────────────────────────────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const buildings: CampusBuilding[] = [];
  const registerBuilding = (
    id: ModuleId,
    name: string,
    seats: string,
    pos: Vector3,
    size: [width: number, height: number, depth: number],
    booked: boolean,
    group: Group,
    stripMaterial: MeshBasicMaterial,
    sign: Screen | null
  ) => {
    // A line of light around the building.
    const ringMaterial = new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false });
    const outline = new Model();
    const [w, h, d] = size;
    for (const side of [-1, 1]) {
      outline.add(box(w, 0.012, 0.04, 0.003), ringMaterial, { at: [0, 0.01, (side * d) / 2] });
      outline.add(box(0.04, 0.012, d, 0.003), ringMaterial, { at: [(side * w) / 2, 0.01, 0] });
    }
    const ring = outline.build({ cast: false, receive: false });
    const target = new Mesh(box(w, h, d), hitMaterial);
    target.position.y = h / 2;
    target.userData.moduleId = id;
    group.position.copy(pos);
    group.add(ring, target);
    root.add(group);
    const label = addLabel(name, new Vector3(pos.x, pos.y + h + 0.22, pos.z), 'showcase-label--room');
    const track = new Track([
      new Vector3(CORE_POS.x, 1.15, CORE_POS.z),
      new Vector3((CORE_POS.x + pos.x) / 2, 1.7, (CORE_POS.z + pos.z) / 2),
      new Vector3(pos.x, 1.2, pos.z + (id === 'board' ? 0 : d / 2)),
    ]);
    const pulses = [0, 1, 2, 3].map(() => {
      const spark = createSpark(0.34);
      root.add(spark.group);
      return spark;
    });
    buildings.push({ id, name, seats, booked, conflict: false, target, group, sign, stripMaterial, ringMaterial, ring, label, track, pulses, pulseFlash: 0 });
  };
  const drawDoor = ({ sign, name, booked, conflict }: CampusBuilding) =>
    sign?.draw((ink, w, h) => {
      ink.fillStyle = '#081225';
      ink.fillRect(0, 0, w, h);
      write(ink, name.replace(/^(Room|Lab) /, ''), w * 0.05, h * 0.54, h * 0.56, '#ffffff');
      write(ink, conflict ? 'CONFLICT' : booked ? 'BOOKED' : 'FREE', w * 0.95, h * 0.54, h * 0.5, conflict ? '#ff7a88' : booked ? '#6fd3ff' : '#5cf0c0', { align: 'right' });
    });
  /** The edge of a roof, in the color of the room's state. */
  const createEdge = (width: number, depth: number, y: number) => {
    const material = new MeshBasicMaterial({ toneMapped: false });
    const edge = new Model();
    for (const side of [-1, 1]) {
      edge.add(box(width, 0.045, 0.045, 0.01), material, { at: [0, y, (side * depth) / 2] });
      edge.add(box(0.045, 0.045, depth, 0.01), material, { at: [(side * width) / 2, y, 0] });
    }
    return { material, edge: edge.build({ cast: false, receive: false }) };
  };

  // Teaching blocks with open corridors, as on many campuses in Dhaka.
  const addBlock = (id: ModuleId, name: string, seats: string, x: number, floors: number, bays: number, booked: boolean, coat: MeshStandardMaterial) => {
    const group = new Group();
    const block = new Model();
    const [width, storey] = [bays * 0.52 + 0.1, 0.56];
    const height = floors * storey;
    block.add(box(width + 0.2, 0.08, 1.72, 0.02), concrete, { at: [0, 0.04, 0.05] });
    block.add(box(width, height, 1.05, 0.015), coat, { at: [0, 0.08 + height / 2, -0.24] });
    for (let floor = 0; floor < floors; floor++) {
      const y = 0.08 + floor * storey;
      if (floor > 0) {
        block.add(box(width + 0.06, 0.05, 0.46, 0.01), cream, { at: [0, y, 0.5] });
        block.add(box(width + 0.04, 0.03, 0.03, 0.006), cream, { at: [0, y + 0.2, 0.71] });
        for (let i = 0; i <= bays * 4; i++) block.add(box(0.014, 0.18, 0.014, 0.002), metal, { at: [-width / 2 + (i / (bays * 4)) * width, y + 0.11, 0.71] });
      }
      for (let bay = 0; bay < bays; bay++) {
        const at = -width / 2 + 0.31 + bay * 0.52;
        const isDoor = (bay + floor) % 3 === 1;
        block.add(isDoor ? box(0.2, 0.4, 0.02, 0.006) : box(0.36, 0.26, 0.02, 0.006), isDoor ? wood : pane, { at: [at, y + (isDoor ? 0.22 : 0.3), 0.292] });
        if (!isDoor) for (const dx of [-0.18, 0, 0.18]) block.add(box(0.018, 0.27, 0.03, 0.003), cream, { at: [at + dx, y + 0.3, 0.297] });
        block.add(box(0.36, 0.24, 0.02, 0.006), pane, { at: [at, y + 0.3, -0.768] });
      }
      for (const side of [-1, 1]) block.add(box(0.02, 0.24, 0.5, 0.006), pane, { at: [side * (width / 2 + 0.002), y + 0.3, -0.24] });
    }
    for (let i = 0; i <= bays; i += bays > 3 ? 2 : 1) block.add(box(0.07, height, 0.07, 0.01), cream, { at: [-width / 2 + 0.035 + (i / bays) * (width - 0.07), 0.08 + height / 2, 0.69] });
    const top = 0.08 + height;
    block.add(box(width + 0.12, 0.08, 1.62, 0.015), cream, { at: [0, top + 0.04, -0.01] });
    // On the roof: a water tank and air conditioning.
    block.add(cylinder(0.15, 0.15, 0.24, 20), dark, { at: [-width / 2 + 0.34, top + 0.2, -0.42] });
    for (let i = 0; i < 2; i++) block.add(box(0.26, 0.16, 0.2, 0.02), concrete, { at: [0.12 + i * 0.36, top + 0.16, -0.42] });
    group.add(block.build());
    const { material, edge } = createEdge(width + 0.12, 1.62, top + 0.1);
    const sign = createScreen(Math.min(1.45, width - 0.1), 0.24, 230);
    sign.mesh.position.set(0, top + 0.23, 0.75);
    const plate = new Model().add(box(Math.min(1.45, width - 0.1) + 0.06, 0.3, 0.04, 0.012), dark, { at: [0, top + 0.23, 0.725] }).build();
    group.add(edge, sign.mesh, plate);
    registerBuilding(id, name, seats, new Vector3(x, GROUND, -2.15), [width + 0.35, top + 0.42, 1.95], booked, group, material, sign);
  };
  addBlock('room', 'Room 7A01', '45 seats', -3.45, 3, 5, true, brick);
  await breathe();
  addBlock('lab', 'Lab 4B02', '32 seats', -0.95, 2, 3, false, cream);
  await breathe();

  // The auditorium: a round roof on columns, and a glass front.
  const hall = new Group();
  const aud = new Model();
  for (let i = 0; i < 3; i++) aud.add(box(3.3 - i * 0.12, 0.07, 2.2 - i * 0.14, 0.015), concrete, { at: [0, 0.035 + i * 0.07, 0.05 - i * 0.05] });
  aud.add(box(2.9, 0.95, 1.5, 0.02), cream, { at: [0, 0.68, -0.2] });
  aud.add(cylinder(0.87, 0.87, 3.06, 40), trim, { at: [0, 1.14, -0.2], turn: [0, 0, Math.PI / 2], scale: [0.62, 1, 1] });
  for (let i = 0; i < 8; i++) aud.add(new TorusGeometry(0.87, 0.022, 6, 28, Math.PI), cream, { at: [-1.4 + i * 0.4, 1.14, -0.2], turn: [0, Math.PI / 2, 0], scale: [1, 0.63, 1] });
  for (const side of [-1, 1]) aud.add(cylinder(0.76, 0.76, 0.02, 40), cream, { at: [side * 1.535, 1.14, -0.2], turn: [0, 0, Math.PI / 2], scale: [0.62, 1, 1] });
  for (let i = 0; i < 6; i++) aud.add(box(0.36, 0.66, 0.02, 0.008), pane, { at: [-1.1 + i * 0.44, 0.58, 0.556] });
  aud.add(box(3.05, 0.08, 0.5, 0.02), cream, { at: [0, 1.13, 0.76] });
  for (let i = 0; i < 6; i++) aud.add(cylinder(0.045, 0.05, 0.9, 16), white, { at: [-1.4 + i * 0.56, 0.66, 0.93] });
  hall.add(aud.build());
  const hallEdge = new MeshBasicMaterial({ toneMapped: false });
  const strip = new Mesh(box(3.05, 0.04, 0.04, 0.01), hallEdge);
  strip.position.set(0, 1.19, 1);
  const hallSign = createScreen(1.7, 0.25, 230);
  hallSign.mesh.position.set(0, 1.35, 0.99);
  hall.add(strip, hallSign.mesh, new Model().add(box(1.76, 0.31, 0.04, 0.012), dark, { at: [0, 1.35, 0.965] }).build());
  registerBuilding('auditorium', 'Auditorium', '220 seats', new Vector3(2.85, GROUND, -2.25), [3.45, 1.85, 2.4], true, hall, hallEdge, hallSign);
  await breathe();

  // The notice board that Gemini Vision reads.
  const boardGroup = new Group();
  const board = new Model();
  board.add(box(2.1, 0.06, 0.8, 0.015), concrete, { at: [0, 0.03, 0] });
  for (const dx of [-0.92, 0.92]) board.add(cylinder(0.04, 0.045, 1.5, 14), metal, { at: [dx, 0.8, 0] });
  board.add(box(1.86, 1.04, 0.07, 0.02), wood, { at: [0, 1.0, 0] });
  board.add(box(2.1, 0.05, 0.42, 0.015), trim, { at: [0, 1.6, 0.02], turn: [0.14, 0, 0] });
  boardGroup.add(board.build());
  const sheets = createScreen(1.74, 0.92, 220);
  sheets.mesh.position.set(0, 1.0, 0.042);
  sheets.draw((ink, w, h) => {
    ink.fillStyle = '#c99b62';
    ink.fillRect(0, 0, w, h);
    [['EXAM', '#fff3b0', '#c2410c'], ['EVENT', '#cfe4ff', '#1d4ed8'], ['CLASS 7A01', '#d3f5dc', '#15803d'], ['CLUB', '#ffd9e0', '#be123c'], ['DEADLINE', '#ffffff', '#1f2937'], ['HACKATHON', '#ffe0bd', '#9a3412']].forEach(([title, back, ink1], i) => {
      ink.save();
      ink.translate(w * (0.18 + (i % 3) * 0.32), h * (0.28 + Math.floor(i / 3) * 0.46));
      ink.rotate((i % 2 ? 1 : -1) * 0.035);
      ink.fillStyle = back;
      ink.fillRect(-w * 0.135, -h * 0.19, w * 0.27, h * 0.38);
      write(ink, title, 0, -h * 0.115, h * 0.075, ink1, { align: 'center' });
      ink.fillStyle = 'rgba(30, 41, 59, 0.5)';
      for (let k = 0; k < 4; k++) ink.fillRect(-w * 0.1, -h * 0.035 + k * h * 0.05, w * (k === 3 ? 0.11 : 0.2), h * 0.016);
      ink.fillStyle = '#e23c4c';
      ink.beginPath();
      ink.arc(0, -h * 0.175, h * 0.018, 0, Math.PI * 2);
      ink.fill();
      ink.restore();
    });
  });
  const scanMaterial = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const scannerBar = new Mesh(box(1.8, 0.035, 0.05, 0.01), scanMaterial);
  scannerBar.position.set(0, 1.4, 0.07);
  const scanGlow = createGlow('#38bdf8', 0.95, 0.5);
  scanGlow.position.set(0, 1.4, 0.12);
  boardGroup.add(sheets.mesh, scannerBar, scanGlow);
  registerBuilding('board', 'Notice Board', 'Gemini Vision', new Vector3(-3.1, GROUND, 1.75), [2.25, 1.7, 0.95], false, boardGroup, scanMaterial, null);
  await breathe();

  // ─── The AI agent in the middle of everything ─────────────────────────────
  const coreGroup = new Group();
  coreGroup.position.copy(CORE_POS);
  const pavilion = new Model();
  pavilion.add(cylinder(0.82, 0.88, 0.1, 48), concrete, { at: [0, 0.05, 0] });
  pavilion.add(cylinder(0.66, 0.72, 0.1, 48), dark, { at: [0, 0.15, 0] });
  pavilion.add(cylinder(0.3, 0.42, 0.22, 36), metal, { at: [0, 0.3, 0] });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + Math.PI / 5;
    pavilion.add(cylinder(0.022, 0.028, 1.5, 10), metal, { at: [Math.sin(angle) * 0.6, 0.92, Math.cos(angle) * 0.6] });
  }
  pavilion.add(new TorusGeometry(0.6, 0.045, 12, 56), cream, { at: [0, 1.67, 0], turn: [Math.PI / 2, 0, 0] });
  coreGroup.add(pavilion.build());
  const aiCrystalMat = new MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1, roughness: 0.18, metalness: 0.3, flatShading: true });
  const aiCrystal = new Mesh(new IcosahedronGeometry(0.29, 0), aiCrystalMat);
  const aiGlow = createGlow('#38bdf8', 1.7, 0.72);
  aiGlow.position.y = 1.06;
  const coreRingMat = new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9, toneMapped: false });
  const coreRingA = new Mesh(new TorusGeometry(0.47, 0.014, 8, 48), coreRingMat);
  const coreRingB = new Mesh(new TorusGeometry(0.39, 0.012, 8, 44), coreRingMat);
  coreRingA.position.y = coreRingB.position.y = 1.06;
  coreGroup.add(aiCrystal, aiGlow, coreRingA, coreRingB);
  root.add(coreGroup);
  addLabel('AI Agent', new Vector3(CORE_POS.x, 2.0, CORE_POS.z));
  await breathe();

  // ─── The audit trail: one block for every change, stacked for good ────────
  const auditGroup = new Group();
  auditGroup.position.copy(AUDIT_POS);
  const auditBase = new Model();
  auditBase.add(box(0.8, 0.12, 0.8, 0.03), dark, { at: [0, 0.06, 0] });
  auditBase.add(box(0.62, 0.05, 0.62, 0.02), metal, { at: [0, 0.14, 0] });
  auditBase.add(box(0.62, 0.06, 0.62, 0.02), metal, { at: [0, 1.76, 0] });
  auditGroup.add(auditBase.build());
  const auditTube = new Mesh(box(0.52, 1.58, 0.52, 0.03), glass);
  auditTube.position.y = 0.95;
  auditTube.renderOrder = 4;
  auditGroup.add(auditTube);
  const AUDIT_SLOTS = 8;
  const auditBlocks = Array.from({ length: AUDIT_SLOTS }, (_, i) => {
    const mat = new MeshBasicMaterial({ color: '#17c99a', transparent: true, opacity: 0.18, toneMapped: false });
    const mesh = new Mesh(box(0.38, 0.13, 0.38, 0.025), mat);
    mesh.position.y = 0.27 + i * 0.19;
    auditGroup.add(mesh);
    return { mesh, mat };
  });
  const auditFlash = createGlow('#17c99a', 1.25, 0);
  auditFlash.position.y = 1.8;
  auditGroup.add(auditFlash);
  root.add(auditGroup);
  addLabel('Audit Trail', new Vector3(AUDIT_POS.x, 2.08, AUDIT_POS.z), 'showcase-label--dot');
  const auditTrack = new Track([new Vector3(CORE_POS.x, 1.15, CORE_POS.z), new Vector3(AUDIT_POS.x / 2, 2.1, AUDIT_POS.z), new Vector3(AUDIT_POS.x, 1.9, AUDIT_POS.z)]);
  const auditPulseMat = new MeshBasicMaterial({ color: '#17c99a', transparent: true, opacity: 0, toneMapped: false });
  const auditPulse = new Mesh(ball(0.1, 14), auditPulseMat);
  root.add(auditPulse);

  // ─── State ────────────────────────────────────────────────────────────────
  let auditCount = 4;
  let auditPulseProgress = 1;
  let scanTimer = 0;
  let hoveredBuilding: CampusBuilding | null = null;
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');

  const colorFree = new Color('#17c99a');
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
      drawDoor(b);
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
  };
  say();

  return {
    root,
    view: { center: new Vector3(0, 0.75, 0.05), width: 12.6, height: 7.9, azimuth: -0.3, polar: 0.98 },
    targets: buildings.map((b) => b.target),
    setTheme,
    hover: (hit) => {
      const id = hit?.object.userData.moduleId as ModuleId | undefined;
      hoveredBuilding = id ? byId(id) : null;
      tip.element.classList.toggle('is-shown', hoveredBuilding !== null);
      if (!hoveredBuilding) return;
      tip.position.set(hoveredBuilding.group.position.x, hoveredBuilding.label.position.y + 0.36, hoveredBuilding.group.position.z);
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

      // Students walk along the paths.
      students.forEach(({ walker, track, offset, speed }) => {
        const share = (offset + (time * speed) / track.length) % 1;
        track.at(share * track.length, walker.group.position);
        track.at(Math.min(track.length, share * track.length + 0.05), ahead);
        const [dx, dz] = [ahead.x - walker.group.position.x, ahead.z - walker.group.position.z];
        if (dx || dz) walker.group.rotation.y = Math.atan2(dx, dz);
        walker.walk(time * speed * 13, 1);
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
          p.show(strength);
          b.track.at(((time * 0.85 + k / b.pulses.length) % 1) * b.track.length, p.group.position);
          p.tint(b.conflict ? colorConflict : b.id === 'board' ? colorBooked : colorFree);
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
